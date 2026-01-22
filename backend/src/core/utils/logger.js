import morgan from "morgan";
import { config } from "../config/index.js";

export const logger = {
  info: (msg, data) =>
    console.log(`[INFO] ${new Date().toISOString()}: ${msg}`, data || ""),
  error: (msg, err) =>
    console.error(`[ERROR] ${new Date().toISOString()}: ${msg}`, err || ""),
  warn: (msg, data) =>
    console.warn(`[WARN] ${new Date().toISOString()}: ${msg}`, data || ""),
};

export const httpLogger = morgan(
  config.env === "development" ? "dev" : "combined",
);
