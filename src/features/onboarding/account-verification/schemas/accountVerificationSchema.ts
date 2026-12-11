import { z } from "zod";

export const otpSchema = z.object({
  otp: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit OTP"),
});

export const emailVerificationSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const mobileVerificationSchema = z.object({
  mobileNumber: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
});
