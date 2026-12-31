import { z } from "zod";

/**
 * Mirrors backend/src/users/users.schemas.ts and auth/auth.schemas.ts so users
 * see problems before submitting. The API validates again; it is the authority.
 */

const email = z.email("Enter a valid email address").max(254).trim().toLowerCase();

const newPassword = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Use 128 characters or fewer")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/\d/, "Include at least one number");

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^\+?[1-9]\d{7,14}$/, "Enter 8–15 digits, optionally starting with +"));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    email,
    phone: z.union([z.literal(""), phone]).optional(),
    password: newPassword,
    confirmPassword: z.string(),
    consent: z.literal(true, "Please accept the Terms and Privacy Policy to continue"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });
export type RegisterInput = z.input<typeof registerSchema>;
export type RegisterOutput = z.output<typeof registerSchema>;

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(16, "Paste the full reset code").max(256),
    newPassword,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(128),
    newPassword,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const phoneFormSchema = z.object({ phone: z.union([z.literal(""), phone]) });
export type PhoneFormInput = z.input<typeof phoneFormSchema>;
export type PhoneFormOutput = z.output<typeof phoneFormSchema>;

/**
 * Where to go after signing in. Only same-site paths are allowed, so a crafted
 * ?next=https://evil.example link can't bounce users off the site.
 */
export function safeNextPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
