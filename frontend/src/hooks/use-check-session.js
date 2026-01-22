"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { checkSession } from "@/features/auth/actions/auth";
import { protectedRoutes } from "@/lib/routes";

export function useCheckSession() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Immediate check on route change
    const validateSession = async () => {
      const isProtectedRoute = protectedRoutes.some((route) =>
        pathname.startsWith(route),
      );

      try {
        const isValid = await checkSession();
        if (!isValid && isProtectedRoute) {
          console.log(
            "[useCheckSession] Session invalid on protected route. Redirecting to login.",
          );
          router.push("/login");
        } else if (isValid) {
          // Force refresh to get latest server data (new devices, revoked sessions, etc.)
          router.refresh();
        }
      } catch (error) {
        console.error("Session check failed", error);
      }
    };

    // Check on every route change
    validateSession();

    // Also check every 10 seconds as a fallback
    const interval = setInterval(validateSession, 5 * 1000);

    return () => clearInterval(interval);
  }, [pathname, router]);
}

