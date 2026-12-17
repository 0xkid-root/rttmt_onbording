"use client";

import React, { useEffect, useRef } from "react";
import { useOnboarding } from "../../hooks/OnboardingContext";
import { Step3CompanyDetailsData } from "../../types";
import type { CompanyDetails } from "../../company-details/types";
import { EntityClassificationSection } from "./step3/EntityClassificationSection";
import { StatutoryTaxIdentifiersSection } from "./step3/StatutoryTaxIdentifiersSection";
import { useSavedCompanyDetails } from "../../company-details/hooks/useCompanyDetails";
import {
  companyDetailsHydrationKey,
  toStep3CompanyDetailsFromBackend,
} from "../../company-details/utils/companyDetailsHydration";
import { useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function Step3CompanyDetails() {
  const { formData, updateStepData, stepErrors } = useOnboarding();
  const data = formData.step3;
  const savedCompanyDetails = useSavedCompanyDetails();
  const currentOnboardingReference = useAppSelector((state) => state.onboarding.onboardingReference);
  const hydratedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const details: CompanyDetails | undefined = savedCompanyDetails.data;
    if (!details || !currentOnboardingReference) return;
    // Never let a response for an older onboarding session overwrite the current one.
    if (details.onboardingReference && details.onboardingReference !== currentOnboardingReference) return;

    const hydrationKey = companyDetailsHydrationKey(
      currentOnboardingReference,
      savedCompanyDetails.dataUpdatedAt
    );
    if (hydratedKeyRef.current === hydrationKey) return;
    hydratedKeyRef.current = hydrationKey;

    const updates = toStep3CompanyDetailsFromBackend(details, data);
    updateStepData("step3", updates);
  }, [
    savedCompanyDetails.data,
    savedCompanyDetails.dataUpdatedAt,
    currentOnboardingReference,
    data,
    updateStepData,
  ]);

  const isCorporate = ["PRIVATE_LIMITED", "PUBLIC_LIMITED"].includes(data.entityType);
  const isLlp = data.entityType === "LLP";
  const isGstinRequired = isCorporate || isLlp;

  // Local date in YYYY-MM-DD format to prevent timezone offset bugs with future date limit
  const today = new Date();
  const maxDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const handleUpdate = (updates: Partial<Step3CompanyDetailsData>) => {
    updateStepData("step3", updates);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Legal Entity & Statutory Identifiers
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter the statutory registration records corresponding to your tax filings and corporate registrar.
        </p>
      </div>

      <div className="grid gap-6">
        {/* Section 1: Entity Classification & Registration */}
        <EntityClassificationSection
          data={data}
          onUpdate={handleUpdate}
          stepErrors={stepErrors}
          maxDate={maxDate}
        />

        {/* Section 2: Tax Identifiers (PAN & GSTIN) */}
        <StatutoryTaxIdentifiersSection
          data={data}
          onUpdate={handleUpdate}
          stepErrors={stepErrors}
          isGstinRequired={isGstinRequired}
        />
      </div>

      <Link
        href={`/onboarding/company-verification-details?onboardingReference=${encodeURIComponent(currentOnboardingReference || "")}`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary/80"
      >
        View Complete CIN &amp; GSTIN Verification Details
        <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}
