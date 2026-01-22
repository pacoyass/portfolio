import prisma from "../config/prisma.js";
import { logger } from "./logger.js";

export const AuditAction = {
  LOGIN_SUCCESS: "LOGIN_SUCCESS",
  LOGIN_FAILURE: "LOGIN_FAILURE",
  LOGOUT: "LOGOUT",
  REFRESH_SUCCESS: "REFRESH_SUCCESS",
  REFRESH_REUSE_DETECTION: "REFRESH_REUSE_DETECTION",
  ACCOUNT_LOCKED: "ACCOUNT_LOCKED",
  PASSWORD_CHANGE: "PASSWORD_CHANGE",
  UPDATE_PASSWORD: "UPDATE_PASSWORD",
  UPDATE_PROFILE: "UPDATE_PROFILE",
  UNAUTHORIZED_ACCESS: "UNAUTHORIZED_ACCESS",
  REGISTER_SUCCESS: "REGISTER_SUCCESS",
  SUSPICIOUS_ACTIVITY: "SUSPICIOUS_ACTIVITY",
  UPDATE_ROLE: "UPDATE_ROLE",
  CREATE_WEBHOOK: "CREATE_WEBHOOK",
  DELETE_WEBHOOK: "DELETE_WEBHOOK",
  MANAGE_PASSKEY: "MANAGE_PASSKEY",
  NEW_DEVICE_DETECTED: "NEW_DEVICE_DETECTED",
};

export class AuditService {
  static async log(data, tx) {
    const client = tx || prisma;
    try {
      await client.auditLog.create({
        data: {
          userId: data.userId,
          action: data.action,
          ipAddress: data.ipAddress,
          userAgent: data.userAgent,
          details: data.details || {},
        },
      });
      logger.info(
        `[Audit] ${data.action} - User: ${data.userId || "Anonymous"}`,
      );
    } catch (error) {
      logger.error("[Audit] Failed to create audit log entry", error);
    }
  }
}
