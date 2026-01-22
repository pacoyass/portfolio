import dotenv from "dotenv";
import { z } from "zod";
dotenv.config();
const envSchema = z.object({
    PORT: z.string().default("5000"),
    DATABASE_URL: z.string(),
    JWT_ACCESS_SECRET: z.string(),
    JWT_REFRESH_SECRET: z.string(),
    JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
    JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
    PASETO_PRIVATE_KEY: z.string().describe("PASETO v4 Private Key (PEM format)"),
    PASETO_PUBLIC_KEY: z.string().describe("PASETO v4 Public Key (PEM format)"),
    NODE_ENV: z
        .enum(["development", "production", "test"])
        .default("development"),
    CORS_ORIGIN: z
        .string()
        .default("http://localhost:3000,http://localhost:3001"),
    AUTH_PEPPER: z
        .string()
        .min(32, "AUTH_PEPPER must be at least 32 characters long"),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    SMTP_HOST: z.string().describe("SMTP Server Host").default("smtp.gmail.com"),
    SMTP_PORT: z.string().describe("SMTP Server Port").default("587"),
    SMTP_USER: z.string().describe("SMTP User Email"),
    SMTP_PASS: z.string().describe("SMTP App Password"),
    SMTP_FROM: z.string().default('"Auth System" <no-reply@example.com>'),
    APP_URL: z.string().default("http://localhost:3000"),
});
const env = envSchema.parse(process.env);
export const config = {
    port: parseInt(env.PORT, 10),
    db: {
        url: process.env.DATABASE_URL ||
            "postgresql://postgres:postgres@localhost:5432/express-app",
    },
    jwt: {
        accessSecret: env.JWT_ACCESS_SECRET,
        refreshSecret: env.JWT_REFRESH_SECRET,
        accessExpires: env.JWT_ACCESS_EXPIRES_IN,
        refreshExpires: env.JWT_REFRESH_EXPIRES_IN,
    },
    paseto: {
        privateKey: env.PASETO_PRIVATE_KEY,
        publicKey: env.PASETO_PUBLIC_KEY,
    },
    auth: {
        pepper: env.AUTH_PEPPER,
        google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
        },
    },
    email: {
        host: env.SMTP_HOST,
        port: parseInt(env.SMTP_PORT, 10),
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
        from: env.SMTP_FROM,
    },
    env: env.NODE_ENV,
    corsOrigins: env.CORS_ORIGIN.split(",").map((o) => o.trim()),
    appUrl: env.APP_URL,
};
