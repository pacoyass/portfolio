import rateLimit from "express-rate-limit";
/**
 * Strict rate limiter for authentication endpoints.
 * Prevents brute-force attacks by limiting requests from a single IP.
 */
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // Limit each IP to 10 login/signup attempts per window
    message: {
        status: "fail",
        message: "Too many login attempts from this IP. Please try again after 15 minutes.",
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    skipSuccessfulRequests: true, // Only count failed attempts?
    // Actually, for auth, we might want to count all attempts to prevent scanning.
});
/**
 * Very strict rate limiter for password reset requests.
 */
export const passwordResetLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // Limit each IP to 3 requests per hour
    message: {
        status: "fail",
        message: "Too many password reset requests. Please try again after an hour.",
    },
});
