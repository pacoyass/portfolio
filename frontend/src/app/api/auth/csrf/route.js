import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(request) {
  try {
    const cookieStore = await cookies();
    const secret = request.headers.get("x-action-secret");

    if (secret !== process.env.INTERNAL_ACTION_SECRET) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }
    // Call the Express backend to get the CSRF token and cookie
    const res = await fetch("http://localhost:5000/api/auth/csrf", {
      headers: {
        Cookie: (await cookieStore).toString(),
      },
    });

    const data = await res.json();
    const csrfToken = res.headers.get("x-csrf-token");
    const setCookie = res.headers.getSetCookie();

    const response = NextResponse.json({
      status: "success",
      csrfToken,
    });

    // Forward the CSRF cookie to the browser on the Next.js domain
    for (const cookieString of setCookie) {
      const [nameValue, ...options] = cookieString.split("; ");
      const [name, value] = nameValue.split("=");

      response.cookies.set(name, value, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      });
    }

    return response;
  } catch (error) {
    console.error("[CSRF-API] Handshake failed:", error);
    return NextResponse.json(
      { status: "error", message: "CSRF handshake failed" },
      { status: 500 },
    );
  }
}

