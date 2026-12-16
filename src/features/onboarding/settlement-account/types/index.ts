export type SettlementAccountType = "CURRENT" | "SAVINGS";

export type BankVerificationStatus =
  | "NOT_STARTED"
  | "PENDING"
  | "VERIFIED"
  | "NAME_MISMATCH"
  | "FAILED"
  | "SIMULATED"
  | "UNAVAILABLE"
  | string;

export interface SettlementBankRequest {
  accountHolderName: string;
  accountNumber: string;
  confirmAccountNumber: string;
  ifsc: string;
  bankName: string;
  branchName?: string | null;
  accountType: SettlementAccountType;
}

export interface SettlementBankResponse {
  accountHolderName: string;
  accountNumberMasked: string;
  ifsc: string;
  bankName: string;
  branchName: string | null;
  accountType: SettlementAccountType;
  verificationStatus: BankVerificationStatus | null;
  verificationProvider: string | null;
  verificationReference: string | null;
  verifiedAt: string | null;
  providerBeneficiaryName: string | null;
  nameMatch: boolean | null;
  accountExists: boolean | null;
  transactionId: string | null;
  providerTimestamp: string | null;
  verificationAttemptedAt: string | null;
  providerStatus: string | null;
  failureReason: string | null;
}

/**
 * Bank section returned by GET /review. The review payload names the status
 * `bankVerificationStatus` (the save response uses `verificationStatus`).
 */
export interface SettlementBankReview {
  bankName: string | null;
  accountType: SettlementAccountType | null;
  accountNumberMasked: string | null;
  ifsc: string | null;
  branchName: string | null;
  bankVerificationStatus: BankVerificationStatus | null;
  bankVerificationProvider: string | null;
  bankVerificationReference: string | null;
  verifiedAt: string | null;
  /** Defensive compatibility with older review payloads. */
  verificationStatus?: BankVerificationStatus | null;
}

export interface SettlementReviewResponse {
  currentStep?: number;
  currentStage?: number;
  stepProgress: Array<{
    stepNumber: number;
    stepStatus: string;
    completedAt?: string | null;
  }>;
  sections: {
    settlementBank?: SettlementBankReview | null;
  };
}
