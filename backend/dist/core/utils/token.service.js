import crypto from "crypto";
import prisma from "../config/prisma.js";
export class TokenService {
    /**
     * Generates a random secure token.
     */
    static generateRandomToken(bytes = 32) {
        return crypto.randomBytes(bytes).toString("hex");
    }
    /**
     * Creates a verification token for a user.
     */
    static async createVerificationToken(userId, tx) {
        const client = tx || prisma;
        const token = TokenService.generateRandomToken();
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
        return await client.verificationToken.create({
            data: { userId, token, expiresAt },
        });
    }
    /**
     * Creates a password reset token for a user.
     */
    static async createPasswordResetToken(email, tx) {
        const client = tx || prisma;
        const token = TokenService.generateRandomToken();
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
        return await client.passwordResetToken.create({
            data: { email, token, expiresAt },
        });
    }
}
