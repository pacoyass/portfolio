import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be less than 50 characters"),
  bio: z
    .string()
    .max(500, "Bio cannot exceed 500 characters")
    .optional()
    .or(z.literal("")),
  location: z.string().max(100).optional().or(z.literal("")),
  website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

export const createWebhookSchema = z.object({
  url: z
    .string()
    .url("Must be a valid HTTPS URL")
    .startsWith("https://", "Webhook URLs must use HTTPS for security"),
  events: z.array(z.string()).min(1, "At least one event must be selected"),
});



