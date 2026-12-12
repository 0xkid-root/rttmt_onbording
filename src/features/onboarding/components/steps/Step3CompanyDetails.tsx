"use client";

import React, { useEffect, useRef } from "react";
import { useOnboarding } from "../../hooks/OnboardingContext";
import { Step3CompanyDetailsData } from "../../types";
import { EntityClassificationSection } from "./step3/EntityClassificationSection";
import { StatutoryTaxIdentifiersSection } from "./step3/StatutoryTaxIdentifiersSection";
import { useSavedCompanyDetails } from "../../company-details/hooks/useCompanyDetails";

export function Step3CompanyDetails() {
  const { formData, updateStepData, stepErrors } = useOnboarding();
  const data = formData.step3;
  const savedCompanyDetails = useSavedCompanyDetails();
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (!savedCompanyDetails.data || hydratedRef.current) return;
    hydratedRef.current = true;
    const details = savedCompanyDetails.data;
    const updates: Partial<typeof data> = {};
    if (details.entityType) updates.entityType = details.entityType;
    if (details.legalEntityName) updates.legalEntityName = details.legalEntityName;
    if (details.incorporationDate) updates.incorporationDate = details.incorporationDate;
    if (details.cinNumber) updates.registrationNumber = details.cinNumber;
    if (details.gstin) updates.gstin = details.gstin;
    if (details.registryVerificationStatus) {
      updates.isRegistryVerified = details.registryVerificationStatus === "VERIFIED";
      updates.registryVerificationStatus = details.registryVerificationStatus;
    }
    if (details.companyStatus) updates.companyStatus = details.companyStatus;
    if (details.companyRegistrationNumber) updates.companyRegistrationNumber = details.companyRegistrationNumber;
    if (details.companyCategory) updates.companyCategory = details.companyCategory;
    if (details.classOfCompany) updates.classOfCompany = details.classOfCompany;
    if (details.companySubCategory) updates.companySubCategory = details.companySubCategory;
    if (details.companyEmail) updates.companyEmail = details.companyEmail;
    if (details.authorisedCapital) updates.authorisedCapital = details.authorisedCapital;
    if (details.paidUpCapital) updates.paidUpCapital = details.paidUpCapital;
    if (details.industry) updates.industry = details.industry;
    if (details.providerEntityType) updates.providerEntityType = details.providerEntityType;
    if ((details.directors || []).length > 0) {
      updates.retrievedDirectors = (details.directors || []).map((director) => ({
        din: director.dinNumber || "",
        dinNumber: director.dinNumber || "",
        name: director.fullName || "",
        fullName: director.fullName || "",
        designation: director.designation || "",
        appointedDate: director.appointmentDate || undefined,
        directorStatus: director.directorStatus,
        source: director.source,
        retrievedAt: director.retrievedAt,
        disqualified1642: director.disqualified1642,
        dinDeactivated: director.dinDeactivated,
      }));
    }
    updates.gstinVerificationStatus = "NOT_STARTED";
    updates.verifiedGstin = undefined;
    updateStepData("step3", updates);
  }, [savedCompanyDetails.data, updateStepData]);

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
    </div>
  );
}
