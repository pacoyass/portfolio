"use client";

import { useRouter } from "next/navigation";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiClient } from "@/utils/api";





const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();

  // Background Session Monitor
  const refreshProfile = async () => {
    try {
      const data = await apiClient.get("/users/profile");
      if (data.status === "success") {
        setUser(data.data.user);
        localStorage.setItem("user", JSON.stringify(data.data.user));
      }
    } catch (err) {
      console.error("[Auth] Background profile refresh failed", err);
      // We don't necessarily logout here, the apiClient interceptor handles expired sessions
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const storedUser = localStorage.getItem("user");
      const storedToken = localStorage.getItem("token");

      if (storedUser && storedToken) {
        try {
          setUser(JSON.parse(storedUser));
          setToken(storedToken);
          // Proactive sync with backend on mount
          await refreshProfile();
        } catch (e) {
          localStorage.removeItem("user");
          localStorage.removeItem("token");
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = async (credentials) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.post("/auth/login", credentials);

      if (data.status === "success" && data.data) {
        const { user, accessToken } = data.data;
        setUser(user);
        setToken(accessToken);
        localStorage.setItem("user", JSON.stringify(user));
        localStorage.setItem("token", accessToken);
        router.push("/dashboard");
        return true;
      }
      return false;
    } catch (err) {
      setError(err.message || "Connection to secure servers failed.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.post("/auth/register", userData);
      if (data.status === "success") {
        router.push("/login");
        return true;
      }
      return false;
    } catch (err) {
      setError(err.message || "Identity creation failed.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch (e) {
      console.error("Logout error", e);
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      console.log("[Auth] Cleared auth storage while preserving preferences");
      router.push("/login");
    }
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        error,
        login,
        register,
        logout,
        clearError,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}


