import { doubleCsrf } from "csrf-csrf";
import { config } from "../config/index.js";

const {
  invalidCsrfTokenError,
  generateCsrfToken,
  validateRequest,
  doubleCsrfProtection,
} = doubleCsrf({
  getSecret: (req) => config.jwt.accessSecret,
  cookieName: "ps-csrf-token",
  cookieOptions: {
    httpOnly: true,
    sameSite: config.env === "production" ? "none" : "lax",
    secure: config.env === "production",
    path: "/",
  },
  size: 64,
  ignoredMethods: ["GET", "HEAD", "OPTIONS"],
  getCsrfTokenFromRequest: (req) => req.headers["x-csrf-token"],
  getSessionIdentifier: (req) => {
    const refreshToken = req.cookies.refreshToken;
    return refreshToken || "anonymous";
  },
});

export const csrfProtection = doubleCsrfProtection;

export const setCsrfCookie = (req, res, next) => {
  const token = generateCsrfToken(req, res);
  res.setHeader("x-csrf-token", token);
  next();
};
