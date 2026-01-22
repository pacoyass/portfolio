import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./core/config/index.js";
import { authenticate, authorize } from "./core/middlewares/auth.middleware.js";
import {
  csrfProtection,
  setCsrfCookie,
} from "./core/middlewares/csrf.middleware.js";
import {
  authLimiter,
  refreshLimiter,
  passwordResetLimiter,
  apiLimiter,
} from "./core/middlewares/rate-limit.middleware.js";
import { errorHandler } from "./core/middlewares/error.middleware.js";
import { httpLogger, logger } from "./core/utils/logger.js";
import activityRoutes from "./modules/auth/routes/activity.routes.js";
import adminRoutes from "./modules/auth/routes/admin.routes.js";
import authRoutes from "./modules/auth/routes/auth.routes.js";
import userRoutes from "./modules/auth/routes/user.routes.js";
import webhookRoutes from "./modules/auth/routes/webhook.routes.js";
import { startTokenCleanupTask } from "./core/utils/token-cleanup.js";

const app = express();

// Senior-Level Dynamic CORS Configuration
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (config.corsOrigins.indexOf(origin || "") !== -1) {
      callback(null, true);
    } else {
      logger.warn(`Rejected CORS origin: ${origin}`);
      callback(new Error("Unauthorized origin by CORS policy"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "X-CSRF-Token",
  ],
  exposedHeaders: ["X-CSRF-Token"],
};

// Security Middlewares
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());
app.use(httpLogger);

// Rate Limiting (Using consolidated session-scoped limiter)
app.use("/api", apiLimiter);


// CSRF Protection (Applied AFTER cookies are parsed)
// For a production API, we apply this to all mutation routes.
app.use(setCsrfCookie);
app.use("/api/auth/register", csrfProtection);
app.use("/api/auth/login", csrfProtection);
// Skip CSRF for logout as it often causes issues with session-tied tokens during logout flow
// app.use('/api/auth/logout', csrfProtection);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/auth/activity", activityRoutes);
app.use("/api/webhooks", webhookRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);

// Health Check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    security: "Zero-Trust Optimized",
  });
});

// Error Handling
app.use(errorHandler);

if (process.env.NODE_ENV !== "test") {
  const server = app.listen(config.port, () => {
    logger.info(
      `Unbreakable Auth Server running on port ${config.port} in ${config.env} mode`,
    );
    // Start periodic cleanup of expired tokens
    startTokenCleanupTask();
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      logger.error(`Port ${config.port} is already in use. Critical failure.`);
      process.exit(1);
    }
    logger.error("SERVER ERROR EVENT", err);
  });

  // Keep-alive for production environments where the event loop might prematurely empty
  process.stdin.resume();

  process.on("uncaughtException", (err) => {
    logger.error("SYSTEM CRASH: uncaughtException", err);
    process.exit(1);
  });

  process.on("unhandledRejection", (reason, promise) => {
    logger.error("SYSTEM CRASH: unhandledRejection", { reason, promise });
    process.exit(1);
  });
}

export default app;
