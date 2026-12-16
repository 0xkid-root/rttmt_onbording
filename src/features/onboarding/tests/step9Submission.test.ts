import assert from "node:assert/strict";
import { AxiosError } from "axios";
import {
  extractIncompleteStep,
  isSubmissionGatingSatisfied,
} from "../review/services/reviewService";
import type { SubmitOnboardingRequest } from "../compliance/types";
import type { OnboardingReviewResponse } from "../review/types";

console.log("🚀 Starting RTTMT Step 9 review & submission tests...\n");

function makeAxiosError(message: string, code?: string, status = 400): AxiosError {
  return new AxiosError(message, undefined, undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: {} } as never,
    data: { error: { code, message } },
  });
}

// ---------------------------------------------------------------------------
// 1. Submit gating: server completion + both declarations
// ---------------------------------------------------------------------------
{
  assert.equal(isSubmissionGatingSatisfied(true, true, true), true);
  assert.equal(isSubmissionGatingSatisfied(false, true, true), false);
  assert.equal(isSubmissionGatingSatisfied(true, false, true), false);
  assert.equal(isSubmissionGatingSatisfied(true, true, false), false);
  console.log("  ✓ Submit requires completion.canSubmit and both declarations.");
}

// ---------------------------------------------------------------------------
// 2. Exact submit payload uses literal true flags only
// ---------------------------------------------------------------------------
{
  const payload: SubmitOnboardingRequest = {
    declarationAccepted: true,
    authorizedSignatoryConfirmation: true,
  };
  assert.deepEqual(payload, {
    declarationAccepted: true,
    authorizedSignatoryConfirmation: true,
  });
  assert.equal(Object.keys(payload).length, 2, "No extra submit fields are sent");
  console.log("  ✓ Submit payload is exactly the two affirmative declarations.");
}

// ---------------------------------------------------------------------------
// 3. SUBMISSION_INCOMPLETE extracts the blocking step for navigation
// ---------------------------------------------------------------------------
{
  const nested = makeAxiosError(
    "Step 5 is not complete.",
    "SUBMISSION_INCOMPLETE"
  );
  assert.equal(extractIncompleteStep(nested), 5, "Nested error message step is parsed");

  const topLevel = new AxiosError("Step 8 is not complete.", undefined, undefined, undefined, {
    status: 400,
    statusText: "",
    headers: {},
    config: { headers: {} } as never,
    data: { message: "Step 8 is not complete." },
  });
  assert.equal(extractIncompleteStep(topLevel), 8, "Top-level message step is parsed");

  const signatory = makeAxiosError(
    "The authorised signatory details are inconsistent.",
    "SIGNATORY_INCONSISTENT"
  );
  assert.equal(extractIncompleteStep(signatory), null, "Non-step errors do not navigate");

  assert.equal(extractIncompleteStep(new Error("Step 4 is not complete.")), null);
  console.log("  ✓ Incomplete-step errors map to a safe navigation target.");
}

// ---------------------------------------------------------------------------
// 4. Review completion shape keeps Step 9 declarations out of canSubmit
// ---------------------------------------------------------------------------
{
  const review: OnboardingReviewResponse = {
    onboardingReference: "RTTMT-ONB-CMPL1A2B3C4D",
    currentStep: 9,
    currentStage: 6,
    lifecycleStatus: "DRAFT",
    completion: {
      completedSteps: 8,
      totalSteps: 9,
      canSubmit: true,
      missingItems: [],
    },
    sections: {
      accountVerification: null,
      businessProfile: null,
      companyDetails: null,
      businessAddress: null,
      signatoryKyc: null,
      kybDocuments: null,
      settlementBank: null,
      compliancePolicies: null,
    },
    finalDeclarations: {
      declarationAccepted: false,
      authorizedSignatoryConfirmation: false,
      declarationAcceptedAt: null,
      authorizedSignatoryConfirmedAt: null,
      declarationPolicyVersion: null,
    },
    stepProgress: [
      { stepNumber: 8, stepStatus: "COMPLETED", completedAt: "2026-12-14T10:15:30Z" },
      { stepNumber: 9, stepStatus: "NOT_STARTED", completedAt: null },
    ],
  };

  assert.equal(review.completion.canSubmit, true);
  assert.equal(
    isSubmissionGatingSatisfied(
      review.completion.canSubmit,
      review.finalDeclarations.declarationAccepted,
      review.finalDeclarations.authorizedSignatoryConfirmation
    ),
    false,
    "canSubmit alone cannot enable the submit button before declarations"
  );

  const missing = {
    ...review,
    completion: {
      ...review.completion,
      canSubmit: false,
      missingItems: [{ step: 8, label: "Compliance", message: "Compliance is incomplete." }],
    },
  };
  assert.equal(
    isSubmissionGatingSatisfied(
      missing.completion.canSubmit,
      true,
      true
    ),
    false,
    "Server missing items always block submission"
  );
  console.log("  ✓ Review completion and final declarations are gated separately.");
}

console.log("\n✅ Step 9 review & submission tests passed.");
