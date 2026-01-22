import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import { v4 as uuidv4 } from "uuid";
import { config } from "../../../core/config/index.js";
import prisma from "../../../core/config/prisma.js";
import { BadRequestError, ForbiddenError, UnauthorizedError, } from "../../../core/errors/errors.js";
import { ActivityLogService } from "../../../core/utils/activity.service.js";
import { AuditAction, AuditService, } from "../../../core/utils/audit.service.js";
import { comparePassword, generateAccessToken, generateRefreshToken, hashPassword, hashToken, verifyRefreshToken, } from "../../../core/utils/auth.js";
import { DeviceService } from "../../../core/utils/device.service.js";
import { EmailService } from "../../../core/utils/email.service.js";
import { TokenService } from "../../../core/utils/token.service.js";
import { MfaService } from "./mfa.service.js";
import { WebhookService } from "./webhook.service.js";
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_TIME_MS = 30 * 60 * 1000; // 30 minutes
const googleClient = new OAuth2Client(config.auth.google.clientId);
export class AuthService {
    static async register(data) {
        const deviceInfo = data.deviceInfo;
        const { user: userWithoutPassword } = await prisma.$transaction(async (tx) => {
            const existingUser = await tx.user.findUnique({
                where: { email: data.email },
            });
            if (existingUser) {
                throw new BadRequestError("User already exists");
            }
            const hashedPassword = await hashPassword(data.password);
            const defaultRole = await tx.userRole.findUnique({
                where: { name: "USER" },
            });
            const user = await tx.user.create({
                data: {
                    email: data.email,
                    password: hashedPassword,
                    name: data.name,
                    roleId: defaultRole?.id,
                },
            });
            // Create Account record for email/password provider
            await tx.account.create({
                data: {
                    userId: user.id,
                    provider: "credentials",
                    providerAccountId: user.email,
                    type: "credentials",
                },
            });
            // Create empty Profile
            await tx.profile.create({
                data: { userId: user.id },
            });
            // Create Verification Token
            const vToken = await TokenService.createVerificationToken(user.id, tx);
            const verifyLink = `http://localhost:3000/auth/verify-email?token=${vToken.token}`;
            await EmailService.sendVerificationEmail(user.email, verifyLink);
            const { password, ...userWithoutPassword } = user;
            await ActivityLogService.log({
                userId: user.id,
                action: "REGISTER_SUCCESS",
                description: "New user registered via credentials",
                metadata: { email: user.email },
            }, tx);
            return { user: userWithoutPassword };
        });
        // Track Device (Outside transaction to avoid FK constraint issues)
        if (deviceInfo) {
            await DeviceService.trackDevice(userWithoutPassword.id, deviceInfo);
        }
        // Trigger user.created webhook (Outside transaction)
        WebhookService.triggerEvent("user.created", {
            id: userWithoutPassword.id,
            email: userWithoutPassword.email,
            name: userWithoutPassword.name,
            createdAt: userWithoutPassword.createdAt,
        });
        return userWithoutPassword;
    }
    static async login(data, deviceInfo, rememberMe = false) {
        const user = await prisma.user.findUnique({
            where: { email: data.email },
            include: { userRole: true },
        });
        if (!user) {
            await AuditService.log({
                action: AuditAction.LOGIN_FAILURE,
                ipAddress: deviceInfo.ip,
                userAgent: deviceInfo.ua,
                details: { email: data.email, reason: "User not found" },
            });
            throw new UnauthorizedError("Invalid credentials");
        }
        if (user.deletedAt) {
            await AuditService.log({
                userId: user.id,
                action: AuditAction.LOGIN_FAILURE,
                details: { email: data.email, reason: "Account deleted" },
            });
            throw new UnauthorizedError("Account no longer exists.");
        }
        if (user.lockUntil && user.lockUntil > new Date()) {
            await AuditService.log({
                userId: user.id,
                action: AuditAction.ACCOUNT_LOCKED,
                ipAddress: deviceInfo.ip,
                userAgent: deviceInfo.ua,
            });
            const remainingMinutes = Math.ceil((user.lockUntil.getTime() - Date.now()) / (60 * 1000));
            throw new ForbiddenError(`Account locked. Try again in ${remainingMinutes} minutes.`);
        }
        if (!user.isActive) {
            throw new ForbiddenError("Account is inactive. Please verify your email.");
        }
        if (!user.password) {
            await AuditService.log({
                userId: user.id,
                action: AuditAction.LOGIN_FAILURE,
                details: {
                    email: data.email,
                    reason: "Attempted password login on OAuth account",
                },
            });
            throw new UnauthorizedError("Please login with your social account.");
        }
        const isPasswordValid = await comparePassword(data.password, user.password);
        if (!isPasswordValid) {
            const newAttempts = user.failedLoginAttempts + 1;
            const isLocking = newAttempts >= MAX_FAILED_ATTEMPTS;
            await prisma.user.update({
                where: { id: user.id },
                data: {
                    failedLoginAttempts: isLocking ? 0 : newAttempts,
                    lockUntil: isLocking ? new Date(Date.now() + LOCK_TIME_MS) : null,
                },
            });
            if (isLocking) {
                await AuditService.log({
                    userId: user.id,
                    action: AuditAction.ACCOUNT_LOCKED,
                    ipAddress: deviceInfo.ip,
                    userAgent: deviceInfo.ua,
                    details: { reason: "Max attempts reached" },
                });
                throw new ForbiddenError(`Maximum login attempts reached. Account locked for 30 minutes.`);
            }
            await AuditService.log({
                userId: user.id,
                action: AuditAction.LOGIN_FAILURE,
                ipAddress: deviceInfo.ip,
                userAgent: deviceInfo.ua,
                details: { remainingAttempts: MAX_FAILED_ATTEMPTS - newAttempts },
            });
            throw new UnauthorizedError(`Invalid credentials. ${MAX_FAILED_ATTEMPTS - newAttempts} attempts remaining.`);
        }
        await prisma.user.update({
            where: { id: user.id },
            data: {
                failedLoginAttempts: 0,
                lockUntil: null,
            },
        });
        if (user.mfaEnabled) {
            return {
                status: "mfa_required",
                userId: user.id,
                message: "Two-factor authentication required",
            };
        }
        const sessionId = uuidv4();
        const accessToken = await generateAccessToken({
            userId: user.id,
            roleId: user.roleId,
            role: user.userRole?.name,
            sessionId,
        });
        const refreshToken = await generateRefreshToken({ userId: user.id });
        await DeviceService.trackDevice(user.id, deviceInfo);
        await EmailService.sendNewLoginAlert(user.email, {
            ip: deviceInfo.ip,
            os: "Unknown",
            browser: "Unknown",
        });
        await AuthService.cleanupExistingSession(user.id, deviceInfo.fingerprint);
        const refreshExpiresAt = new Date(Date.now() + (rememberMe ? 30 * 24 * 60 * 60 * 1000 : 2 * 60 * 60 * 1000));
        await prisma.refreshToken.create({
            data: {
                id: sessionId,
                tokenHash: hashToken(refreshToken),
                userId: user.id,
                expiresAt: refreshExpiresAt,
                ipAddress: deviceInfo.ip,
                userAgent: deviceInfo.ua,
                fingerprint: deviceInfo.fingerprint,
                rememberMe,
            },
        });
        const { password, ...userWithoutPassword } = user;
        await AuditService.log({
            userId: user.id,
            action: AuditAction.LOGIN_SUCCESS,
            ipAddress: deviceInfo.ip,
            userAgent: deviceInfo.ua,
        });
        await ActivityLogService.log({
            userId: user.id,
            action: "LOGIN_SUCCESS",
            description: "Successfully logged in with email and password",
            ipAddress: deviceInfo.ip,
            userAgent: deviceInfo.ua,
        });
        return { user: userWithoutPassword, accessToken, refreshToken };
    }
    static async refresh(token, deviceInfo) {
        const decoded = await verifyRefreshToken(token);
        const tokenHash = hashToken(token);
        const [storedToken, isBlacklisted] = await Promise.all([
            prisma.refreshToken.findUnique({
                where: { tokenHash },
                include: { user: { include: { userRole: true } } },
            }),
            prisma.blacklistedToken.findUnique({
                where: { tokenHash },
            }),
        ]);
        // If the token is blacklisted, this is a CRITICAL security event
        // Someone is attempting to use a revoked token - revoke ALL sessions immediately
        if (isBlacklisted) {
            const userId = isBlacklisted.userId;
            // Nuclear option: delete all active sessions for this user
            await prisma.refreshToken.deleteMany({
                where: { userId },
            });
            await AuditService.log({
                userId,
                action: AuditAction.REFRESH_REUSE_DETECTION,
                ipAddress: deviceInfo.ip,
                userAgent: deviceInfo.ua,
                details: {
                    reason: "Blacklisted token reuse - all sessions revoked",
                    blacklistedReason: isBlacklisted.reason,
                },
            });
            throw new UnauthorizedError("Security violation: This session was revoked. All your sessions have been terminated.");
        }
        if (!storedToken) {
            await AuditService.log({
                action: AuditAction.REFRESH_REUSE_DETECTION,
                ipAddress: deviceInfo.ip,
                userAgent: deviceInfo.ua,
                details: { reason: "Token not in DB" },
            });
            throw new UnauthorizedError("Invalid or expired refresh token");
        }
        if (storedToken.expiresAt < new Date()) {
            throw new UnauthorizedError("Invalid or expired refresh token");
        }
        // FINGERPRINT VERIFICATION
        if (storedToken.fingerprint &&
            deviceInfo.fingerprint &&
            storedToken.fingerprint !== deviceInfo.fingerprint) {
            console.warn("[Security] Refresh Token Fingerprint mismatch:", {
                stored: storedToken.fingerprint,
                provided: deviceInfo.fingerprint,
            });
        }
        const sessionId = uuidv4();
        const newAccessToken = await generateAccessToken({
            userId: storedToken.user.id,
            roleId: storedToken.user.roleId,
            role: storedToken.user.userRole?.name,
            sessionId,
        });
        const newRefreshToken = await generateRefreshToken({
            userId: storedToken.user.id,
        });
        await DeviceService.trackDevice(storedToken.userId, deviceInfo);
        await prisma.refreshToken.delete({
            where: { id: storedToken.id },
        });
        const refreshExpiresAt = new Date(Date.now() + (storedToken.rememberMe ? 30 * 24 * 60 * 60 * 1000 : 2 * 60 * 60 * 1000));
        await prisma.refreshToken.create({
            data: {
                id: sessionId,
                tokenHash: hashToken(newRefreshToken),
                userId: storedToken.userId,
                expiresAt: refreshExpiresAt,
                ipAddress: deviceInfo.ip,
                userAgent: deviceInfo.ua,
                fingerprint: deviceInfo.fingerprint,
                rememberMe: storedToken.rememberMe,
            },
        });
        await AuditService.log({
            userId: storedToken.userId,
            action: AuditAction.REFRESH_SUCCESS,
            ipAddress: deviceInfo.ip,
            userAgent: deviceInfo.ua,
        });
        return {
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
            rememberMe: storedToken.rememberMe,
        };
    }
    static async logout(token, deviceInfo = {}) {
        const tokenHash = hashToken(token);
        const refreshToken = await prisma.refreshToken.findUnique({
            where: { tokenHash },
        });
        if (refreshToken?.userId) {
            await ActivityLogService.log({
                userId: refreshToken.userId,
                action: "LOGOUT_SUCCESS",
                description: "User logged out successfully",
                ipAddress: deviceInfo.ip,
                userAgent: deviceInfo.ua,
            });
        }
        const result = await prisma.refreshToken.deleteMany({
            where: { tokenHash },
        });
        if (refreshToken) {
            await prisma.blacklistedToken
                .create({
                data: {
                    tokenHash,
                    userId: refreshToken.userId,
                    expiresAt: refreshToken.expiresAt,
                    reason: "User logout",
                },
            })
                .catch(() => { });
        }
        await AuditService.log({
            action: AuditAction.LOGOUT,
            ipAddress: deviceInfo.ip,
            userAgent: deviceInfo.ua,
            details: { tokenHash, deletedCount: result.count },
        });
    }
    static async googleLogin(idToken, deviceInfo, rememberMe = false) {
        if (!config.auth.google.clientId) {
            throw new Error("Google OAuth is not configured on the server.");
        }
        const ticket = await googleClient.verifyIdToken({
            idToken,
            audience: config.auth.google.clientId,
        });
        const payload = ticket.getPayload();
        if (!payload || !payload.email) {
            throw new UnauthorizedError("Invalid Google token");
        }
        const { email, sub: googleId, name, exp } = payload;
        const { user } = await prisma.$transaction(async (tx) => {
            const account = await tx.account.findUnique({
                where: {
                    provider_providerAccountId: {
                        provider: "google",
                        providerAccountId: googleId,
                    },
                },
                include: { user: { include: { userRole: true } } },
            });
            let finalUser;
            if (account) {
                finalUser = account.user;
                await tx.account.update({
                    where: { id: account.id },
                    data: {
                        id_token: idToken,
                        expires_at: exp,
                    },
                });
            }
            else {
                finalUser = await tx.user.findUnique({
                    where: { email },
                    include: { userRole: true },
                });
                if (!finalUser) {
                    finalUser = await tx.user.create({
                        data: {
                            email,
                            name,
                            isActive: true,
                            emailVerified: new Date(),
                        },
                        include: { userRole: true },
                    });
                    await AuditService.log({
                        userId: finalUser.id,
                        action: AuditAction.REGISTER_SUCCESS,
                        details: { email: finalUser.email, provider: "google" },
                    }, tx);
                    await tx.profile.create({
                        data: { userId: finalUser.id },
                    });
                }
                await tx.account.create({
                    data: {
                        userId: finalUser.id,
                        type: "oauth",
                        provider: "google",
                        providerAccountId: googleId,
                        id_token: idToken,
                        expires_at: exp,
                        token_type: "Bearer",
                        scope: "openid email profile",
                    },
                });
            }
            return { user: finalUser };
        });
        if (!user.isActive || user.deletedAt) {
            throw new ForbiddenError("Account is inactive or closed.");
        }
        const sessionId = uuidv4();
        const accessToken = await generateAccessToken({
            userId: user.id,
            roleId: user.roleId,
            role: user.userRole?.name,
            sessionId,
        });
        const refreshToken = await generateRefreshToken({ userId: user.id });
        await DeviceService.trackDevice(user.id, deviceInfo);
        const refreshExpiresAt = new Date(Date.now() + (rememberMe ? 30 * 24 * 60 * 60 * 1000 : 2 * 60 * 60 * 1000));
        await prisma.refreshToken.create({
            data: {
                id: sessionId,
                tokenHash: hashToken(refreshToken),
                userId: user.id,
                expiresAt: refreshExpiresAt,
                ipAddress: deviceInfo.ip,
                userAgent: deviceInfo.ua,
                fingerprint: deviceInfo.fingerprint,
                rememberMe,
            },
        });
        await AuditService.log({
            userId: user.id,
            action: AuditAction.LOGIN_SUCCESS,
            ipAddress: deviceInfo.ip,
            userAgent: deviceInfo.ua,
            details: { provider: "google" },
        });
        await ActivityLogService.log({
            userId: user.id,
            action: "LOGIN_SUCCESS",
            description: "Successfully logged in with Google OAuth",
            ipAddress: deviceInfo.ip,
            userAgent: deviceInfo.ua,
            metadata: { provider: "google" },
        });
        const { password, ...userWithoutPassword } = user;
        return { user: userWithoutPassword, accessToken, refreshToken };
    }
    static async verifyEmail(token) {
        const vToken = await prisma.verificationToken.findUnique({
            where: { token },
        });
        if (!vToken || vToken.expiresAt < new Date()) {
            throw new BadRequestError("Invalid or expired verification token");
        }
        await prisma.$transaction([
            prisma.user.update({
                where: { id: vToken.userId },
                data: { emailVerified: new Date() },
            }),
            prisma.verificationToken.delete({
                where: { id: vToken.id },
            }),
        ]);
        await ActivityLogService.log({
            userId: vToken.userId,
            action: "EMAIL_VERIFIED",
            description: "User successfully verified their email address",
            ipAddress: "N/A",
            userAgent: "N/A",
        });
        await AuditService.log({
            userId: vToken.userId,
            action: AuditAction.UPDATE_PROFILE,
            details: { reason: "Email verified" },
        });
        return { success: true, message: "Email verified successfully" };
    }
    static async forgotPassword(email) {
        const user = await prisma.user.findUnique({
            where: { email: email.toLowerCase() },
        });
        if (!user) {
            return {
                success: true,
                message: "If an account exists, a reset link has been sent",
            };
        }
        const resetToken = await TokenService.createPasswordResetToken(user.email);
        const resetLink = `http://localhost:3000/auth/reset-password?token=${resetToken.token}`;
        await EmailService.sendPasswordResetEmail(user.email, resetLink);
        return {
            success: true,
            message: "If an account exists, a reset link has been sent",
        };
    }
    static async resetPassword(token, data) {
        const resetToken = await prisma.passwordResetToken.findUnique({
            where: { token },
        });
        if (!resetToken || resetToken.expiresAt < new Date()) {
            throw new BadRequestError("Invalid or expired reset token");
        }
        const hashedPassword = await hashPassword(data.password);
        const user = await prisma.user.findUnique({
            where: { email: resetToken.email },
        });
        if (!user)
            throw new BadRequestError("User not found");
        await prisma.$transaction([
            prisma.user.update({
                where: { email: resetToken.email },
                data: { password: hashedPassword },
            }),
            prisma.passwordResetToken.deleteMany({
                where: { email: resetToken.email },
            }),
        ]);
        await ActivityLogService.log({
            userId: user.id,
            action: "PASSWORD_RESET",
            description: "Password was reset successfully via email link",
            ipAddress: data.ip || "Unknown",
            userAgent: data.ua || "Unknown",
        });
        await AuditService.log({
            userId: user.id,
            action: AuditAction.UPDATE_PASSWORD,
            details: { method: "forgot-password" },
        });
        return { success: true, message: "Password reset successfully" };
    }
    static async verifyMfa(userId, data, deviceInfo) {
        const rememberMe = data.rememberMe || false;
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { userRole: true, mfaRecoveryCodes: true },
        });
        if (!user || !user.mfaEnabled) {
            throw new UnauthorizedError("MFA not enabled or user not found");
        }
        let isValid = false;
        if (data.token) {
            if (!user.mfaSecret)
                throw new Error("MFA secret missing");
            isValid = MfaService.verifyToken(data.token, user.mfaSecret);
        }
        else if (data.recoveryCode) {
            const hashedCode = crypto
                .createHash("sha256")
                .update(data.recoveryCode.toUpperCase())
                .digest("hex");
            const codeRecord = user.mfaRecoveryCodes.find((c) => c.codeHash === hashedCode && !c.used);
            if (codeRecord) {
                isValid = true;
                await prisma.mfaRecoveryCode.update({
                    where: { id: codeRecord.id },
                    data: { used: true },
                });
            }
        }
        if (!isValid) {
            await AuditService.log({
                userId: user.id,
                action: AuditAction.LOGIN_FAILURE,
                ipAddress: deviceInfo.ip,
                userAgent: deviceInfo.ua,
                details: { reason: "Invalid MFA token/code" },
            });
            throw new UnauthorizedError("Invalid verification code");
        }
        const sessionId = uuidv4();
        await AuthService.cleanupExistingSession(user.id, deviceInfo.fingerprint);
        const accessToken = await generateAccessToken({
            userId: user.id,
            roleId: user.roleId,
            role: user.userRole?.name,
            sessionId,
        });
        const refreshToken = await generateRefreshToken({ userId: user.id });
        await DeviceService.trackDevice(user.id, deviceInfo);
        const refreshExpiresAt = new Date(Date.now() + (rememberMe ? 30 * 24 * 60 * 60 * 1000 : 2 * 60 * 60 * 1000));
        await prisma.refreshToken.create({
            data: {
                id: sessionId,
                tokenHash: hashToken(refreshToken),
                userId: user.id,
                expiresAt: refreshExpiresAt,
                ipAddress: deviceInfo.ip,
                userAgent: deviceInfo.ua,
                fingerprint: deviceInfo.fingerprint,
                rememberMe,
            },
        });
        await AuditService.log({
            userId: user.id,
            action: AuditAction.LOGIN_SUCCESS,
            ipAddress: deviceInfo.ip,
            userAgent: deviceInfo.ua,
            details: { mfa: true },
        });
        await EmailService.sendNewLoginAlert(user.email, {
            ip: deviceInfo.ip,
            os: "Unknown",
            browser: "Unknown",
        });
        const { password, ...userWithoutPassword } = user;
        return { user: userWithoutPassword, accessToken, refreshToken };
    }
    static async setupMfa(userId) {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new BadRequestError("User not found");
        const { secret, otpauth } = MfaService.generateSecret(user.email);
        const qrCode = await MfaService.generateQRCode(otpauth);
        return { secret, qrCode };
    }
    static async finalizeMfa(userId, secret, token) {
        const isValid = MfaService.verifyToken(token, secret);
        if (!isValid)
            throw new BadRequestError("Invalid verification code");
        const recoveryCodes = MfaService.generateRecoveryCodes();
        const hashedCodes = MfaService.hashCodes(recoveryCodes);
        await prisma.$transaction([
            prisma.user.update({
                where: { id: userId },
                data: {
                    mfaEnabled: true,
                    mfaSecret: secret,
                },
            }),
            ...hashedCodes.map((codeHash) => prisma.mfaRecoveryCode.create({
                data: {
                    userId,
                    codeHash,
                },
            })),
        ]);
        await ActivityLogService.log({
            userId,
            action: "MFA_ENABLED",
            description: "Two-factor authentication has been enabled",
        });
        const user = await prisma.user.findUnique({ where: { id: userId } });
        await EmailService.sendMfaAlert(user?.email || "", true);
        return { recoveryCodes };
    }
    static async disableMfa(userId) {
        await prisma.$transaction([
            prisma.user.update({
                where: { id: userId },
                data: {
                    mfaEnabled: false,
                    mfaSecret: null,
                },
            }),
            prisma.mfaRecoveryCode.deleteMany({
                where: { userId },
            }),
        ]);
        await ActivityLogService.log({
            userId,
            action: "MFA_DISABLED",
            description: "Two-factor authentication has been disabled",
        });
        const user = await prisma.user.findUnique({ where: { id: userId } });
        await EmailService.sendMfaAlert(user?.email || "", false);
        return { success: true };
    }
    static async finalizePasskeyLogin(userId, deviceInfo, sessionId, rememberMe = false) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { userRole: true },
        });
        if (!user)
            throw new Error("User not found");
        const accessToken = await generateAccessToken({
            userId: user.id,
            roleId: user.roleId,
            role: user.userRole?.name,
            sessionId,
        });
        const refreshToken = await generateRefreshToken({ userId: user.id });
        await DeviceService.trackDevice(user.id, deviceInfo);
        await EmailService.sendNewLoginAlert(user.email || "", {
            ip: deviceInfo.ip,
            os: "Unknown",
            browser: "Unknown",
        });
        await AuthService.cleanupExistingSession(user.id, deviceInfo.fingerprint);
        const refreshExpiresAt = new Date(Date.now() + (rememberMe ? 30 * 24 * 60 * 60 * 1000 : 2 * 60 * 60 * 1000));
        await prisma.refreshToken.create({
            data: {
                id: sessionId,
                tokenHash: hashToken(refreshToken),
                userId: user.id,
                expiresAt: refreshExpiresAt,
                ipAddress: deviceInfo.ip,
                userAgent: deviceInfo.ua,
                fingerprint: deviceInfo.fingerprint,
                rememberMe,
            },
        });
        await ActivityLogService.log({
            userId: user.id,
            action: "LOGIN_SUCCESS",
            description: "Successfully logged in with Passkey",
            ipAddress: deviceInfo.ip,
            userAgent: deviceInfo.ua,
        });
        return { accessToken, refreshToken, rememberMe };
    }
    static async cleanupExistingSession(userId, fingerprint) {
        if (!fingerprint)
            return;
        // Find existing sessions with the same fingerprint
        const existingSessions = await prisma.refreshToken.findMany({
            where: {
                userId,
                fingerprint,
            },
        });
        if (existingSessions.length > 0) {
            console.log(`[AuthService] Cleaning up ${existingSessions.length} existing session(s) for fingerprint ${fingerprint}`);
            await prisma.refreshToken.deleteMany({
                where: {
                    id: { in: existingSessions.map((s) => s.id) },
                },
            });
        }
    }
}
