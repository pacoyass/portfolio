import prisma from "../../../core/config/prisma.js";
import { BadRequestError } from "../../../core/errors/errors.js";
import { AuditAction, AuditService } from "../../../core/utils/audit.service.js";

export class AdminService {
    /**
     * List all users with pagination and search.
     */
    static async getUsers(page = 1, limit = 10, search = "") {
        const skip = (page - 1) * limit;

        const where = search
            ? {
                OR: [
                    { name: { contains: search, mode: "insensitive" } },
                    { email: { contains: search, mode: "insensitive" } },
                ],
            }
            : {};

        const [users, total] = await Promise.all([
            prisma.user.findMany({
                where,
                skip,
                take: limit,
                select: {
                    id: true,
                    name: true,
                    email: true,
                    isActive: true,
                    createdAt: true,
                    userRole: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
            }),
            prisma.user.count({ where }),
        ]);

        return {
            users,
            pagination: {
                total,
                pages: Math.ceil(total / limit),
                page,
                limit,
            },
        };
    }

    /**
     * Updates a user's role.
     */
    static async updateUserRole(userId, roleName, adminId) {
        const role = await prisma.userRole.findUnique({
            where: { name: roleName },
        });

        if (!role) {
            throw new BadRequestError(`Role ${roleName} not found`);
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { roleId: role.id },
            include: { userRole: true },
        });

        await AuditService.log({
            userId: adminId, // The admin performing the action
            action: AuditAction.UPDATE_ROLE,
            details: {
                targetUserId: userId,
                targetUserEmail: updatedUser.email,
                newRole: roleName,
            },
        });

        return updatedUser;
    }

    /**
     * Fetches system-wide audit logs.
     */
    static async getAuditLogs(page = 1, limit = 20) {
        const skip = (page - 1) * limit;

        const [logs, total] = await Promise.all([
            prisma.auditLog.findMany({
                skip,
                take: limit,
                include: {
                    user: {
                        select: {
                            name: true,
                            email: true,
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
            }),
            prisma.auditLog.count(),
        ]);

        return {
            logs,
            pagination: {
                total,
                pages: Math.ceil(total / limit),
                page,
                limit,
            },
        };
    }

    /**
     * List all available roles.
     */
    static async getRoles() {
        return await prisma.userRole.findMany({
            orderBy: { name: "asc" },
        });
    }
}

