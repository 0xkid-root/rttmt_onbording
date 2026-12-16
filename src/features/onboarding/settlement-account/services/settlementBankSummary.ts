import type { SettlementReviewResponse } from "../types";

export interface SettlementBankSummary {
  /** Present on legacy review payloads; the current review omits it. */
  accountHolderName?: string;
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
  const legacy = bank as typeof bank & { accountHolderName?: string | null };

  return {
    accountHolderName: legacy.accountHolderName ?? "",
    accountNumberMasked: bank.accountNumberMasked ?? "",
    ifsc: bank.ifsc ?? "",
    bankName: bank.bankName ?? "",
    accountType: bank.accountType ?? "CURRENT",
    isVerified:
      (bank.bankVerificationStatus ?? bank.verificationStatus) === "VERIFIED",
  };
}
