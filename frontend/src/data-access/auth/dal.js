import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { decrypt, refreshAccessOnly } from "../../lib/session";
import {
  mapToActivityLogDTO,
  mapToDeviceDTO,
  mapToPasskeyDTO,
  mapToProfileDTO,
  mapToWebhookDTO,
} from "./dto";
import { config } from "../../lib/config";

const REFRESH_THRESHOLD_MS = 15_000; // 15 seconds before expiry
const inFlightRefresh = new Map();

function getTokenDuration(expIso) {
  if (!expIso) return -1;
  const t = new Date(expIso).getTime();
  if (isNaN(t)) return -1;
  return t - Date.now();
}

export function isExpiringSoon(expIso, thresholdMs = REFRESH_THRESHOLD_MS) {
  const dur = getTokenDuration(expIso);
  if (dur <= 0) return true; // Already expired
  return dur <= thresholdMs;
}

async function dedupeRefresh(userId, fn) {
  const key = String(userId);
  if (inFlightRefresh.has(key)) return inFlightRefresh.get(key);
  const p = fn().finally(() => inFlightRefresh.delete(key));
  inFlightRefresh.set(key, p);
  return p;
}



export const verifySession = cache(async () => {
  const cookieStore = await cookies();
  const headersList = await headers();
  const authHeader = headersList.get("authorization");
  const headerToken = authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;

  const cookieToken = cookieStore.get("accessToken")?.value;
  const accessToken = headerToken || cookieToken;

  if (headerToken) {
    console.log("[DAL] verifySession: Using fresh token from Authorization header.");
  } else if (cookieToken) {
    console.log("[DAL] verifySession: Using token from cookies.");
  }
  const refreshToken = cookieStore.get("refreshToken")?.value;

  // Case 1: No refresh token - not authenticated
  if (!refreshToken) {
    return { isAuth: false, userId: null };
  }

  // Case 2: No access token but refresh token exists - generate new access token
  if (!accessToken && refreshToken) {
    const result = await refreshAccessOnly();

    if (!result.success) {
      return { isAuth: false, userId: null };
    }

    return { isAuth: true, userId: result.userId, accessToken: result.accessToken, role: result.user?.role, email: result.user?.email };
  }

  // Case 3: Access token exists - verify it
  const accessDecoded = await decrypt(accessToken);

  if (!accessDecoded || !accessDecoded.userId) {
    // Access token invalid - try to refresh
    if (refreshToken) {
      const result = await refreshAccessOnly();

      if (!result.success) {
        return { isAuth: false, userId: null };
      }

      return { isAuth: true, userId: result.userId, accessToken: result.accessToken, role: result.user?.role, email: result.user?.email };
    }

    return { isAuth: false, userId: null };
  }

  // Check if access token is expiring soon
  const expiring = isExpiringSoon(accessDecoded.exp);

  if (expiring) {
    // Proactively refresh
    try {
      const result = await dedupeRefresh(accessDecoded.userId, async () => {
        return await refreshAccessOnly();
      });

      if (!result.success) {
        // Refresh failed but token still valid, allow access
        return { isAuth: true, userId: accessDecoded.userId, accessToken: accessToken, role: accessDecoded.role, email: accessDecoded.email };
      }

      return { isAuth: true, userId: result.userId, accessToken: result.accessToken, role: result.user?.role, email: result.user?.email };
    } catch (err) {
      // Error during refresh, but token still valid
      return { isAuth: true, userId: accessDecoded.userId, accessToken: accessToken, role: accessDecoded.role, email: accessDecoded.email };
    }
  }

  // Token is valid and not expiring soon
  return { isAuth: true, userId: accessDecoded.userId, accessToken: accessToken, role: accessDecoded.role, email: accessDecoded.email };
});

export const getUser = cache(async () => {
  const session = await verifySession();
  if (!session.isAuth) return null;

  try {
    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "";
    const accessToken = session.accessToken;

    if (!accessToken) return null;

    const response = await fetch(`${config.API_BASE_URL}/users/profile`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "User-Agent": userAgent,
      },
      next: { revalidate: 0 },
    });

    if (!response.ok) return null;

    const data = await response.json();
    return data.data?.user ? mapToProfileDTO(data.data.user) : null;
  } catch (error) {
    console.error("Error fetching user:", error);
    return null;
  }
});

export const getActivityLogs = cache(async (page = 1, limit = 15) => {
  const session = await verifySession();
  if (!session.isAuth) return { logs: [], pagination: { total: 0, pages: 0, current: page } };

  try {
    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "";
    const accessToken = session.accessToken;

    if (!accessToken) return { logs: [], pagination: { total: 0, pages: 0, current: page } };

    const response = await fetch(
      `${config.API_BASE_URL}/auth/activity?page=${page}&limit=${limit}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "User-Agent": userAgent,
        },
        next: { revalidate: 0 },
      },
    );

    if (!response.ok) {
      console.error("[DAL] Failed to fetch activity logs. Status:", response.status);
      return { logs: [], pagination: { total: 0, pages: 0, current: page } };
    }

    const data = await response.json();
    if (!data.data?.logs || !Array.isArray(data.data.logs)) {
      return { logs: [], pagination: { total: 0, pages: 0, current: page } };
    }

    const logs = data.data.logs.map(mapToActivityLogDTO);
    const pagination = data.data.pagination || { total: 0, pages: 0, current: page };

    return { logs, pagination };
  } catch (error) {
    console.error("Error fetching activities:", error);
    return { logs: [], pagination: { total: 0, pages: 0, current: page } };
  }
});

export const getDevices = cache(async () => {
  const session = await verifySession();
  if (!session.isAuth) return [];

  try {
    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "";
    const accessToken = session.accessToken;

    if (!accessToken) return [];

    const response = await fetch(
      `${config.API_BASE_URL}/auth/devices`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "User-Agent": userAgent,
        },
        next: { revalidate: 0 },
      },
    );

    if (!response.ok) {
      console.error("[DAL] Failed to fetch devices. Status:", response.status);
      return [];
    }

    const data = await response.json();
    if (!data.data || !Array.isArray(data.data)) {
      console.error("[DAL] Invalid devices data structure:", data);
      return [];
    }

    return data.data.map(mapToDeviceDTO);
  } catch (error) {
    console.error("Error fetching devices:", error);
    return [];
  }
});

export const getPasskeys = cache(async () => {
  const session = await verifySession();
  if (!session.isAuth) return [];

  try {
    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "";
    const accessToken = session.accessToken;

    if (!accessToken) return [];

    const response = await fetch(`${config.API_BASE_URL}/auth/passkeys`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "User-Agent": userAgent,
      },
      next: { revalidate: 0 },
    });

    if (!response.ok) return [];

    const data = await response.json();
    if (!data.data || !Array.isArray(data.data)) return [];

    return data.data.map(mapToPasskeyDTO);
  } catch (error) {
    console.error("Error fetching passkeys:", error);
    return [];
  }
});

export const getWebhooks = cache(async () => {
  const session = await verifySession();
  if (!session.isAuth) return [];

  try {
    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "";
    const accessToken = session.accessToken;

    if (!accessToken) return [];

    const response = await fetch(`${config.API_BASE_URL}/webhooks`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "User-Agent": userAgent,
      },
      next: { revalidate: 0 },
    });

    if (!response.ok) return [];

    const data = await response.json();
    if (!data.data?.webhooks || !Array.isArray(data.data.webhooks)) return [];

    return data.data.webhooks.map(mapToWebhookDTO);
  } catch (error) {
    console.error("Error fetching webhooks:", error);
    return [];
  }
});
