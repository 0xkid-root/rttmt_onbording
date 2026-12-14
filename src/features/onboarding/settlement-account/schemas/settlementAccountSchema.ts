import { z } from "zod";

export const IFSC_FORMAT_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export const settlementAccountSchema = z
  .object({
    accountHolderName: z
      .string()
      .trim()
      .min(1, "Account holder name is required")
      .max(255, "Account holder name must not exceed 255 characters"),
    accountNumber: z
      .string()
      .trim()
      .regex(/^\d{9,18}$/, "Account number must contain 9 to 18 digits"),
    confirmAccountNumber: z
      .string()
      .trim()
      .min(1, "Confirm account number is required"),
    ifsc: z
      .string()
      .trim()
      .toUpperCase()
      .regex(IFSC_FORMAT_REGEX, "Enter a valid IFSC code (e.g., HDFC0000001)"),
    bankName: z
      .string()
      .trim()
      .min(1, "Bank name is required")
      .max(255, "Bank name must not exceed 255 characters"),
    branchName: z.string().trim().optional().nullable(),
    accountType: z.enum(["CURRENT", "SAVINGS"]),
  })
  .refine((data) => data.accountNumber === data.confirmAccountNumber, {
    message: "Account numbers do not match",
    path: ["confirmAccountNumber"],
  });

export type SettlementAccountFormValues = z.input<typeof settlementAccountSchema>;
