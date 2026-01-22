import prisma from "../config/prisma.js";
import { ForbiddenError, UnauthorizedError } from "../errors/errors.js";
import { verifyAccessToken } from "../utils/auth.js";
export const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith("Bearer ")) {
            throw new UnauthorizedError("Missing or malformed access token");
        }
        const token = authHeader.split(" ")[1];
        const decoded = await verifyAccessToken(token);
        // Check if session has been revoked
        if (decoded.sessionId) {
            const session = await prisma.refreshToken.findUnique({
                where: { id: decoded.sessionId },
            });
            if (!session) {
                throw new UnauthorizedError("Session has been revoked");
            }
        }
        // Verify user still exists and is authorized
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: {
                id: true,
                userRole: {
                    include: {
                        permissions: {
                            include: {
                                permission: true,
                            },
                        },
                    },
                },
                name: true,
                email: true,
                isActive: true,
                deletedAt: true,
            },
        });
        if (!user || user.deletedAt) {
            throw new UnauthorizedError("User account no longer exists");
        }
        if (!user.isActive) {
            throw new ForbiddenError("Account is inactive");
        }
        const permissions = user.userRole?.permissions.map((p) => p.permission.name) || [];
        req.user = {
            userId: user.id,
            role: user.userRole?.name || "USER", // Fallback for old records
            permissions,
            name: user.name || "",
            email: user.email,
        };
        next();
    }
    catch (error) {
        next(error);
    }
};
export const requirePermission = (permission) => {
    return (req, res, next) => {
        // Allow ADMIN and SUPERADMIN to bypass permission checks
        if (req.user?.role === "ADMIN" || req.user?.role === "SUPERADMIN") {
            return next();
        }
        if (!req.user?.permissions.includes(permission)) {
            throw new ForbiddenError(`Permission denied: ${permission} required`);
        }
        next();
    };
};
export const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            throw new UnauthorizedError();
        }
        if (!allowedRoles.includes(req.user.role)) {
            throw new ForbiddenError("You do not have permission to access this resource");
        }
        next();
    };
};
