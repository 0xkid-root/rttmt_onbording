"use client";

import React, { useMemo } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOnboarding } from "../../hooks/OnboardingContext";
import { useOnboardingReview } from "../../review/hooks/useOnboardingReview";
import { useSettlementAccountReview } from "../../settlement-account/hooks/useSettlementAccount";
import { settlementBankSummaryFromReview } from "../../settlement-account/services/settlementBankSummary";
import { IncompleteStepsBanner } from "./step9/IncompleteStepsBanner";
import { ReviewSummaryCards } from "./step9/ReviewSummaryCards";
import { ReviewAffirmationsSection } from "./step9/ReviewAffirmationsSection";
import { SubmissionConfirmation } from "./step9/SubmissionConfirmation";

const REVIEW_STEPS = [
  { num: 1, label: "Account Credentials" },
  { num: 2, label: "Business Profile" },
  { num: 3, label: "Company Identifiers" },
  { num: 4, label: "Operating Address" },
  { num: 5, label: "Signatory KYC" },
  { num: 6, label: "Corporate KYB" },
  { num: 7, label: "Settlement Account" },
  { num: 8, label: "Policies & Compliance" },
] as const;

export function Step9ReviewSubmit() {
  const {
    formData,
    goToStep,
    validateStep,
    updateStepData,
    stepErrors,
    submit,
    isSubmitting,
    isApplicationSubmitted,
    submission,
  } = useOnboarding();

  const data = formData.step9;
  const review = useOnboardingReview();
  const reviewData = review.data;
  const bankReview = useSettlementAccountReview();
  const entityName =
    formData.step3.legalEntityName || formData.step2.brandName || "the Entity";

  const isSubmitted =
    isApplicationSubmitted || reviewData?.lifecycleStatus === "SUBMITTED";

  // Missing items come from the backend completion scan. Until the review is
  // available (or if it fails), fall back to the local schema so the merchant
  // still gets actionable navigation.
  const stepStatuses = useMemo(() => {
    const missingByStep = new Map<number, string>();
    reviewData?.completion.missingItems.forEach((item) => {
      if (item.step < 9) missingByStep.set(item.step, item.message);
    });

    return REVIEW_STEPS.map(({ num, label }) => {
      const valid = reviewData
        ? !missingByStep.has(num)
        : validateStep(num).isValid;
      return {
        num,
        label,
        valid,
        message: missingByStep.get(num),
      };
    });
  }, [reviewData, validateStep]);

  const canSubmit =
    reviewData?.completion.canSubmit === true && !isSubmitted;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Review Application & Submit
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Carefully review all merchant information, documents, and declarations before
          final submission.
        </p>
      </div>

      {isSubmitted && (
        <SubmissionConfirmation
          submission={submission}
          onboardingReference={reviewData?.onboardingReference ?? null}
          submittedAt={
            submission?.submittedAt ??
            reviewData?.finalDeclarations.declarationAcceptedAt ??
            null
          }
          declarationAcceptedAt={
            reviewData?.finalDeclarations.declarationAcceptedAt ?? null
          }
          authorizedSignatoryConfirmedAt={
            reviewData?.finalDeclarations.authorizedSignatoryConfirmedAt ?? null
          }
          declarationPolicyVersion={
            reviewData?.finalDeclarations.declarationPolicyVersion ?? null
          }
          alreadySubmitted={
            submission?.alreadySubmitted === true ||
            (isSubmitted && submission === null)
          }
        />
      )}

      {!isSubmitted && review.isLoading && (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
          <RefreshCw className="size-3.5 animate-spin" />
          Loading the server-side application review…
        </div>
      )}

      {!isSubmitted && review.isError && (
        <div className="flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2 text-destructive">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              We could not load the latest review from the server. Submission
              stays disabled until it is available.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => void review.refetch()}
            disabled={review.isFetching}
          >
            <RefreshCw
              className={`mr-1 size-3 ${review.isFetching ? "animate-spin" : ""}`}
            />
            Retry
          </Button>
        </div>
      )}

      {!isSubmitted && reviewData && (
        <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/30 p-3 text-xs sm:flex-row sm:items-center sm:justify-between">
          <span className="font-medium text-foreground">
            {reviewData.completion.completedSteps} of{" "}
            {reviewData.completion.totalSteps} steps completed on the server
          </span>
          <span className="text-muted-foreground">
            Lifecycle: {reviewData.lifecycleStatus}
          </span>
        </div>
      )}

      {!isSubmitted && (
        <IncompleteStepsBanner stepStatuses={stepStatuses} goToStep={goToStep} />
      )}

      <div className="grid gap-6">
        <ReviewSummaryCards
          formData={formData}
          goToStep={goToStep}
          settlementBank={settlementBankSummaryFromReview(bankReview.data)}
          settlementBankReviewLoading={bankReview.isLoading}
          settlementBankReviewError={bankReview.isError}
          readOnly={isSubmitted}
        />

        {!isSubmitted && (
          <ReviewAffirmationsSection
            data={data}
            entityName={entityName}
            updateStepData={updateStepData}
            stepErrors={stepErrors}
            isSubmitting={isSubmitting}
            canSubmit={canSubmit}
            reviewReady={Boolean(reviewData)}
            onSubmit={submit}
          />
        )}
      </div>
    </div>
  );
}
