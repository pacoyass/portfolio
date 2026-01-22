import crypto from "crypto";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import RedisStore from "rate-limit-redis";
import { getRedisClient, isRedisAvailable } from "../config/redis.js";
import { logger } from "../utils/logger.js";

/**
 * Creates a rate limiter store - uses Redis if available, falls back to memory.
 */
function createStore(prefix) {
  const redis = getRedisClient();

  if (redis && isRedisAvailable()) {
    logger.info(`[RateLimit] Using Redis store for ${prefix}`);
    return new RedisStore({
      sendCommand: async (...args) =>
        redis.call(args[0], ...args.slice(1)),
      prefix: `rl:${prefix}:`,
    });
  }

  logger.info(`[RateLimit] Using memory store for ${prefix} (Redis unavailable)`);
  return undefined; // Falls back to default memory store
}

/**
 * Strict rate limiter for authentication endpoints.
 * Prevents brute-force attacks by limiting requests from a single IP.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 login/signup attempts per window
  handler: (req, res) => {
    const retryAfter = res.getHeader('Retry-After');
    let timeMessage = '15 minutes';

    if (retryAfter) {
      const seconds = parseInt(String(retryAfter), 10);
      const minutes = Math.ceil(seconds / 60);

      if (minutes === 1) {
        timeMessage = '1 minute';
      } else if (minutes < 1) {
        timeMessage = `${seconds} seconds`;
      } else {
        timeMessage = `${minutes} minutes`;
      }
    }

    res.status(429).json({
      status: 'fail',
      message: `Too many login attempts from this IP. Please try again after ${timeMessage}.`,
    });
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createStore("auth"),
});

/**
 * Permissive rate limiter for token refresh endpoint.
 * Allows frequent legitimate refresh attempts from authenticated users.
 * Scoped by session (refresh token) to prevent cross-device coupling.
 */
export const refreshLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // Relaxed to 100 to support multi-device development testing (4+ devices)
  keyGenerator: async (req, res) => {
    const token = req.cookies?.refreshToken;
    if (token) {
      // Hash the token to use it as a safe/anonymous key for Redis/Memory mapping
      return crypto.createHash("sha256").update(token).digest("hex");
    }
    // Fallback to hashed IP using the library's helper to ensure IPv6 compatibility
    // @ts-ignore - The library helper expects (req, res), but the editor is confused about types
    const ip = await ipKeyGenerator(req, res);
    return crypto.createHash("sha256").update(String(ip)).digest("hex");
  },
  handler: (req, res) => {
    const retryAfter = res.getHeader('Retry-After');
    const seconds = retryAfter ? parseInt(String(retryAfter), 10) : 60;

    res.status(429).json({
      status: 'fail',
      message: `Too many refresh attempts for this session. Please try again in ${seconds} seconds.`,
    });
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createStore("refresh"),
});


/**
 * Very strict rate limiter for password reset requests.
 */
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // Limit each IP to 3 requests per hour
  handler: (req, res) => {
    const retryAfter = res.getHeader('Retry-After');
    let timeMessage = 'an hour';

    if (retryAfter) {
      const seconds = parseInt(String(retryAfter), 10);
      const minutes = Math.ceil(seconds / 60);

      if (minutes < 60) {
        timeMessage = minutes === 1 ? '1 minute' : `${minutes} minutes`;
      } else {
        timeMessage = 'an hour';
      }
    }

    res.status(429).json({
      status: 'fail',
      message: `Too many password reset requests. Please try again after ${timeMessage}.`,
    });
  },
  store: createStore("pwd-reset"),
});

/**
 * General API rate limiter.
 * Scoped by session (Authorization header or refresh token) to prevent cross-device coupling.
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5000, // Increased for heavy multi-device development usage
  skip: (req) => {
    const url = req.originalUrl || req.url || "";
    return url.split("?")[0] === "/api/auth/csrf";
  },
  keyGenerator: async (req, res) => {
    // 1. Try Refresh Token (Session Persistence)
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) {
      return crypto.createHash("sha256").update(refreshToken).digest("hex");
    }

    // 2. Try Authorization Header (Stateless Access Token)
    const authHeader = req.headers?.authorization;
    if (authHeader) {
      return crypto.createHash("sha256").update(authHeader).digest("hex");
    }

    // 3. Fallback to hashed IP (Anonymous)
    // @ts-ignore - The library helper expects (req, res), but the editor is confused about types
    const ip = await ipKeyGenerator(req, res);
    return crypto.createHash("sha256").update(String(ip)).digest("hex");
  },
  message: {
    status: "fail",
    message: "Too many requests, please try again later.",
  },
  store: createStore("api"),
});

