import { z } from "zod";
export const companyDetailsSchema = z.object({
  entityType: z.enum([
    "SOLE_PROPRIETORSHIP",
    "PRIVATE_LIMITED",
    "PUBLIC_LIMITED",
    "LLP",
    "PARTNERSHIP",
    "TRUST_NGO",
  ]),
  cinNumber: z.string().trim().optional(),
  legalEntityName: z.string().trim().min(3).max(255),
  incorporationDate: z.string().trim().min(1),
  companyPan: z.string().trim().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/),
  gstin: z.string().trim().optional(),
});
