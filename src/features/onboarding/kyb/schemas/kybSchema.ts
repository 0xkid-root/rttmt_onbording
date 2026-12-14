import { z } from "zod";
import { areRequiredKybDocsUploaded } from "../../config/kybDocuments";
import { uploadedDocumentSchema } from "../../schemas/uploadedDocumentSchema";

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

export const beneficialOwnerSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  name: z.string().trim().min(2, "Beneficial owner full name is required"),
  pan: z.string().trim().toUpperCase(),
  panMasked: z.string().optional(),
  percentageHolding: z
    .number()
    .min(1, "Holding percentage must be at least 1%")
    .max(100, "Holding percentage cannot exceed 100%"),
  isPep: z.boolean(),
}).superRefine((owner, ctx) => {
  if (owner.pan && !PAN_REGEX.test(owner.pan)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["pan"], message: "Enter valid 10-character PAN (e.g., BKNPR4821E)" });
  } else if (!owner.pan && !owner.panMasked) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["pan"], message: "Personal PAN is required for a new beneficial owner" });
  }
});

export const step6KYBSchema = z
  .object({
    entityType: z.enum([
      "SOLE_PROPRIETORSHIP",
      "PRIVATE_LIMITED",
      "PUBLIC_LIMITED",
      "LLP",
      "PARTNERSHIP",
      "TRUST_NGO",
    ]),
    hasGstRegistration: z.boolean().optional(),
    businessRegistrationDoc: uploadedDocumentSchema.optional(),
    constitutionalDoc: uploadedDocumentSchema.optional(),
    boardResolutionDoc: uploadedDocumentSchema.optional(),
    companyPanDoc: uploadedDocumentSchema.optional(),
    gstCertificateDoc: uploadedDocumentSchema.optional(),
    companySpecificDocumentFlagsApplicable: z.boolean().optional(),
    documentRequirements: z.array(z.object({
      documentType: z.string(),
      label: z.string(),
      required: z.boolean(),
      uploaded: z.boolean(),
    })).optional(),
    isGstExempt: z.boolean().optional(),
    beneficialOwners: z.array(beneficialOwnerSchema),
    hasNoUboDeclaration: z.boolean(),
    // Verification is backend-owned. A complete frontend form is not evidence
    // that the uploaded documents or UBO declarations have been verified.
    isKybVerified: z.boolean(),
    kybVerificationStatus: z
      .enum(["NOT_STARTED", "PENDING", "VERIFIED", "FAILED"])
      .optional(),
    kybVerificationNotes: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.companySpecificDocumentFlagsApplicable === false) {
      for (const requirement of data.documentRequirements || []) {
        if (requirement.required && !requirement.uploaded) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["documentRequirements", requirement.documentType],
            message: `${requirement.label} is required`,
          });
        }
      }
    } else {
      const docCheck = areRequiredKybDocsUploaded(
        data,
        Boolean(data.hasGstRegistration),
        Boolean(data.isGstExempt)
      );

      for (let i = 0; i < docCheck.missingFields.length; i++) {
        const missingField = docCheck.missingFields[i];
        const missingLabel = docCheck.missingLabels[i] || "Statutory document";
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [missingField],
          message: `${missingLabel} is required`,
        });
      }
    }

    if (data.entityType !== "SOLE_PROPRIETORSHIP") {
      if (!data.hasNoUboDeclaration && data.beneficialOwners.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["hasNoUboDeclaration"],
          message: "Add at least one beneficial owner or check the widely held declaration",
        });
      }

      if (data.hasNoUboDeclaration && data.beneficialOwners.length > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["hasNoUboDeclaration"],
          message: "Beneficial owners list must be empty when widely held declaration is selected",
        });
      }

      if (!data.hasNoUboDeclaration && data.beneficialOwners.length > 0) {
        const totalHolding = data.beneficialOwners.reduce(
          (sum, owner) => sum + (owner.percentageHolding || 0),
          0
        );
        if (totalHolding > 100) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["beneficialOwners"],
            message: `Total beneficial ownership cannot exceed 100% (currently ${totalHolding}%)`,
          });
        }
      }
    }
  });
