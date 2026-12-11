import { z } from "zod";
import { validateAndNormalizeWebUrl } from "@/features/onboarding/utils/formatters";

export const businessProfileSchema = z.object({
  brandName: z
    .string()
    .trim()
    .min(1, "Brand or operating name is required")
    .max(255, "Brand name cannot exceed 255 characters"),
  businessCategory: z
    .string()
    .trim()
    .min(1, "Please select a business category"),
  subCategory: z
    .string()
    .trim()
    .min(1, "Please select an industry subcategory")
    .max(150, "Subcategory cannot exceed 150 characters"),
  websiteUrl: z
    .string()
    .trim()
    .min(1, "Business website URL is required")
    .max(500, "Website URL cannot exceed 500 characters")
    .refine((val) => validateAndNormalizeWebUrl(val).isValid, {
      message: "Enter a valid website URL (e.g., https://example.com)",
    }),
  mobileAppUrl: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || val.length <= 500, {
      message: "Mobile app URL cannot exceed 500 characters",
    })
    .refine((val) => !val || validateAndNormalizeWebUrl(val).isValid, {
      message: "Please enter a valid app store link (HTTP/HTTPS) or leave empty",
    }),
  businessDescription: z
    .string()
    .trim()
    .min(1, "Please describe your goods or services")
    .max(1000, "Description cannot exceed 1000 characters"),
  expectedMonthlyVolume: z
    .string()
    .trim()
    .min(1, "Please select your expected monthly volume tier"),
  averageTransactionValue: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === "string" ? Number(val) : val))
    .refine((val) => Number.isFinite(val) && val >= 0.01, {
      message: "Average transaction value must be at least ₹0.01",
    })
    .refine((val) => {
      const [integerPart, decimalPart = ""] = val.toString().split(".");
      return integerPart.length <= 17 && decimalPart.length <= 2;
    }, {
      message: "Average transaction value can have up to 17 integer digits and 2 decimal places",
    }),
});
