"use client";

import { useCheckSession } from "@/hooks/use-check-session";

export function SessionCheck() {
  useCheckSession();
  return null;
}

