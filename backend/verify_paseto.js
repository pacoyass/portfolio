import fetch from "node-fetch";

async function verify() {
  try {
    const email = `test_${Date.now()}@example.com`;
    const password = "Password123!";

    console.log("1. Registering user:", email);
    const regRes = await fetch("http://localhost:5000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, name: "Test User" }),
    });

    if (!regRes.ok) {
      console.error("Registration failed:", await regRes.text());
      return;
    }
    console.log("✅ Registration success");

    console.log("2. Logging in...");
    const loginRes = await fetch("http://localhost:5000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const loginData = (await loginRes.json()) as any;
    if (!loginRes.ok) {
      console.error("❌ Login failed:", loginData);
      return;
    }

    const { accessToken, refreshToken } = loginData.data;
    console.log("Access Token:", accessToken.substring(0, 20) + "...");
    console.log("Refresh Token:", refreshToken.substring(0, 20) + "...");

    if (
      accessToken.startsWith("v4.public.") &&
      refreshToken.startsWith("v4.public.")
    ) {
      console.log("✅ PASETO v4 Public verified!");
    } else {
      console.error("❌ Tokens are NOT PASETO v4 Public");
      process.exit(1);
    }
  } catch (error) {
    console.error("❌ Verification script encountered an error:");
    console.error(error);
    process.exit(1);
  }
}

verify();
