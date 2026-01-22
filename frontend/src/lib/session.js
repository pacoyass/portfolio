import "server-only";
import { cookies, headers } from "next/headers";
import { config } from "./config";

const API_BASE_URL = config.API_BASE_URL;

/**
 * Validates the token by calling the backend session-status endpoint.
 * This replaces local PASETO verification.
 */
export async function decrypt(token) {
  if (!token) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/auth/session-status`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      if (res.status === 401) {
        console.warn("[Session] Access token expired or invalid (backend check)");
      } else {
        console.error("[Session] Backend verification failed with status:", res.status);
      }
      return null;
    }

    const json = await res.json();
    return json.data.user; // Contains userId, role, email, exp, sessionId
  } catch (error) {
    console.error("[Session] decrypt (remote) failed:", error.message);
    return null;
  }
}

/**
 * Creates a session on the frontend by setting the refreshToken and accessToken cookies.
 */
export async function createSession(
  refreshToken,
  userId,
  accessToken,
  rememberMe = false,
) {
  const cookieStore = await cookies();
  // Match backend: 30 days for remember me, 2 hours for session-only
  const refreshDuration = rememberMe
    ? 30 * 24 * 60 * 60 * 1000
    : 2 * 60 * 60 * 1000;
  const accessDuration = 15 * 60 * 1000; // 15 mins (match backend)

  const refreshExpiresAt = new Date(Date.now() + refreshDuration);
  const accessExpiresAt = new Date(Date.now() + accessDuration);

  cookieStore.set("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: refreshExpiresAt,
    sameSite: "lax",
    path: "/",
  });

  cookieStore.set("accessToken", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: accessExpiresAt,
    sameSite: "lax",
    path: "/",
  });
}

/**
 * Clears the session cookies on the frontend.
 */
export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete("refreshToken");
  cookieStore.delete("accessToken");
  cookieStore.delete("session");
}

export async function verifyAccessToken(token) {
  return decrypt(token);
}

export async function refreshAccessOnly() {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get("refreshToken")?.value;

    if (!refreshToken) {
      return { success: false, error: "No refresh token" };
    }

    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "";

    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": userAgent,
        Cookie: `refreshToken=${refreshToken}`,
      },
      body: JSON.stringify({ mode: "access_only" }),
    });

    if (!response.ok) {
      console.error("[Session] Refresh failed with status:", response.status);
      return { success: false, error: "Refresh failed" };
    }

    const data = await response.json();

    if (data.status !== "success") {
      return { success: false, error: "Refresh failed" };
    }

    // Extract new tokens from response
    const newAccessToken = data.data.accessToken;

    // Decode the new access token to get userId
    const decoded = await decrypt(newAccessToken);

    if (!decoded || !decoded.userId) {
      console.error("[Session] Failed to decrypt new access token");
      return { success: false, error: "Invalid token" };
    }

    console.log("[Session] Access token refreshed successfully");
    return {
      success: true,
      userId: decoded.userId,
      accessToken: newAccessToken,
      user: decoded,
      from: "access_refresh",
    };
  } catch (error) {
    console.error("[Session] refreshAccessOnly failed:", error);
    return { success: false, error: error.message };
  }
}