import { z } from "zod";

// OWASP-compliant password validation
const passwordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one digit")
  .regex(
    /[@$!%*?&#^()_\-+=\[\]{}|\\:";'<>,.\/~`]/,
    "Password must contain at least one special character (@$!%*?&#^()_-+=[]{}|\\:\";'<>,.\/~`)"
  );

export const registerSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address"),
    password: passwordSchema,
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
