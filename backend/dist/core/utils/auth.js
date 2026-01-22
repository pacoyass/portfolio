import argon2 from "argon2";
import crypto from "crypto";
import { V4 } from "paseto";
import { config } from "../config/index.js";
import { UnauthorizedError } from "../errors/errors.js";
const { sign, verify } = V4;
const privateKey = config.paseto.privateKey;
const publicKey = config.paseto.publicKey;
export const hashPassword = async (password) => {
    // Senior Standard: Normalize Unicode and apply secret pepper
    const normalized = password.normalize("NFKC");
    const peppered = normalized + config.auth.pepper;
    return argon2.hash(peppered);
};
export const comparePassword = async (password, hash) => {
    const normalized = password.normalize("NFKC");
    const peppered = normalized + config.auth.pepper;
    return argon2.verify(hash, peppered);
};
export const parseExpiration = (time) => {
    const unit = time.slice(-1);
    const value = parseInt(time.slice(0, -1), 10);
    if (isNaN(value) || value <= 0)
        throw new Error(`Invalid expiration format: ${time}`);
    switch (unit) {
        case "s":
            return value;
        case "m":
            return value * 60;
        case "h":
            return value * 3600;
        case "d":
            return value * 86400;
        default:
            throw new Error(`Unsupported expiration unit: ${unit}`);
    }
};
export const generateAccessToken = async (payload) => {
    const lifetime = parseExpiration(config.jwt.accessExpires);
    const expDate = new Date(Date.now() + lifetime * 1000);
    const tokenPayload = {
        ...payload,
        exp: expDate.toISOString(),
        iat: new Date().toISOString(),
        nonce: crypto.randomBytes(16).toString("hex"),
    };
    return await sign(tokenPayload, privateKey);
};
export const generateRefreshToken = async (payload) => {
    const lifetime = parseExpiration(config.jwt.refreshExpires);
    const expDate = new Date(Date.now() + lifetime * 1000);
    const tokenPayload = {
        ...payload,
        exp: expDate.toISOString(),
        iat: new Date().toISOString(),
        nonce: crypto.randomBytes(16).toString("hex"),
    };
    return await sign(tokenPayload, privateKey);
};
export const verifyAccessToken = async (token) => {
    try {
        if (!token)
            throw new UnauthorizedError("Token missing");
        const payload = await verify(token, publicKey);
        // Manual expiration check as per user's pattern
        const exp = new Date(payload.exp).getTime();
        if (exp <= Date.now())
            throw new UnauthorizedError("Token expired");
        return payload;
    }
    catch (error) {
        throw new UnauthorizedError(error.message || "Invalid access token");
    }
};
export const verifyRefreshToken = async (token) => {
    try {
        if (!token)
            throw new UnauthorizedError("Token missing");
        const payload = await verify(token, publicKey);
        const exp = new Date(payload.exp).getTime();
        if (exp <= Date.now())
            throw new UnauthorizedError("Token expired");
        return payload;
    }
    catch (error) {
        throw new UnauthorizedError(error.message || "Invalid refresh token");
    }
};
export const unsafeDecrypt = async (token) => {
    try {
        if (!token)
            throw new UnauthorizedError("Token missing");
        const payload = await verify(token, publicKey, { ignoreExp: true });
        return { success: true, data: { ...payload } };
    }
    catch (err) {
        return {
            success: true,
            data: {
                exp: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
            },
        };
    }
};
export const hashToken = (token) => {
    return crypto.createHash("sha256").update(token).digest("hex");
};
