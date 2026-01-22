import prisma from "../../../core/config/prisma.js";
import { BadRequestError } from "../../../core/errors/errors.js";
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
        if (!profile)
            throw new BadRequestError("Profile not found");
        return profile;
    }
    /**
     * Updates a user's profile.
     */
    static async updateProfile(userId, data) {
        return await prisma.profile.update({
            where: { userId },
            data: {
                bio: data.bio,
                avatarUrl: data.avatarUrl,
                location: data.location,
                website: data.website,
            },
        });
    }
    /**
     * Updates user's display name.
     */
    static async updateName(userId, name) {
        return await prisma.user.update({
            where: { id: userId },
            data: { name },
        });
    }
}
