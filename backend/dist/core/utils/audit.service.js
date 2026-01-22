import prisma from "../config/prisma.js";
import { logger } from "./logger.js";
export var AuditAction;
(function (AuditAction) {
    AuditAction["LOGIN_SUCCESS"] = "LOGIN_SUCCESS";
    AuditAction["LOGIN_FAILURE"] = "LOGIN_FAILURE";
    AuditAction["LOGOUT"] = "LOGOUT";
    AuditAction["REFRESH_SUCCESS"] = "REFRESH_SUCCESS";
    AuditAction["REFRESH_REUSE_DETECTION"] = "REFRESH_REUSE_DETECTION";
    AuditAction["ACCOUNT_LOCKED"] = "ACCOUNT_LOCKED";
    AuditAction["PASSWORD_CHANGE"] = "PASSWORD_CHANGE";
    AuditAction["UPDATE_PASSWORD"] = "UPDATE_PASSWORD";
    AuditAction["UPDATE_PROFILE"] = "UPDATE_PROFILE";
    AuditAction["UNAUTHORIZED_ACCESS"] = "UNAUTHORIZED_ACCESS";
    AuditAction["REGISTER_SUCCESS"] = "REGISTER_SUCCESS";
})(AuditAction || (AuditAction = {}));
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
            logger.info(`[Audit] ${data.action} - User: ${data.userId || "Anonymous"}`);
        }
        catch (error) {
            logger.error("[Audit] Failed to create audit log entry", error);
        }
    }
}
