import { NextResponse } from "next/server";
import { authRoutes, protectedRoutes } from "./lib/routes";
import { decrypt, verifyAccessToken } from "./lib/session";
import { config as envConfig } from "./lib/config";

const API_BASE_URL = envConfig.API_BASE_URL;
const isDev = envConfig.isDev;
/**
 * Next.js Middleware for route protection.
 */
export async function proxy(request) {
    const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
    const cspHeader = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://accounts.google.com ${envConfig.APP_URL};
    style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`} https://accounts.google.com https://fonts.googleapis.com;
    img-src 'self' blob: data: https://www.gravatar.com https://lh3.googleusercontent.com;
    font-src 'self' https://fonts.gstatic.com;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    frame-src 'self' https://accounts.google.com;
    connect-src 'self' https://accounts.google.com;
    ${isDev ? "" : "block-all-mixed-content;"}
    ${isDev ? "" : "upgrade-insecure-requests;"}
  `
        .replace(/\s{2,}/g, " ")
        .trim();

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", cspHeader);
    requestHeaders.set("Referrer-Policy", "strict-origin-when-cross-origin");

    const { pathname } = request.nextUrl;

    // Ignore static files and API routes
    if (
        pathname.startsWith("/_next") ||
        pathname.startsWith("/static") ||
        pathname.startsWith("/api")
    ) {
        const response = NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });
        // Apply CSP even to static/internal routes if they serve HTML (rare but safer)
        response.headers.set("Content-Security-Policy", cspHeader);
        return response;
    }

    const isProtectedRoute = protectedRoutes.some((route) =>
        pathname.startsWith(route),
    );
    const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));

    const accessToken = request.cookies.get("accessToken")?.value;
    const refreshToken = request.cookies.get("refreshToken")?.value;
    // console.log("[proxy] accessToken", accessToken);
    // console.log("[proxy] refreshToken", refreshToken);

    let shouldClearCookies = false;

    // 1. Check Access Token (Hits backend verification)
    const accessSession = await verifyAccessToken(accessToken);

    if (isAuthRoute) {
        // Always allow access to login/signup pages regardless of session state.
        // Redirects for already-logged-in users happen later in the logic.
        const response = NextResponse.next({
            request: { headers: requestHeaders }
        });
        response.headers.set("Content-Security-Policy", cspHeader);
        response.headers.set("x-nonce", nonce);
        return response;
    }

    if (accessToken && !accessSession) {
        // Token exists but is invalid/expired (backend said no).
        // Mark for cleanup, but DON'T redirect yet. Let the refresh logic try.
        shouldClearCookies = true;
    }

    if (accessSession) {
        // Token is valid and has been verified by the backend.
        if (isAuthRoute) {
            // Valid session on /login -> redirect based on role
            console.log(
                `[Middleware] Valid session for ${accessSession.email} on auth route. Redirecting.`,
            );
            const redirectPath =
                accessSession.role === "ADMIN" ||
                    accessSession.role === "SUPERADMIN"
                    ? "/dashboard"
                    : "/account";
            const response = NextResponse.redirect(
                new URL(redirectPath, request.nextUrl),
            );
            response.headers.set("Content-Security-Policy", cspHeader);
            response.headers.set("x-nonce", nonce);
            return response;
        }

        if (pathname.startsWith("/dashboard")) {
            // Dashboard route - check if user has admin role
            if (
                accessSession.role !== "ADMIN" &&
                accessSession.role !== "SUPERADMIN"
            ) {
                console.log(
                    "[Middleware] Non-admin trying to access dashboard. Redirecting to /account",
                );
                const response = NextResponse.redirect(
                    new URL("/account", request.nextUrl),
                );
                response.headers.set("Content-Security-Policy", cspHeader);
                response.headers.set("x-nonce", nonce);
                return response;
            }
        }

        // Valid session, proceed
        const response = NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });
        // Always apply security headers to the response
        response.headers.set("Content-Security-Policy", cspHeader);
        response.headers.set("x-nonce", nonce);
        return response;
    }

    // 2. If Access Token invalid/expired, check Refresh Token
    let refreshedUser = null;
    let newAccessToken = null;
    let newRefreshToken = null;

    if (!accessSession && refreshToken) {
        console.log("[Middleware] Access token expired, attempting refresh from middleware...");
        try {
            const userAgent = request.headers.get("user-agent") || "";
            const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
                method: "POST",
                headers: {
                    Cookie: `refreshToken=${refreshToken}`,
                    "User-Agent": userAgent,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ mode: "access_only" }),
            });

            if (refreshRes.ok) {
                const data = await refreshRes.json();
                if (data.status === "success" && data.data.accessToken) {
                    newAccessToken = data.data.accessToken;
                    newRefreshToken = data.data.refreshToken;
                    refreshedUser = data.data.user;
                    shouldClearCookies = false;
                    console.log("[Middleware] Refresh successful.");
                }
            } else {
                console.error("[Middleware] Refresh failed:", refreshRes.status);
                if (refreshRes.status < 500) {
                    shouldClearCookies = true;
                }
            }
        } catch (err) {
            console.error("[Middleware] Refresh error:", err);
        }
    }

    // 3. Determine Response Strategy
    let response;

    if (isProtectedRoute && !accessSession && !newAccessToken) {
        // No valid session at all - redirect to login
        console.log("[Middleware] Protected route blocked. Redirecting to login.");
        shouldClearCookies = true;
        response = NextResponse.redirect(new URL("/login", request.nextUrl));
    } else if (isAuthRoute && (accessSession || newAccessToken)) {
        // Valid session on /login -> redirect based on role
        const role = accessSession?.role || refreshedUser?.role || "USER";
        const target =
            role === "ADMIN" || role === "SUPERADMIN" ? "/dashboard" : "/account";

        response = NextResponse.redirect(new URL(target, request.nextUrl));
    } else {
        // Propagate new token to request headers so DAL sees it immediately
        if (newAccessToken) {
            requestHeaders.set("Authorization", `Bearer ${newAccessToken}`);
            // Update cookie header for the current request
            const otherCookies = request.cookies.getAll()
                .filter(c => c.name !== "accessToken")
                .map(c => `${c.name}=${c.value}`)
                .join("; ");
            requestHeaders.set("Cookie", `${otherCookies}; accessToken=${newAccessToken}`);
        }

        response = NextResponse.next({
            request: { headers: requestHeaders },
        });
    }

    // Always apply security headers to the RESPONSE object
    response.headers.set("Content-Security-Policy", cspHeader);
    response.headers.set("x-nonce", nonce);
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-Frame-Options", "DENY");

    // 4. Update Cookies (Set OR Delete)
    const isProduction = process.env.NODE_ENV === "production";

    if (newAccessToken) {
        // Save new tokens to browser
        response.cookies.set("accessToken", newAccessToken, {
            httpOnly: true,
            secure: isProduction,
            expires: new Date(Date.now() + 15 * 60 * 1000), // 15 mins
            sameSite: "lax",
            path: "/",
        });

        if (newRefreshToken) {
            response.cookies.set("refreshToken", newRefreshToken, {
                httpOnly: true,
                secure: isProduction,
                expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
                sameSite: "lax",
                path: "/",
            });
        }

        // Also update request headers for the current rendering cycle
        const currentCookies = response.headers.get("set-cookie");
        // Note: NextResponse.next() doesn't automatically propagate newly set cookies to the current request's headers 
        // that are passed downstream. But since we are likely to redirect or next(), we are okay.
    } else if (shouldClearCookies) {
        response.cookies.delete("accessToken");
        response.cookies.delete("refreshToken");
        console.log("[Middleware] Cookies cleared.");
    }

    return response;
}

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|.*\\.png$).*)"],
};
