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

export interface SettlementReviewResponse {
  currentStep?: number;
  currentStage?: number;
  stepProgress: Array<{
    stepNumber: number;
    stepStatus: string;
    completedAt?: string | null;
  }>;
  sections: {
    settlementBank?: SettlementBankResponse | null;
  };
}
