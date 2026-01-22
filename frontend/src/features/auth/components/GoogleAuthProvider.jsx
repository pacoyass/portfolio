"use client";

import { GoogleOAuthProvider } from "@react-oauth/google";

export function GoogleAuthProvider({
  children,
}) {
  // const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const clientId =
    "183254520248-k5d7gicrqds6gb0v9146lh347migi1ep.apps.googleusercontent.com";

  if (!clientId) {
    return <>{children}</>;
  }

  return (
    <GoogleOAuthProvider clientId={clientId}>{children}</GoogleOAuthProvider>
  );
}

