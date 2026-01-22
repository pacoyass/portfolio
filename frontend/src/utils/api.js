

class ApiClient {
  baseUrl;
  refreshInProgress = false;
  subscribers = [];

  constructor(baseUrl) {
    this.baseUrl = baseUrl;
  }

  get fullHeaders() {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  onRefreshed(token) {
    this.subscribers.forEach((cb) => cb(token));
    this.subscribers = [];
  }

  addSubscriber(cb) {
    this.subscribers.push(cb);
  }

  async request(endpoint, options = {}) {
    const { params, ...init } = options;

    let url = `${this.baseUrl}${endpoint}`;
    if (params) {
      const query = new URLSearchParams(params).toString();
      url += `?${query}`;
    }

    const config = {
      ...init,
      headers: {
        ...this.fullHeaders,
        ...init.headers,
      },
      // CRITICAL: Ensure cookies are sent and received cross-origin
      credentials: "include",
    };

    try {
      const response = await fetch(url, config);

      // Handle 401 Unauthorized - Architectural Silent Refresh
      if (
        response.status === 401 &&
        !endpoint.includes("/refresh") &&
        !endpoint.includes("/login")
      ) {
        return this.handleUnauthorized(endpoint, init);
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "API Request failed");
      }

      return data;
    } catch (error) {
      console.error(`[API] Error at ${endpoint}:`, error.message);
      throw error;
    }
  }

  async handleUnauthorized(
    endpoint,
    init,
  ) {
    if (!this.refreshInProgress) {
      this.refreshInProgress = true;
      try {
        console.log("[API] Token expired, attempting refresh...");
        const refreshRes = await fetch(`${this.baseUrl}/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });

        const refreshData = await refreshRes.json();

        if (refreshRes.ok && refreshData.data?.accessToken) {
          const newToken = refreshData.data.accessToken;
          localStorage.setItem("token", newToken);
          this.onRefreshed(newToken);
          console.log("[API] Token refreshed successfully.");
        } else {
          console.error("[API] Refresh failed, redirecting to login");
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          window.location.href = "/login";
          throw new Error("Session expired");
        }
      } catch (err) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
        throw err;
      } finally {
        this.refreshInProgress = false;
      }
    }

    return new Promise((resolve) => {
      this.addSubscriber((token) => {
        const retryConfig = {
          ...init,
          headers: {
            ...init.headers,
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          credentials: "include",
        };
        resolve(this.request(endpoint, retryConfig));
      });
    });
  }

  get(endpoint, options) {
    return this.request(endpoint, { ...options, method: "GET" });
  }

  post(endpoint, body, options) {
    return this.request(endpoint, {
      ...options,
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  put(endpoint, body, options) {
    return this.request(endpoint, {
      ...options,
      method: "PUT",
      body: JSON.stringify(body),
    });
  }

  delete(endpoint, options) {
    return this.request(endpoint, { ...options, method: "DELETE" });
  }
}

export const apiClient = new ApiClient("http://localhost:5000/api");


