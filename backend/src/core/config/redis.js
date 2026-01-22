import Redis from "ioredis";
import { logger } from "../utils/logger.js";

/**
 * Redis client for rate limiting and caching.
 * Falls back gracefully if Redis is unavailable.
 */

let redisClient = null;
let connectionAttempted = false;

export function getRedisClient() {
    if (redisClient) return redisClient;
    if (connectionAttempted) return null;

    const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
    connectionAttempted = true;

    try {
        redisClient = new Redis(redisUrl, {
            maxRetriesPerRequest: 3,
            enableReadyCheck: true,
            lazyConnect: true,
            retryStrategy: (times) => {
                if (times > 3) {
                    // Stop retrying after 3 attempts to avoid log spam
                    return null;
                }
                return Math.min(times * 50, 2000);
            },
        });

        redisClient.on("error", (err) => {
            logger.warn("[Redis] Connection error - falling back to memory store:", err.message);
        });

        redisClient.on("connect", () => {
            logger.info("[Redis] Connected successfully for rate limiting");
        });

        // Attempt connection
        redisClient.connect().catch((err) => {
            logger.warn("[Redis] Failed to connect - rate limiting will use memory store:", err.message);
            redisClient = null;
        });

        return redisClient;
    } catch (err) {
        logger.warn("[Redis] Initialization failed - using memory store:", err.message);
        return null;
    }
}

export function isRedisAvailable() {
    return redisClient !== null && redisClient.status === "ready";
}
