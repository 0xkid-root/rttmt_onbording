"use client";

import React, { useEffect, useRef } from "react";
import { useOnboarding } from "../../hooks/OnboardingContext";
import { Step2BusinessProfileData } from "../../types";
import { TradingIdentitySection } from "./step2/TradingIdentitySection";
import { OnlinePresenceSection } from "./step2/OnlinePresenceSection";
import { OperationsProfileSection } from "./step2/OperationsProfileSection";
import {
  useBusinessCategories,
  useBusinessSubcategories,
  useMonthlyTransactionVolumes,
  useSavedBusinessProfile,
} from "../../business-profile/hooks/useBusinessProfile";
import { getApiErrorMessage } from "@/api/axiosInstance";
import { useAppSelector } from "@/store/hooks";

export function Step2BusinessProfile() {
  const { formData, updateStepData, stepErrors } = useOnboarding();
  const data = formData.step2;
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const onboardingReference = useAppSelector((state) => state.onboarding.onboardingReference);
  const sessionRestored = useAppSelector((state) => state.onboarding.sessionRestored);
  const categoriesQuery = useBusinessCategories();
  const validCategoryCodes = categoriesQuery.data?.map((category) => category.code) ?? [];
  const validCategoryCode =
    typeof data.businessCategory === "string" &&
    validCategoryCodes.includes(data.businessCategory)
      ? data.businessCategory
      : "";
  const subcategoriesQuery = useBusinessSubcategories(validCategoryCode, validCategoryCodes);
  const volumesQuery = useMonthlyTransactionVolumes();
  const savedProfileQuery = useSavedBusinessProfile();
  const profileHydratedRef = useRef(false);
  const subcategoryHydratedRef = useRef(false);

  useEffect(() => {
    if (
      !savedProfileQuery.data ||
      profileHydratedRef.current ||
      !categoriesQuery.isSuccess
    ) return;
    profileHydratedRef.current = true;
    const savedCategory = savedProfileQuery.data.businessCategory;
    const categoryCode =
      categoriesQuery.data?.find(
        (category) => category.code === savedCategory || category.label === savedCategory
      )?.code ?? "";

    updateStepData("step2", {
      brandName: savedProfileQuery.data.brandName ?? "",
      businessCategory: categoryCode,
      subCategory: savedProfileQuery.data.subCategory ?? "",
      websiteUrl: savedProfileQuery.data.websiteUrl ?? "",
      mobileAppUrl: savedProfileQuery.data.mobileAppUrl || "",
      businessDescription: savedProfileQuery.data.businessDescription ?? "",
      expectedMonthlyVolume: savedProfileQuery.data.expectedMonthlyVolume ?? "",
      averageTransactionValue: savedProfileQuery.data.averageTransactionValue ?? "",
    });
  }, [
    savedProfileQuery.data,
    categoriesQuery.data,
    categoriesQuery.isSuccess,
    updateStepData,
  ]);

  useEffect(() => {
    if (
      !savedProfileQuery.data ||
      !data.businessCategory ||
      subcategoryHydratedRef.current ||
      subcategoriesQuery.isLoading ||
      subcategoriesQuery.data === undefined
    ) return;
    subcategoryHydratedRef.current = true;
    const savedSubcategory = savedProfileQuery.data.subCategory;
    if (!savedSubcategory) return;
    const subcategoryValue =
      subcategoriesQuery.data?.find(
        (subcategory) =>
          subcategory.value === savedSubcategory ||
          subcategory.label === savedSubcategory
      )?.value;
    if (subcategoryValue) {
      updateStepData("step2", { subCategory: subcategoryValue });
    }
  }, [
    savedProfileQuery.data,
    subcategoriesQuery.data,
    subcategoriesQuery.isLoading,
    data.businessCategory,
    updateStepData,
  ]);

  const handleUpdate = (updates: Partial<Step2BusinessProfileData>) => {
    updateStepData("step2", updates);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Business & Operating Profile
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Provide your commercial trading identity, industry classification, and transaction volume forecasts.
        </p>
        {savedProfileQuery.isLoading && (
          <p className="mt-1 text-xs text-muted-foreground">Loading saved business profile...</p>
        )}
        {savedProfileQuery.isError && (
          <p className="mt-1 text-xs font-medium text-destructive" role="alert">
            {getApiErrorMessage(savedProfileQuery.error)}
          </p>
        )}
        {savedProfileQuery.isSuccess && (
          <p className="mt-1 text-xs text-muted-foreground">
            {savedProfileQuery.data.completed
              ? "Saved business profile loaded."
              : "No completed business profile yet."}
          </p>
        )}
        {sessionRestored && (!accessToken || !onboardingReference) && (
          <p className="mt-1 text-xs font-medium text-destructive" role="alert">
            Step 1 authentication or onboarding reference is missing. Please retry Account Verification.
          </p>
        )}
      </div>

      <div className="grid gap-6">
        {/* Section 1: Brand Name & Categorization */}
        <TradingIdentitySection
          data={data}
          onUpdate={handleUpdate}
          stepErrors={stepErrors}
          categories={categoriesQuery.data || []}
          subcategories={subcategoriesQuery.data || []}
          categoriesLoading={categoriesQuery.isLoading}
          subcategoriesLoading={subcategoriesQuery.isLoading}
          categoriesError={categoriesQuery.error ? getApiErrorMessage(categoriesQuery.error) : undefined}
          subcategoriesError={subcategoriesQuery.error ? getApiErrorMessage(subcategoriesQuery.error) : undefined}
        />

        {/* Section 2: Online Presence & Business Description */}
        <OnlinePresenceSection
          data={data}
          onUpdate={handleUpdate}
          stepErrors={stepErrors}
        />

        {/* Section 3: Financial Metrics & Processing Projections */}
        <OperationsProfileSection
          data={data}
          onUpdate={handleUpdate}
          stepErrors={stepErrors}
          volumes={volumesQuery.data || []}
          volumesLoading={volumesQuery.isLoading}
          volumesError={volumesQuery.error ? getApiErrorMessage(volumesQuery.error) : undefined}
        />
      </div>
    </div>
  );
}
