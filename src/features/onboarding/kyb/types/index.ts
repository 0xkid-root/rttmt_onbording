import type {
  BusinessEntityType,
  UploadedDocument,
  VerificationStatus,
} from "../../types";

export interface BeneficialOwner {
  id?: string | number;
  name: string;
  pan: string;
  panMasked?: string;
  directorId?: number | null;
  percentageHolding: number;
  isPep: boolean;
}

export interface Step6DocumentRequirement {
  documentType: string;
  label: string;
  required: boolean;
  uploaded: boolean;
}

export interface Step6KYBData {
  entityType: BusinessEntityType;
  hasGstRegistration?: boolean;
  businessRegistrationDoc?: UploadedDocument;
  constitutionalDoc?: UploadedDocument;
  boardResolutionDoc?: UploadedDocument;
  companyPanDoc?: UploadedDocument;
  gstCertificateDoc?: UploadedDocument;
  companySpecificDocumentFlagsApplicable?: boolean;
  documentRequirements?: Step6DocumentRequirement[];
  isGstExempt?: boolean;
  beneficialOwners: BeneficialOwner[];
  hasNoUboDeclaration: boolean;
  isKybVerified: boolean;
  kybVerificationStatus?: VerificationStatus;
  kybVerificationNotes?: string;
}
