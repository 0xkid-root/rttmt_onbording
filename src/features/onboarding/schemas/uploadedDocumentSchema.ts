import { z } from "zod";

export const uploadedDocumentSchema = z.object({
  id: z.string(),
  name: z.string(),
  size: z.number(),
  type: z.string(),
  uploadedAt: z.string(),
  status: z.enum(["NOT_STARTED", "PENDING", "VERIFIED", "FAILED"]),
  documentType: z.string(),
  fileUrl: z.string().optional(),
  error: z.string().optional(),
});
