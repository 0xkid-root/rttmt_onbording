import assert from "node:assert/strict";
import { settlementBankSummaryFromReview } from "../settlement-account/services/settlementBankSummary";
import type { SettlementReviewResponse } from "../settlement-account/types";

const review: SettlementReviewResponse = {
  stepProgress: [{ stepNumber: 7, stepStatus: "COMPLETED" }],
  sections: {
    settlementBank: {
      bankName: "Example Bank",
      accountType: "CURRENT",
      accountNumberMasked: "****1098",
      ifsc: "HDFC0001234",
      branchName: "Example Branch",
      bankVerificationStatus: "VERIFIED",
      bankVerificationProvider: null,
      bankVerificationReference: null,
      verifiedAt: null,
    },
  },
};

const summary = settlementBankSummaryFromReview(review);
assert.deepEqual(summary, {
  accountHolderName: "",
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
  settlementBankSummaryFromReview({
    ...review,
    sections: {
      settlementBank: { ...review.sections.settlementBank!, bankVerificationStatus: "FAILED" },
    },
  })?.isVerified,
  false,
  "Local form state cannot override a failed backend review status"
);
assert.equal(
  settlementBankSummaryFromReview({
    ...review,
    sections: {
      settlementBank: {
        ...review.sections.settlementBank!,
        bankVerificationStatus: null,
        verificationStatus: "VERIFIED",
      },
    },
  })?.isVerified,
  true,
  "Older review payloads that used verificationStatus remain readable"
);

console.log("Step 9 settlement review summary tests passed.");
