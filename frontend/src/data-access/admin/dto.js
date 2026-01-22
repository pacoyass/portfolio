import "server-only";
import { mapToActivityLogDTO } from "../auth/dto";



export function mapToAdminUserDTO(user) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        isActive: user.isActive,
        role: user.userRole?.name || "USER",
        mfaEnabled: user.mfaEnabled ?? false,
        hasPasskeys: (user.authenticators?.length || 0) > 0,
        createdAt: user.createdAt,
    };
}

export function mapToAdminAuditLogDTO(log) {
    return {
        ...mapToActivityLogDTO(log),
        user: log.user ? {
            name: log.user.name,
            email: log.user.email,
        } : null,
    };
}

export function mapToAdminRoleDTO(role) {
    return {
        id: role.id,
        name: role.name,
        description: role.description,
        isSystem: role.isSystem,
    };
}

