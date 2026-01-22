"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifySession } from "@/data-access/auth/dal";
import { createWebhookSchema, updateProfileSchema } from "@/lib/schemas";
import { createSession, deleteSession, verifyAccessToken } from "@/lib/session";
import { config } from "@/lib/config";

// Helper: Fetch CSRF token and prepare cookie headers for backend requests
async function getCsrfConfig() {
  const cookieStore = await cookies();

  const csrfResponse = await fetch(`${config.APP_URL}/api/auth/csrf`, {
    headers: {
      Cookie: cookieStore.toString(),
      "x-action-secret": process.env.INTERNAL_ACTION_SECRET,
    },
  });
  const data = await csrfResponse.json();
  console.log("csrfResponse", data);
  const csrfToken = data.csrfToken;
  if (!csrfToken) {
    return { message: "Failed to obtain CSRF token" };
  }

  const csrfCookies = csrfResponse.headers.get("set-cookie");
  const cleanCsrfCookie = csrfCookies ? csrfCookies.split(";")[0] : "";

  const existingCookies = cookieStore.getAll()
    .filter((c) => c.name !== "ps-csrf-token")
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  return {
    csrfToken,
    cookieHeader: `${existingCookies}; ${cleanCsrfCookie}`,
    backendCookies: csrfResponse.headers.getSetCookie(),
  };
}

export async function login(prevState, formData) {
  const email = formData.get("email");
  const password = formData.get("password");
  const rememberMe = formData.get("rememberMe") === "on";
  const deviceId = formData.get("deviceId");
  let isCurrentDevice = false;
  let targetPath = null;

  if (!email || !password) {
    return { message: "Missing credentials" };
  }

  try {
    const cookieStore = await cookies();
    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "";

    // 1. Get CSRF configuration
    const csrfConfig = await getCsrfConfig();
    if (csrfConfig.message) return csrfConfig;
    const { csrfToken, cookieHeader, backendCookies } = csrfConfig;

    const response = await fetch(`${config.API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
        // Send strictly the filtered existing cookies + new sanitized CSRF cookie
        Cookie: cookieHeader,
        "User-Agent": userAgent,
      },
      body: JSON.stringify({
        email,
        password,
        rememberMe,
        fingerprint: formData.get("fingerprint"),
      }),
    });

    const data = await response.json();

    if (data.status === "mfa_required") {
      return {
        status: "mfa_required",
        userId: data.data.userId,
        message: data.data.message,
      };
    }

    if (data.status === "success" && data.data) {
      const { refreshToken: tokenFromBody, accessToken, user } = data.data;

      // Extract refreshToken from body or Set-Cookie header
      const setCookieHeader = response.headers.get("set-cookie");
      const tokenFromCookie =
        setCookieHeader?.match(/refreshToken=([^;]+)/)?.[1];

      const finalRefreshToken = tokenFromBody || tokenFromCookie;

      if (finalRefreshToken && accessToken && user?.id) {
        await createSession(finalRefreshToken, user.id, accessToken, rememberMe);

        // identification strategy: marking this as the current device for UI purposes
        isCurrentDevice = true;

        // CRITICAL: Forward the backend's CSRF secret cookie(s) to the browser
        // otherwise the token we just set (sp-csrf-token) is useless.
        // CRITICAL: Forward the backend's CSRF secret cookie(s) to the browser
        // otherwise the token we just set (sp-csrf-token) is useless.
        backendCookies.forEach((cookieString) => {
          const [nameValue] = cookieString.split("; ");
          const [name, value] = nameValue.split("=");
          // We forward it as-is, but ensuring it's available for the next request
          cookieStore.set(name, value, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
          });
        });

        // Determine redirect target based on role
        const role = user.userRole?.name || user.role || "USER";
        targetPath = (role === "ADMIN" || role === "SUPERADMIN") ? "/dashboard" : "/account";

      } else {
        return {
          message:
            "Authentication succeeded but tokens or user ID are missing.",
        };
      }
    } else {
      return { message: data.message || "Invalid credentials" };
    }
  } catch (error) {
    console.error("[AuthAction] Login error:", error);
    return { message: "Identity server unreachable." };
  }

  if (targetPath) {
    revalidatePath(targetPath);
    redirect(targetPath);
  }
}

export async function signup(prevState, formData) {
  const name = formData.get("name");
  const email = formData.get("email");
  const password = formData.get("password");
  const confirmPassword = formData.get("confirmPassword");
  const fingerprint = formData.get("fingerprint");

  if (!name || !email || !password || !confirmPassword) {
    return { message: "All fields are required" };
  }

  if (password !== confirmPassword) {
    return { message: "Passwords do not match" };
  }

  // Frontend password complexity validation (defense in depth)
  const passwordStr = password.toString();
  if (passwordStr.length < 12) {
    return { message: "Password must be at least 12 characters" };
  }
  if (!/[A-Z]/.test(passwordStr)) {
    return { message: "Password must contain at least one uppercase letter" };
  }
  if (!/[a-z]/.test(passwordStr)) {
    return { message: "Password must contain at least one lowercase letter" };
  }
  if (!/[0-9]/.test(passwordStr)) {
    return { message: "Password must contain at least one digit" };
  }
  if (!/[@$!%*?&#^()_\-+=[\]{}|\\:";'<>,./~`]/.test(passwordStr)) {
    return { message: "Password must contain at least one special character" };
  }

  try {
    const cookieStore = await cookies();
    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "";

    // 1. Get CSRF configuration
    const csrfConfig = await getCsrfConfig();
    if (csrfConfig.message) return csrfConfig;
    const { csrfToken, cookieHeader, backendCookies } = csrfConfig;

    const response = await fetch(`${config.API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
        Cookie: cookieHeader,
        "User-Agent": userAgent,
      },
      body: JSON.stringify({
        name,
        email,
        password,
        fingerprint,
      }),
    });

    const data = await response.json();

    if (data.status === "success") {
      // Forward backend cookies (like _csrf) so the user is ready for login
      backendCookies.forEach((cookieString) => {
        const [nameValue] = cookieString.split("; ");
        const [name, value] = nameValue.split("=");
        cookieStore.set(name, value, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
        });
      });

      return { success: true };
    } else {
      return { message: data.message || "Registration failed." };
    }
  } catch (error) {
    console.error("[AuthAction] Signup error:", error);
    return { message: "Identity server unreachable." };
  }
}

export async function googleLogin(
  idToken,
  fingerprint,
  rememberMe = false,
) {
  if (!idToken) {
    return { message: "Google authentication failed." };
  }

  try {
    const cookieStore = await cookies();
    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "";

    // 1. Get CSRF configuration
    const csrfConfig = await getCsrfConfig();
    if (csrfConfig.message) return csrfConfig;
    const { csrfToken, cookieHeader, backendCookies } = csrfConfig;

    const response = await fetch(`${config.API_BASE_URL}/auth/google`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
        Cookie: cookieHeader,
        "User-Agent": userAgent,
      },
      body: JSON.stringify({ idToken, fingerprint, rememberMe }),
    });

    const data = await response.json();

    if (data.status === "success" && data.data) {
      const { refreshToken, accessToken, user } = data.data;

      if (refreshToken && accessToken && user?.id) {
        await createSession(refreshToken, user.id, accessToken, rememberMe);

        // Forward CSRF cookies
        // Forward CSRF cookies
        backendCookies.forEach((cookieString) => {
          const [nameValue] = cookieString.split("; ");
          const [name, value] = nameValue.split("=");
          cookieStore.set(name, value, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
          });
        });

        // Fallback: Ensure dashboard/account cache is purged
        const role = user.userRole?.name || user.role || "USER";
        const target = (role === "ADMIN" || role === "SUPERADMIN") ? "/dashboard" : "/account";

        revalidatePath(target);
        return { success: true, redirectTo: target };
      }
    }

    return { message: data.message || "Google verification failed." };
  } catch (error) {
    console.error("[AuthAction] Google Login error:", error);
    return { message: "Identity server unreachable." };
  }
}
export async function logout() {
  console.log("[Frontend] Logout action called");

  try {
    // Dynamic import to avoid build errors if this file is imported in client components
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get("refreshToken")?.value;

    if (refreshToken) {
      console.log("[Frontend] Calling backend logout endpoint...");
      await fetch(`${config.API_BASE_URL}/auth/logout`, {
        method: "POST",
        headers: {
          Cookie: `refreshToken=${refreshToken}`,
        },
      });
    }
  } catch (error) {
    console.error("[Frontend] Backend logout failed (ignoring):", error);
  }

  console.log("[Frontend] Calling deleteSession()...");
  await deleteSession();
  console.log("[Frontend] Session deleted, redirecting to /login");
  redirect("/login");
}

export async function checkSession() {
  const session = await verifySession();
  if (!session.isAuth) return false;

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;

    if (!accessToken) return false;

    // Call backend to verify session is not revoked
    const response = await fetch(
      `http://127.0.0.1:5000/api/auth/session-status?_=${Date.now()}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        signal: AbortSignal.timeout(5000), // 5s timeout
      },
    );

    if (response.status === 401 || response.status === 403) {
      return false;
    }

    // For 5xx or network errors, we fail-open (return true)
    // to prevent booting users during transient backend issues or wake-up.
    return true;
  } catch (error) {
    console.warn(
      "[checkSession] Network error or timeout. Failing open to prevent false logout.",
      error,
    );
    return true;
  }
}

export async function verifyEmail(token) {
  if (!token) {
    return { success: false, message: "Missing verification token." };
  }

  try {
    // 1. Get CSRF configuration
    const { csrfToken, cookieHeader } = await getCsrfConfig();

    const response = await fetch(
      `${config.API_BASE_URL}/auth/verify-email`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
          Cookie: cookieHeader,
        },
        body: JSON.stringify({ token }),
      },
    );

    const data = await response.json();

    if (response.ok && data.success) {
      return {
        success: true,
        message: data.message || "Email verified successfully!",
      };
    } else {
      return {
        success: false,
        message: data.message || "Verification failed.",
      };
    }
  } catch (error) {
    console.error("[AuthAction] Verify email error:", error);
    return { success: false, message: "Identity server unreachable." };
  }
}
export async function forgotPassword(email) {
  if (!email) return { success: false, message: "Email is required." };

  try {
    // 1. Get CSRF configuration
    const { csrfToken, cookieHeader } = await getCsrfConfig();

    const response = await fetch(
      `${config.API_BASE_URL}/auth/forgot-password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
          Cookie: cookieHeader,
        },
        body: JSON.stringify({ email }),
      },
    );

    const data = await response.json();
    return { success: response.ok && data.success, message: data.message };
  } catch (error) {
    console.error("[AuthAction] Forgot password error:", error);
    return { success: false, message: "Identity server unreachable." };
  }
}

export async function resetPassword(token, password) {
  if (!token || !password)
    return { success: false, message: "Missing token or password." };

  try {
    // 1. Get CSRF configuration
    const { csrfToken, cookieHeader } = await getCsrfConfig();

    const response = await fetch(
      `${config.API_BASE_URL}/auth/reset-password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
          Cookie: cookieHeader,
        },
        body: JSON.stringify({ token, password }),
      },
    );

    const data = await response.json();
    return { success: response.ok && data.success, message: data.message };
  } catch (error) {
    console.error("[AuthAction] Reset password error:", error);
    return { success: false, message: "Identity server unreachable." };
  }
}

export async function revokeDevice(prevState, formData) {
  const session = await verifySession();
  if (!session.isAuth) return { success: false, message: "Unauthorized" };
  const deviceId = formData.get("deviceId");
  let isCurrentDevice = false;

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;

    // Identification Strategy: Determine if we are revoking the current session
    const decoded = await verifyAccessToken(accessToken);
    if (decoded?.sessionId === deviceId) {
      isCurrentDevice = true;
    }

    // 1. Get CSRF configuration
    const { csrfToken, cookieHeader } = await getCsrfConfig();

    const response = await fetch(
      `http://127.0.0.1:5000/api/auth/devices/${deviceId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "X-CSRF-Token": csrfToken,
          Cookie: cookieHeader,
        },
      },
    );

    if (!response.ok) {
      return { success: false, message: "Failed to revoke device." };
    }

    if (isCurrentDevice) {
      await deleteSession();
    }
  } catch (error) {
    console.error("[AuthAction] Revoke device error:", error);
    return { success: false, message: "Identity server unreachable." };
  }

  revalidatePath("/dashboard");
}

export async function updateProfile(prevState, formData) {
  const session = await verifySession();
  if (!session.isAuth) return { message: "Unauthorized" };

  const rawData = {
    name: formData.get("name"),
    bio: formData.get("bio"),
    location: formData.get("location"),
    website: formData.get("website"),
  };

  const validated = updateProfileSchema.safeParse(rawData);

  if (!validated.success) {
    return { success: false, message: validated.error.issues[0].message };
  }

  const { name, bio, location, website } = validated.data;

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;

    // 1. Get CSRF configuration
    const csrfConfig = await getCsrfConfig();
    if (csrfConfig.message) return csrfConfig;
    const { csrfToken, cookieHeader } = csrfConfig;
    const response = await fetch(`${config.API_BASE_URL}/users/profile`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        "X-CSRF-Token": csrfToken,
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ name, bio, location, website }),
    });

    const data = await response.json();

    if (data.status === "success") {
      revalidatePath("/dashboard");
      return { success: true, message: "Profile updated successfully!" };
    }
    return { message: data.message || "Failed to update profile." };
  } catch (error) {
    console.error("[AuthAction] Update profile error:", error);
    return { message: "Identity server unreachable." };
  }
}

export async function createWebhook(prevState, formData) {
  const session = await verifySession();
  if (!session.isAuth) return { message: "Unauthorized" };

  const rawData = {
    url: formData.get("url"),
    events: formData.getAll("events"), // Returns string[]
  };

  const validated = createWebhookSchema.safeParse(rawData);

  if (!validated.success) {
    return { success: false, message: validated.error.issues[0].message };
  }

  const { url, events } = validated.data;

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;

    // 1. Get CSRF configuration
    const { csrfToken, cookieHeader } = await getCsrfConfig();

    const response = await fetch(`${config.API_BASE_URL}/webhooks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        "X-CSRF-Token": csrfToken,
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ url, events }),
    });

    const data = await response.json();

    if (data.status === "success") {
      revalidatePath("/dashboard");
      return { success: true, message: "Webhook created successfully!" };
    }
    return { message: data.message || "Failed to create webhook." };
  } catch (error) {
    console.error("[AuthAction] Create webhook error:", error);
    return { message: "Identity server unreachable." };
  }
}

export async function deleteWebhook(webhookId) {
  const session = await verifySession();
  if (!session.isAuth) return { success: false, message: "Unauthorized" };

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;

    // 1. Get CSRF configuration
    const { csrfToken, cookieHeader } = await getCsrfConfig();

    const response = await fetch(
      `http://127.0.0.1:5000/api/webhooks/${webhookId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "X-CSRF-Token": csrfToken,
          Cookie: cookieHeader,
        },
      },
    );

    if (response.ok) {
      revalidatePath("/dashboard");
      return { success: true };
    }
    return { success: false, message: "Failed to delete webhook." };
  } catch (error) {
    console.error("[AuthAction] Delete webhook error:", error);
    return { success: false, message: "Identity server unreachable." };
  }
}

export async function revokeAllOtherSessions() {
  const session = await verifySession();
  if (!session.isAuth) return { success: false, message: "Unauthorized" };

  try {
    const cookieStore = await cookies();
    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "";
    const accessToken = cookieStore.get("accessToken")?.value;
    const refreshToken = cookieStore.get("refreshToken")?.value;

    // 1. Get CSRF configuration
    const { csrfToken, cookieHeader } = await getCsrfConfig();

    // Note: cookieHeader includes the new CSRF token, but we also manually added refreshToken in the original code. 
    // The getCsrfConfig helper includes ALL cookies except the old CSRF token. 
    // So 'cookieHeader' already contains 'refreshToken' if it was in the store. 
    // But to be safe and match the helper's logic which preserves existing cookies:

    const response = await fetch(`${config.API_BASE_URL}/auth/devices`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "User-Agent": userAgent,
        "X-CSRF-Token": csrfToken,
        Cookie: cookieHeader,
      },
    });

    if (!response.ok) {
      const data = await response.json();
      return {
        success: false,
        message: data.message || "Failed to revoke other sessions.",
      };
    }
  } catch (error) {
    console.error("[AuthAction] Revoke sessions error:", error);
    return { success: false, message: "Identity server unreachable." };
  }

  revalidatePath("/dashboard");
  return { success: true };
}

/**
 * Completes MFA challenge (during login)
 */
export async function completeMfaChallenge(
  userId,
  code,
  isRecoveryCode = false,
  fingerprint,
  rememberMe = false,
) {
  try {
    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "";

    const payload = { userId, fingerprint, rememberMe };
    if (isRecoveryCode) payload.recoveryCode = code;
    else payload.token = code;

    // 1. Get CSRF configuration
    const { csrfToken, cookieHeader } = await getCsrfConfig();

    const response = await fetch(`${config.API_BASE_URL}/auth/mfa/verify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": userAgent,
        "X-CSRF-Token": csrfToken,
        Cookie: cookieHeader,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (data.status === "success" && data.data) {
      const { refreshToken, accessToken, user } = data.data;
      await createSession(refreshToken, user.id, accessToken, rememberMe);

      const role = user.userRole?.name || user.role || "USER";
      const target = (role === "ADMIN" || role === "SUPERADMIN") ? "/dashboard" : "/account";

      revalidatePath(target);
      return { success: true, redirectTo: target };
    }

    return { message: data.message || "Verification failed." };
  } catch (error) {
    return { message: "Server unreachable." };
  }
}

/**
 * Starts MFA setup
 */
export async function setupMfa() {
  const session = await verifySession();
  if (!session.isAuth) return { message: "Unauthorized" };

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;

    // 1. Get CSRF configuration
    const { csrfToken, cookieHeader } = await getCsrfConfig();

    const response = await fetch(`${config.API_BASE_URL}/auth/mfa/setup`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "X-CSRF-Token": csrfToken,
        Cookie: cookieHeader,
      },
    });

    return await response.json();
  } catch (error) {
    return { message: "Failed to start MFA setup." };
  }
}

/**
 * Finalizes MFA setup
 */
export async function verifyMfaSetup(secret, token) {
  const session = await verifySession();
  if (!session.isAuth) return { message: "Unauthorized" };

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;

    // 1. Get CSRF configuration
    const { csrfToken, cookieHeader } = await getCsrfConfig();

    const response = await fetch(
      `${config.API_BASE_URL}/auth/mfa/verify-setup`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
          "X-CSRF-Token": csrfToken,
          Cookie: cookieHeader,
        },
        body: JSON.stringify({ secret, token }),
      },
    );

    const data = await response.json();
    if (data.status === "success") {
      revalidatePath("/dashboard");
    }
    return data;
  } catch (error) {
    return { message: "Failed to verify MFA setup." };
  }
}

/**
 * Disables MFA
 */
export async function disableMfa() {
  const session = await verifySession();
  if (!session.isAuth) return { message: "Unauthorized" };

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;

    // 1. Get CSRF configuration
    const { csrfToken, cookieHeader } = await getCsrfConfig();

    const response = await fetch("http://127.0.0.1:5000/api/auth/mfa", {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "X-CSRF-Token": csrfToken,
        Cookie: cookieHeader,
      },
    });

    const data = await response.json();
    if (data.status === "success") {
      revalidatePath("/dashboard");
    }
    return data;
  } catch (error) {
    return { message: "Failed to disable MFA." };
  }
}

/**
 * Passkeys: Get registration options
 */
export async function getPasskeyRegistrationOptions() {
  const session = await verifySession();
  if (!session.isAuth) return { message: "Unauthorized" };

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;

    const response = await fetch(
      "http://127.0.0.1:5000/api/auth/passkeys/register/options",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    // Forward the challenge cookie to the browser
    let cookiesToSet = [];
    if (typeof response.headers.getSetCookie === "function") {
      cookiesToSet = response.headers.getSetCookie();
    } else {
      const headerVal = response.headers.get("set-cookie");
      if (headerVal) cookiesToSet = [headerVal];
    }

    const challengeCookie = cookiesToSet.find((c) =>
      c.includes("webauthn_challenge="),
    );

    if (challengeCookie) {
      const match = challengeCookie.match(/webauthn_challenge=([^;]+)/);
      if (match) {
        const challenge = match[1];
        cookieStore.set("webauthn_challenge", challenge, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 5 * 60, // 5 minutes matches backend
        });
      }
    }

    return await response.json();
  } catch (error) {
    return { message: "Failed to get passkey options." };
  }
}

/**
 * Passkeys: Verify registration
 */
export async function verifyPasskeyRegistration(attestationResponse) {
  const session = await verifySession();
  if (!session.isAuth) return { message: "Unauthorized" };

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;
    const challengeCookie = cookieStore.get("webauthn_challenge")?.value;

    const response = await fetch(
      "http://localhost:5000/api/auth/passkeys/register/verify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
          Cookie: `webauthn_challenge=${challengeCookie}`,
        },
        body: JSON.stringify(attestationResponse),
      },
    );

    const data = await response.json();
    if (data.status === "success") {
      revalidatePath("/dashboard");
    }
    return data;
  } catch (error) {
    return { message: "Failed to verify passkey registration." };
  }
}

/**
 * Passkeys: Get login options
 */
export async function getPasskeyLoginOptions(email) {
  try {
    const response = await fetch(
      "http://localhost:5000/api/auth/passkeys/login/options",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      },
    );

    // Forward the challenge cookie to the browser
    let cookiesToSet = [];
    if (typeof response.headers.getSetCookie === "function") {
      cookiesToSet = response.headers.getSetCookie();
    } else {
      const headerVal = response.headers.get("set-cookie");
      if (headerVal) cookiesToSet = [headerVal];
    }

    console.log("[Frontend] Login Options Cookies:", cookiesToSet);

    const challengeCookie = cookiesToSet.find((c) =>
      c.includes("webauthn_challenge="),
    );
    const emailCookie = cookiesToSet.find((c) => c.includes("webauthn_email="));

    if (challengeCookie) {
      const match = challengeCookie.match(/webauthn_challenge=([^;]+)/);
      if (match) {
        const challenge = match[1];
        const cookieStore = await cookies();
        cookieStore.set("webauthn_challenge", challenge, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 5 * 60,
        });
        console.log("[Frontend] Set webauthn_challenge cookie:", challenge);
      }
    }

    if (emailCookie) {
      const match = emailCookie.match(/webauthn_email=([^;]+)/);
      if (match) {
        const emailVal = match[1];
        const cookieStore = await cookies();
        cookieStore.set("webauthn_email", emailVal, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 5 * 60,
        });
        console.log("[Frontend] Set webauthn_email cookie");
      }
    }

    return await response.json();
  } catch (error) {
    return { message: "Failed to get passkey login options." };
  }
}

/**
 * Passkeys: Verify login
 */
export async function verifyPasskeyLogin(
  assertionResponse,
  fingerprint,
  rememberMe = false,
) {
  try {
    const headersList = await headers();
    const cookieStore = await cookies();
    const challengeCookie = cookieStore.get("webauthn_challenge")?.value;
    const emailCookie = cookieStore.get("webauthn_email")?.value;
    const userAgent = headersList.get("user-agent") || "";

    console.log("[Frontend] Verifying Passkey Login. Cookies:", {
      challenge: !!challengeCookie,
      email: !!emailCookie,
    });

    const response = await fetch(
      "http://localhost:5000/api/auth/passkeys/login/verify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": userAgent,
          Cookie: `webauthn_challenge=${challengeCookie}; webauthn_email=${emailCookie}`,
        },
        body: JSON.stringify({ ...assertionResponse, fingerprint, rememberMe }),
      },
    );

    const data = await response.json();
    if (data.status === "success" && data.data) {
      const { refreshToken, accessToken, user } = data.data;
      await createSession(refreshToken, user.id, accessToken, rememberMe);

      revalidatePath("/dashboard");
      return { success: true };
    }

    return { message: data.message || "Verification failed." };
  } catch (error) {
    return { message: "Failed to verify passkey login." };
  }
}
/**
 * Passkeys: Delete
 */
export async function deletePasskey(id) {
  const session = await verifySession();
  if (!session.isAuth) return { message: "Unauthorized" };

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;

    const response = await fetch(
      `http://localhost:5000/api/auth/passkeys/${id}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    const data = await response.json();
    if (data.status === "success") {
      revalidatePath("/dashboard");
    }
    return data;
  } catch (error) {
    return { message: "Failed to delete passkey." };
  }
}

