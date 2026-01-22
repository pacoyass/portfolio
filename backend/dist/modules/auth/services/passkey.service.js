import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse, } from "@simplewebauthn/server";
import { config } from "../../../core/config/index.js";
import prisma from "../../../core/config/prisma.js";
const RP_ID = config.env === "production" ? "yourdomain.com" : "localhost";
const ORIGIN = config.env === "production" ? `https://${RP_ID}` : `http://${RP_ID}:3000`;
export class PasskeyService {
    /**
     * Generates registration options for the browser.
     */
    static async generateRegistrationOptions(userId) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { authenticators: true },
        });
        if (!user)
            throw new Error("User not found");
        return await generateRegistrationOptions({
            rpName: "Advanced Auth System",
            rpID: RP_ID,
            userID: Buffer.from(user.id),
            userName: user.email,
            userDisplayName: user.name || user.email,
            attestationType: "none",
            excludeCredentials: user.authenticators.map((auth) => ({
                id: auth.credentialID,
                type: "public-key",
                transports: auth.transports,
            })),
            authenticatorSelection: {
                residentKey: "preferred",
                userVerification: "preferred",
                authenticatorAttachment: "platform", // Fast login (FaceID/TouchID)
            },
        });
    }
    /**
     * Verifies the registration response and saves the authenticator.
     */
    static async verifyRegistrationResponse(userId, currentChallenge, response) {
        const verification = await verifyRegistrationResponse({
            response,
            expectedChallenge: currentChallenge,
            expectedOrigin: ORIGIN,
            expectedRPID: RP_ID,
        });
        if (verification.verified && verification.registrationInfo) {
            const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
            await prisma.authenticator.create({
                data: {
                    userId,
                    credentialID: credential.id,
                    publicKey: Buffer.from(credential.publicKey),
                    counter: credential.counter,
                    deviceType: credentialDeviceType,
                    backedUp: credentialBackedUp,
                    transports: credential.transports || [],
                },
            });
            return { success: true };
        }
        throw new Error("Registration verification failed");
    }
    /**
     * Generates authentication options for login.
     */
    static async generateAuthenticationOptions(email) {
        const user = await prisma.user.findUnique({
            where: { email },
            include: { authenticators: true },
        });
        if (!user)
            throw new Error("User not found");
        return await generateAuthenticationOptions({
            rpID: RP_ID,
            allowCredentials: user.authenticators.map((auth) => ({
                id: auth.credentialID,
                type: "public-key",
                transports: auth.transports,
            })),
            userVerification: "preferred",
        });
    }
    /**
     * Verifies the authentication response.
     */
    static async verifyAuthenticationResponse(email, currentChallenge, response) {
        const user = await prisma.user.findUnique({
            where: { email },
            include: { authenticators: true },
        });
        if (!user)
            throw new Error("User not found");
        const authenticator = user.authenticators.find((auth) => auth.credentialID === response.id);
        if (!authenticator)
            throw new Error("Authenticator not found");
        const verification = await verifyAuthenticationResponse({
            response,
            expectedChallenge: currentChallenge,
            expectedOrigin: ORIGIN,
            expectedRPID: RP_ID,
            credential: {
                id: authenticator.credentialID,
                publicKey: authenticator.publicKey,
                counter: Number(authenticator.counter),
                transports: authenticator.transports,
            },
        });
        if (verification.verified) {
            // Update counter
            await prisma.authenticator.update({
                where: { id: authenticator.id },
                data: {
                    counter: verification.authenticationInfo.newCounter,
                    lastUsedAt: new Date(),
                },
            });
            return { success: true, user };
        }
        throw new Error("Authentication verification failed");
    }
    /**
     * Lists all passkeys for a user.
     */
    static async listByUser(userId) {
        return await prisma.authenticator.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
        });
    }
    /**
     * Deletes a passkey.
     */
    static async delete(userId, id) {
        return await prisma.authenticator.delete({
            where: { id, userId },
        });
    }
}
