import { z } from "zod";
import { INDIAN_STATES } from "@/features/onboarding/mocks/options";

export const addressPayloadSchema = z.object({
  line1: z
    .string()
    .trim()
    .min(1, "Address Line 1 is required")
    .max(255, "Address Line 1 cannot exceed 255 characters"),
  line2: z
    .string()
    .trim()
    .max(255, "Address Line 2 cannot exceed 255 characters")
    .optional()
    .or(z.literal("")),
  landmark: z
    .string()
    .trim()
    .max(255, "Landmark cannot exceed 255 characters")
    .optional()
    .or(z.literal("")),
  city: z
    .string()
    .trim()
    .min(1, "City is required")
    .max(150, "City cannot exceed 150 characters"),
  state: z
    .string()
    .trim()
    .refine((state) => INDIAN_STATES.includes(state), "Please select a valid Indian state or union territory"),
  postalCode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit Indian PIN code"),
});

export const businessAddressSchema = z.object({
  registeredAddress: addressPayloadSchema,
  isOperatingAddressSame: z.boolean(),
  operatingAddress: addressPayloadSchema.nullable(),
}).superRefine((data, ctx) => {
  if (!data.isOperatingAddressSame && !data.operatingAddress) {
    ctx.addIssue({
      code: "custom",
      path: ["operatingAddress"],
      message: "Operating address is required",
    });
  }
});
