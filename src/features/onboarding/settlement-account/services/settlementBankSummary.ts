import type { SettlementReviewResponse } from "../types";

export interface SettlementBankSummary {
  accountHolderName: string;
  accountNumberMasked: string;
  ifsc: string;
  bankName: string;
  accountType: "CURRENT" | "SAVINGS";
  isVerified: boolean;
}

export function settlementBankSummaryFromReview(
  review: SettlementReviewResponse | undefined
): SettlementBankSummary | null {
  const bank = review?.sections.settlementBank;
  if (!bank) return null;

  return {
    accountHolderName: bank.accountHolderName,
    accountNumberMasked: bank.accountNumberMasked,
    ifsc: bank.ifsc,
    bankName: bank.bankName,
    accountType: bank.accountType,
    isVerified: bank.verificationStatus === "VERIFIED",
  };
}
