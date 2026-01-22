import { config } from "../../../core/config/index.js";
import { AppError } from "../../../core/errors/errors.js";
import { AuthService } from "../services/auth.service.js";
import { PasskeyService } from "../services/passkey.service.js";
const MAX_FAILED_ATTEMPTS = 5;
import { v4 as uuidv4 } from "uuid";
export class AuthController {
    static getCookieOptions(rememberMe = false) {
        return {
            httpOnly: true,
            secure: config.env === "production",
            sameSite: (config.env === "production" ? "none" : "lax"),
            // If rememberMe is false, we set a short maxAge (e.g. 2 hours) or let it be a session cookie.
            // For this system, let's use 2 hours for session-only, 30 days for remember me.
            maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : 2 * 60 * 60 * 1000,
            path: "/",
        };
    }
    static async register(req, res, next) {
        try {
            const deviceInfo = {
                ip: req.ip,
                ua: req.get("User-Agent"),
                fingerprint: req.body.fingerprint,
            };
            const user = await AuthService.register({ ...req.body, deviceInfo });
            res.status(201).json({ status: "success", data: { user } });
        }
        catch (error) {
            next(error);
        }
    }
    static async login(req, res, next) {
        try {
            const deviceInfo = {
                ip: req.ip,
                ua: req.get("User-Agent"),
                fingerprint: req.body.fingerprint,
            };
            const rememberMe = !!req.body.rememberMe;
            const result = await AuthService.login(req.body, deviceInfo, rememberMe);
            if (result.status === "mfa_required") {
                return res.json({
                    status: "mfa_required",
                    data: {
                        userId: result.userId,
                        message: result.message,
                    },
                });
            }
            const { user, accessToken, refreshToken } = result;
            res.cookie("refreshToken", refreshToken, AuthController.getCookieOptions(rememberMe));
            res.json({
                status: "success",
                data: { user, accessToken, refreshToken, rememberMe },
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async googleLogin(req, res, next) {
        try {
            const { idToken } = req.body;
            const deviceInfo = {
                ip: req.ip,
                ua: req.get("User-Agent"),
                fingerprint: req.body.fingerprint,
            };
            const rememberMe = !!req.body.rememberMe;
            const { user, accessToken, refreshToken } = await AuthService.googleLogin(idToken, deviceInfo, rememberMe);
            res.cookie("refreshToken", refreshToken, AuthController.getCookieOptions(rememberMe));
            res.json({
                status: "success",
                data: { user, accessToken, refreshToken, rememberMe },
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async refresh(req, res, next) {
        try {
            const token = req.cookies.refreshToken;
            if (!token) {
                throw new AppError("No refresh token found. Please sign in again.", 401);
            }
            const deviceInfo = {
                ip: req.ip,
                ua: req.get("User-Agent"),
                fingerprint: req.body.fingerprint || req.headers["x-fingerprint"],
            };
            const { accessToken, refreshToken, rememberMe } = await AuthService.refresh(token, deviceInfo);
            res.cookie("refreshToken", refreshToken, AuthController.getCookieOptions(rememberMe));
            res.json({
                status: "success",
                data: { accessToken, refreshToken, rememberMe },
            });
        }
        catch (error) {
            res.clearCookie("refreshToken", { path: "/" });
            next(error);
        }
    }
    static async logout(req, res, next) {
        try {
            const token = req.cookies.refreshToken;
            if (token) {
                const deviceInfo = {
                    ip: req.ip,
                    ua: req.get("User-Agent"),
                };
                await AuthService.logout(token, deviceInfo);
            }
            res.clearCookie("refreshToken", { path: "/" });
            res.json({ status: "success", message: "Logged out successfully" });
        }
        catch (error) {
            res.clearCookie("refreshToken", { path: "/" });
            next(error);
        }
    }
    static async verifyEmail(req, res, next) {
        try {
            const { token } = req.body;
            const result = await AuthService.verifyEmail(token);
            res.json(result);
        }
        catch (error) {
            next(error);
        }
    }
    static async forgotPassword(req, res, next) {
        try {
            const { email } = req.body;
            const result = await AuthService.forgotPassword(email);
            res.json(result);
        }
        catch (error) {
            next(error);
        }
    }
    static async resetPassword(req, res, next) {
        try {
            const { token, password } = req.body;
            const result = await AuthService.resetPassword(token, { password });
            res.json(result);
        }
        catch (error) {
            next(error);
        }
    }
    static async sessionStatus(req, res) {
        res.json({ status: "success", data: { valid: true } });
    }
    static async completeMfaChallenge(req, res, next) {
        try {
            const deviceInfo = {
                ip: req.ip,
                ua: req.get("User-Agent"),
                fingerprint: req.body.fingerprint,
            };
            const { userId, token, recoveryCode, rememberMe } = req.body;
            const result = await AuthService.verifyMfa(userId, { token, recoveryCode, rememberMe }, deviceInfo);
            res.cookie("refreshToken", result.refreshToken, AuthController.getCookieOptions(!!req.body.rememberMe));
            res.json({ status: "success", data: { ...result, rememberMe: !!req.body.rememberMe } });
        }
        catch (error) {
            next(error);
        }
    }
    static async setupMfa(req, res, next) {
        try {
            const userId = req.user?.userId;
            if (!userId)
                throw new AppError("Unauthorized", 401);
            const result = await AuthService.setupMfa(userId);
            res.json({ status: "success", data: result });
        }
        catch (error) {
            next(error);
        }
    }
    static async verifyMfaSetup(req, res, next) {
        try {
            const userId = req.user?.userId;
            if (!userId)
                throw new AppError("Unauthorized", 401);
            const { secret, token } = req.body;
            const result = await AuthService.finalizeMfa(userId, secret, token);
            res.json({ status: "success", data: result });
        }
        catch (error) {
            next(error);
        }
    }
    static async disableMfa(req, res, next) {
        try {
            const userId = req.user?.userId;
            if (!userId)
                throw new AppError("Unauthorized", 401);
            const result = await AuthService.disableMfa(userId);
            res.json({ status: "success", data: result });
        }
        catch (error) {
            next(error);
        }
    }
    static async listPasskeys(req, res, next) {
        try {
            const userId = req.user?.userId;
            if (!userId)
                throw new AppError("Unauthorized", 401);
            const passkeys = await PasskeyService.listByUser(userId);
            res.json({ status: "success", data: passkeys });
        }
        catch (error) {
            next(error);
        }
    }
    static async deletePasskey(req, res, next) {
        try {
            const userId = req.user?.userId;
            if (!userId)
                throw new AppError("Unauthorized", 401);
            const { id } = req.params;
            await PasskeyService.delete(userId, id);
            res.json({ status: "success", message: "Passkey deleted" });
        }
        catch (error) {
            next(error);
        }
    }
    static async generatePasskeyRegistration(req, res, next) {
        try {
            const userId = req.user?.userId;
            if (!userId)
                throw new AppError("Unauthorized", 401);
            const options = await PasskeyService.generateRegistrationOptions(userId);
            res.cookie("webauthn_challenge", options.challenge, {
                ...AuthController.getCookieOptions(),
                maxAge: 5 * 60 * 1000,
            });
            res.json({ status: "success", data: options });
        }
        catch (error) {
            next(error);
        }
    }
    static async verifyPasskeyRegistration(req, res, next) {
        try {
            const userId = req.user?.userId;
            if (!userId)
                throw new AppError("Unauthorized", 401);
            const challenge = req.cookies.webauthn_challenge;
            if (!challenge)
                throw new AppError("Challenge expired or missing", 400);
            const result = await PasskeyService.verifyRegistrationResponse(userId, challenge, req.body);
            res.clearCookie("webauthn_challenge");
            res.json({ status: "success", data: result });
        }
        catch (error) {
            next(error);
        }
    }
    static async generatePasskeyLogin(req, res, next) {
        try {
            const { email } = req.body;
            const options = await PasskeyService.generateAuthenticationOptions(email);
            res.cookie("webauthn_challenge", options.challenge, {
                ...AuthController.getCookieOptions(),
                maxAge: 5 * 60 * 1000,
            });
            res.cookie("webauthn_email", email, {
                ...AuthController.getCookieOptions(),
                maxAge: 5 * 60 * 1000,
            });
            res.json({ status: "success", data: options });
        }
        catch (error) {
            next(error);
        }
    }
    static async verifyPasskeyLogin(req, res, next) {
        try {
            const challenge = req.cookies.webauthn_challenge;
            const email = req.cookies.webauthn_email;
            if (!challenge || !email)
                throw new AppError("Challenge expired or missing", 400);
            const deviceInfo = {
                ip: req.ip,
                ua: req.get("User-Agent"),
                fingerprint: req.body.fingerprint,
            };
            const { user } = await PasskeyService.verifyAuthenticationResponse(email, challenge, req.body);
            const rememberMe = !!req.body.rememberMe;
            const sessionId = uuidv4();
            const { accessToken, refreshToken } = await AuthService.finalizePasskeyLogin(user.id, deviceInfo, sessionId, rememberMe);
            res.clearCookie("webauthn_challenge");
            res.clearCookie("webauthn_email");
            res.cookie("refreshToken", refreshToken, AuthController.getCookieOptions(!!req.body.rememberMe));
            const { password, ...userWithoutPassword } = user;
            res.json({
                status: "success",
                data: {
                    user: userWithoutPassword,
                    accessToken,
                    refreshToken,
                    rememberMe,
                },
            });
        }
        catch (error) {
            next(error);
        }
    }
}
