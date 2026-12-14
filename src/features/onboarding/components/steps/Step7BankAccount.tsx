"use client";

import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useOnboarding } from "../../hooks/OnboardingContext";
import { VerificationBadge } from "../common/VerificationBadge";
import { BankAccountForm } from "./step7/BankAccountForm";
import { BankVerificationCard } from "./step7/BankVerificationCard";
import { useSettlementAccount } from "../../settlement-account/hooks/useSettlementAccount";
import { settlementAccountSchema } from "../../settlement-account/schemas/settlementAccountSchema";
import { isStep7CompletionAvailable, getStep7VerificationDisplayStatus, isSettlementSubmissionInFlight, safeSettlementErrorMessage, toStep7SafeFormData } from "../../settlement-account/services/settlementAccountService";
import type { SettlementBankRequest } from "../../settlement-account/types";

function getSchemaErrors(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    const key = path === "ifsc" ? "ifscCode" : path;
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export function Step7BankAccount() {
  const { formData, updateStepData, stepErrors } = useOnboarding();
  const settlement = useSettlementAccount();
  const data = formData.step7;
  const [accountNumber, setAccountNumber] = useState("");
  const [confirmAccountNumber, setConfirmAccountNumber] = useState("");
  const [attemptStatus, setAttemptStatus] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const saved = settlement.account.data;
    if (!saved) return;
    updateStepData("step7", toStep7SafeFormData(saved));
  }, [settlement.account.data, updateStepData]);

  useEffect(() => {
    setValidationErrors({});
  }, [data.accountHolderName, data.accountType, data.bankName, data.branchName, data.ifscCode]);

  const accountMatch = Boolean(accountNumber && confirmAccountNumber && accountNumber === confirmAccountNumber);
  const request = useMemo<SettlementBankRequest>(() => ({
    accountHolderName: data.accountHolderName,
    accountNumber,
    confirmAccountNumber,
    ifsc: data.ifscCode,
    bankName: data.bankName,
    branchName: (data.branchName || "").trim() || null,
    accountType: data.accountType,
  }), [accountNumber, confirmAccountNumber, data.accountHolderName, data.accountType, data.bankName, data.branchName, data.ifscCode]);
  const accountLoading = settlement.account.isPending || settlement.account.isFetching;
  const canSubmit = !accountLoading && !settlement.account.isError;
  const reviewComplete = !settlement.isSaving && !settlement.review.isError
    && isStep7CompletionAvailable(settlement.review.data, isSettlementSubmissionInFlight());
  const accountStatus = settlement.account.data?.verificationStatus;
  const effectiveStatus = getStep7VerificationDisplayStatus(
    settlement.isSaving,
    attemptStatus,
    accountStatus
  );
  const verificationBadgeStatus = effectiveStatus === "VERIFIED"
    ? "VERIFIED"
    : effectiveStatus === "PENDING"
      ? "PENDING"
      : effectiveStatus === "FAILED" || effectiveStatus === "NAME_MISMATCH"
        ? "FAILED"
        : "NOT_STARTED";

  const handleSubmit = async () => {
    const parsed = settlementAccountSchema.safeParse(request);
    if (!parsed.success) {
      setValidationErrors(getSchemaErrors(parsed.error));
      return;
    }
    if (settlement.account.isLoading || settlement.account.isError) return;
    setValidationErrors({});
    updateStepData("step7", { isBankVerified: false });
    setAttemptStatus("PENDING");
    try {
      const response = await settlement.saveAccount(parsed.data);
      if (!response) return;
      setAttemptStatus(response.verificationStatus);
      updateStepData("step7", toStep7SafeFormData(response));
      setAccountNumber("");
      setConfirmAccountNumber("");
      if (response.verificationStatus === "VERIFIED") {
        toast.success("Penny Drop verification completed");
      } else {
        toast.error("The account was saved but is not verified", {
          description: "Review the returned status and explicitly retry when ready.",
        });
      }
    } catch (error) {
      setAttemptStatus("FAILED");
      updateStepData("step7", { accountNumber: "", confirmAccountNumber: "", isBankVerified: false });
      // Preserve local values so the merchant can correct them and explicitly retry.
      setValidationErrors((previous) => ({
        ...previous,
        server: safeSettlementErrorMessage(error, accountNumber),
      }));
    }
  };

  const mergedErrors = { ...stepErrors, ...validationErrors };
  const dataForForm = { ...data, accountNumber, confirmAccountNumber };
  const accountLoadError = settlement.account.isError
    ? safeSettlementErrorMessage(settlement.account.error)
    : null;
  const saveError = settlement.saveError || validationErrors.server || null;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Settlement Bank Account Details</h2>
          <VerificationBadge
            status={verificationBadgeStatus}
            label={effectiveStatus === "VERIFIED" ? "Penny Drop Verified" : effectiveStatus ? effectiveStatus.replaceAll("_", " ") : "Verification Required"}
            size="sm"
          />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter the bank account for merchant settlements. Account number and confirmation remain only in this form until you submit.
        </p>
      </div>

      <div className="grid gap-6">
        <BankAccountForm
          data={dataForForm}
          verificationStatus={effectiveStatus}
          updateStepData={updateStepData}
          accountNumber={accountNumber}
          confirmAccountNumber={confirmAccountNumber}
          onAccountNumberChange={(value) => {
            setAccountNumber(value);
            setValidationErrors({});
          }}
          onConfirmAccountNumberChange={(value) => {
            setConfirmAccountNumber(value);
            setValidationErrors({});
          }}
          stepErrors={mergedErrors}
          legalEntityName={formData.step3.legalEntityName || formData.step2.brandName}
          isAccountMatch={accountMatch}
          disabled={settlement.isSaving || accountLoading}
        />

        {settlement.review.isError && (
          <p role="status" className="text-xs text-amber-700 dark:text-amber-300">
            Onboarding review could not be refreshed. Step completion will be checked again before you continue.
          </p>
        )}

        <BankVerificationCard
          account={settlement.account.data}
          verificationStatusOverride={settlement.isSaving ? "PENDING" : attemptStatus}
          isLoading={accountLoading}
          isSaving={settlement.isSaving}
          canSubmit={canSubmit}
          reviewComplete={reviewComplete}
          errorMessage={saveError}
          loadErrorMessage={accountLoadError}
          hasLoadError={settlement.account.isError}
          accountNumber={accountNumber}
          onSubmit={handleSubmit}
          onRetryLoad={() => { void settlement.refetch(); }}
        />
      </div>
    </div>
  );
}
