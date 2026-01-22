import argon2 from "argon2";
import crypto from "crypto";
import { V4 } from "paseto";
import { config } from "../config/index.js";
import { UnauthorizedError } from "../errors/errors.js";

const { sign, verify } = V4;

const privateKey = config.paseto.privateKey;
const publicKey = config.paseto.publicKey;

if (!privateKey || !publicKey) {
  throw new Error("PASETO keys are missing");
}

export const hashPassword = async (password) => {
  // Senior Standard: Normalize Unicode and apply secret pepper
  const normalized = password.normalize("NFKC");
  const peppered = normalized + config.auth.pepper;
  return argon2.hash(peppered);
};

export const comparePassword = async (password, hash) => {
  if (!password || !hash) return false;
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

export const encrypt = async (userId, expiresIn) => {
  // Bridge for user's snippet compatibility
  const lifetime = parseExpiration(expiresIn);
  const expDate = new Date(Date.now() + lifetime * 1000);

  const payload = {
    userId,
    exp: expDate.toISOString(),
    iat: new Date().toISOString(),
    nonce: crypto.randomBytes(16).toString('hex')
  };

  const token = await sign(payload, privateKey);
  return { token, exp: expDate };
};

export const decrypt = async (token) => {
  try {
    if (!token) return { success: false, error: "Token missing" };
    const payload = await verify(token, publicKey);

    // Manual expiration check
    const exp = new Date(payload.exp).getTime();
    if (exp <= Date.now()) return { success: false, error: "Token expired" };

    return { success: true, data: { ...payload } };
  } catch (err) {
    return { success: false, error: err.message || "Invalid token" };
  }
};

export const unsafeDecrypt = async (token) => {
  try {
    if (!token) return { success: false, error: "Token missing" };
    const payload = await verify(token, publicKey, { ignoreExp: true });
    return { success: true, data: { ...payload } };
  } catch (err) {
    return {
      success: true,
      data: {
        exp: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      },
    };
  }
};

export const verifyAccessToken = async (token) => {
  const res = await decrypt(token);
  if (!res.success) throw new UnauthorizedError(res.error);
  return res.data;
};

export const verifyRefreshToken = async (token) => {
  const res = await decrypt(token);
  if (!res.success) throw new UnauthorizedError(res.error);
  return res.data;
};

export const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

export const compareHashedToken = async (token, storedHash) => {
  const incomingHash = hashToken(token);
  return incomingHash === storedHash;
};

export const generateResetToken = () => {
  return crypto.randomBytes(32).toString('hex');
};
