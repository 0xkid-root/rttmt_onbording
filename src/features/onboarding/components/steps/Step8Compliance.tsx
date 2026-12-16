"use client";

import React, { useEffect, useRef } from "react";
import { AlertCircle, CheckCircle2, Info, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/api/axiosInstance";
import { useOnboarding } from "../../hooks/OnboardingContext";
import { useCompliance } from "../../compliance/hooks/useCompliance";
import { toStep8FormData } from "../../compliance/services/complianceService";
import { useOnboardingReview } from "../../review/hooks/useOnboardingReview";
import { PolicyUrlsSection } from "./step8/PolicyUrlsSection";
import { StatutoryDeclarationsSection } from "./step8/StatutoryDeclarationsSection";

export function Step8Compliance() {
  const { formData, updateStepData, stepErrors } = useOnboarding();
  const data = formData.step8;

  const compliance = useCompliance();
  const review = useOnboardingReview();
  const hydratedRef = useRef(false);

  const websiteUrl = formData.step2.websiteUrl;
  const accountEmail = formData.step1.email;
  const accountPhone = formData.step1.phone;
  const saved = compliance.query.data;
  const isSubmitted = review.data?.lifecycleStatus === "SUBMITTED";
  const readOnly = isSubmitted || compliance.isSaving;

  useEffect(() => {
    if (hydratedRef.current || saved === undefined) return;
    hydratedRef.current = true;
    if (!saved) return;
    updateStepData("step8", toStep8FormData(saved));
  }, [saved, updateStepData]);

  const loadError = compliance.query.isError
    ? getApiErrorMessage(compliance.query.error)
    : null;
  const sensitiveValueRequired =
    data.taxResidency === "OTHER" && data.hasForeignTaxId === true;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Compliance, Public Policies & Declarations
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Provide customer-facing legal URLs and complete statutory AML, PEP, and tax
          regulatory disclosures.
        </p>

        {compliance.query.isLoading && (
          <p className="mt-2 text-xs text-muted-foreground" role="status">
            Loading saved compliance declarations…
          </p>
        )}
        {loadError && (
          <div
            className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium text-destructive"
            role="alert"
          >
            <span>{loadError}</span>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => void compliance.refetch()}
            >
              <RefreshCw className="mr-1 size-3" /> Retry
            </Button>
          </div>
        )}
        {saved?.step8Status === "COMPLETED" && !isSubmitted && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="size-3.5" /> Compliance declarations are complete on
            the server.
          </p>
        )}
        {isSubmitted && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <CheckCircle2 className="size-3.5" /> This application is submitted and
            read-only.
          </p>
        )}
        {sensitiveValueRequired && !readOnly && (
          <p className="mt-2 inline-flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-300">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            A foreign Tax ID is already stored. Re-enter it below to save changes to the
            foreign tax residency declaration; the full value is never displayed.
          </p>
        )}
        {compliance.saveError && (
          <p className="mt-2 inline-flex items-start gap-1.5 text-xs font-medium text-destructive" role="alert">
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
            {compliance.saveError}
          </p>
        )}
      </div>

      <fieldset disabled={readOnly} className="grid min-w-0 gap-6 disabled:opacity-80">
        {/* Section 1: Customer-Facing Policy URLs & Contact */}
        <PolicyUrlsSection
          data={data}
          updateStepData={updateStepData}
          stepErrors={stepErrors}
          websiteUrl={websiteUrl}
          accountEmail={accountEmail}
          accountPhone={accountPhone}
        />

        {/* Section 2: Statutory Compliance Declarations & Consents */}
        <StatutoryDeclarationsSection
          data={data}
          updateStepData={updateStepData}
          stepErrors={stepErrors}
        />
      </fieldset>
    </div>
  );
}
