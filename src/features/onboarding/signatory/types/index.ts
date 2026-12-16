import type { Step5KYCData } from "../../types";

export type SignatoryVerificationState = "NOT_STARTED" | "PENDING" | "VERIFIED" | "NAME_MISMATCH" | "FAILED" | "UNAVAILABLE";

export interface SignatoryResponse {
  onboardingReference: string;
  directorId: number | null;
  dinNumber: string | null;
  fullName: string;
  designation: string;
  email: string;
  mobileNumber: string;
  panMasked: string | null;
  panVerificationStatus: SignatoryVerificationState;
  panVerifiedName: string | null;
  nameDiscrepancy: boolean;
  panVerifiedAt: string | null;
  aadhaarMasked: string | null;
  aadhaarVerificationStatus: SignatoryVerificationState;
  kycStatus: SignatoryVerificationState;
}

export interface SignatorySaveRequest {
  directorId?: number | null;
  fullName?: string;
  designation: string;
  email: string;
  mobileNumber: string;
  personalPan: string;
}

export interface DigiLockerStartResponse {
  onboardingReference: string;
  aadhaarVerificationStatus: SignatoryVerificationState;
  digilockerUrl: string | null;
  verificationStatusMessage: string | null;
  checkAgain: boolean;
}

export interface DigiLockerCheckResponse {
  onboardingReference: string;
  aadhaarVerificationStatus: SignatoryVerificationState;
  nameMatch: boolean | null;
  aadhaarMasked: string | null;
  aadhaarVerifiedAt: string | null;
  checkAgain: boolean;
  verificationStatusMessage: string | null;
}

export const SIGNATORY_DOCUMENT_TYPES = {
  aadhaarFront: "SIGNATORY_AADHAAR_FRONT",
  aadhaarBack: "SIGNATORY_AADHAAR_BACK",
  personalPan: "SIGNATORY_PAN",
  addressProof: "SIGNATORY_ADDRESS_PROOF",
} as const;

export type SignatoryDocumentType = (typeof SIGNATORY_DOCUMENT_TYPES)[keyof typeof SIGNATORY_DOCUMENT_TYPES];
