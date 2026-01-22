/**
 * Centralized frontend configuration.
 * Reads from environment variables with safe fallbacks for development.
 */
export const config = {
    // The backend API URL for server-side fetches
    API_BASE_URL: process.env.API_BASE_URL || "http://127.0.0.1:5000/api",

    // The public URL of the frontend application (for links, redirects, and CSP)
    APP_URL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",

    // Environment status
    isDev: process.env.NODE_ENV === "development",
    isProd: process.env.NODE_ENV === "production",
};
