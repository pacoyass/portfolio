import prisma from "../../../core/config/prisma.js";
import { BadRequestError } from "../../../core/errors/errors.js";
import { ActivityLogService } from "../../../core/utils/activity.service.js";
import { AuditAction, AuditService } from "../../../core/utils/audit.service.js";

export class UserService {
  /**
   * Gets a user's profile.
   */
  static async getProfile(userId) {
    const profile = await prisma.profile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            isActive: true,
            createdAt: true,
            mfaEnabled: true,
            userRole: {
              select: { name: true },
            },
            authenticators: {
              select: { id: true },
            },
          },
        },
      },
    });

    if (!profile) throw new BadRequestError("Profile not found");
    return profile;
  }

  /**
   * Updates a user's profile.
   */
  static async updateProfile(
    userId,
    data,
  ) {
    const updatedProfile = await prisma.profile.update({
      where: { userId },
      data: {
        bio: data.bio,
        avatarUrl: data.avatarUrl,
        location: data.location,
        website: data.website,
      },
    });

    await AuditService.log({
      userId,
      action: AuditAction.UPDATE_PROFILE,
      details: { fields: Object.keys(data) },
    });

    await ActivityLogService.log({
      userId,
      action: "UPDATE_PROFILE",
      description: "Updated profile details",
    });

    return updatedProfile;
  }

  /**
   * Updates user's display name.
   */
  static async updateName(userId, name) {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { name },
    });

    await AuditService.log({
      userId,
      action: AuditAction.UPDATE_PROFILE,
      details: { field: "name", newValue: name },
    });

    await ActivityLogService.log({
      userId,
      action: "UPDATE_NAME",
      description: "Updated display name",
    });

    return updatedUser;
  }
}

