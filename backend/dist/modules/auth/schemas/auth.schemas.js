import { z } from "zod";
export const registerSchema = z.object({
    body: z.object({
        email: z.string().email("Invalid email address"),
        password: z.string().min(8, "Password must be at least 8 characters long"),
        name: z.string().optional(),
        role: z.enum(["USER", "ADMIN"]).optional(),
    }),
});
export const loginSchema = z.object({
    body: z.object({
        email: z.string().email("Invalid email address"),
        password: z.string().min(1, "Password is required"),
    }),
});
export const googleLoginSchema = z.object({
    body: z.object({
        idToken: z.string().min(1, "Google ID Token is required"),
    }),
});
