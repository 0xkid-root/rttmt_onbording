import assert from "node:assert/strict";
import { settlementBankSummaryFromReview } from "../settlement-account/services/settlementBankSummary";
import type { SettlementBankResponse, SettlementReviewResponse } from "../settlement-account/types";

const bank: SettlementBankResponse = {
  accountHolderName: "Example Merchant",
  accountNumberMasked: "****1098",
  ifsc: "HDFC0001234",
  bankName: "Example Bank",
  branchName: "Example Branch",
  accountType: "CURRENT",
  verificationStatus: "VERIFIED",
  verificationProvider: null,
  verificationReference: null,
  verifiedAt: null,
  providerBeneficiaryName: null,
  nameMatch: true,
  accountExists: true,
  transactionId: null,
  providerTimestamp: null,
  verificationAttemptedAt: null,
  providerStatus: null,
  failureReason: null,
};

const review: SettlementReviewResponse = {
  stepProgress: [{ stepNumber: 7, stepStatus: "COMPLETED" }],
  sections: { settlementBank: bank },
};

const summary = settlementBankSummaryFromReview(review);
assert.deepEqual(summary, {
  accountHolderName: "Example Merchant",
  accountNumberMasked: "****1098",
  ifsc: "HDFC0001234",
  bankName: "Example Bank",
  accountType: "CURRENT",
  isVerified: true,
});
assert.ok(summary);
assert.equal("accountNumber" in summary, false, "The review summary never constructs or exposes a raw account number");
assert.equal(settlementBankSummaryFromReview({ ...review, sections: { settlementBank: null } }), null);
assert.equal(settlementBankSummaryFromReview(undefined), null);
assert.equal(
  settlementBankSummaryFromReview({ ...review, sections: { settlementBank: { ...bank, verificationStatus: "FAILED" } } })?.isVerified,
  false,
  "Local form state cannot override a failed backend review status"
);

console.log("Step 9 settlement review summary tests passed.");
