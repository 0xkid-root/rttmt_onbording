"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Clock, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VerificationBadge } from "../../common/VerificationBadge";
import type { SettlementBankResponse } from "../../../settlement-account/types";
import { safeSettlementErrorMessage } from "../../../settlement-account/services/settlementAccountService";

interface BankVerificationCardProps {
  account: SettlementBankResponse | null | undefined;
  verificationStatusOverride: string | null;
  isLoading: boolean;
  isSaving: boolean;
  canSubmit: boolean;
  reviewComplete: boolean;
  errorMessage: string | null;
  loadErrorMessage: string | null;
  hasLoadError: boolean;
  accountNumber: string;
  onSubmit: () => void;
  onRetryLoad: () => void;
}

function readableStatus(status: string | null | undefined): string {
  if (!status) return "Not verified";
  return status.toLowerCase().replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());
}

export function BankVerificationCard({
  account,
  verificationStatusOverride,
  isLoading,
  isSaving,
  canSubmit,
  reviewComplete,
  errorMessage,
  loadErrorMessage,
  hasLoadError,
  accountNumber,
  onSubmit,
  onRetryLoad,
}: BankVerificationCardProps) {
  const verificationStatus = verificationStatusOverride ?? account?.verificationStatus;
  const isVerified = verificationStatus === "VERIFIED";
  const badgeStatus = isVerified
    ? "VERIFIED"
    : verificationStatus === "PENDING"
      ? "PENDING"
      : verificationStatus === "FAILED" || verificationStatus === "NAME_MISMATCH"
        ? "FAILED"
        : "NOT_STARTED";

  return (
    <section className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-4" aria-labelledby="penny-drop-title">
      <div className="flex flex-col gap-3 border-b border-border/60 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 id="penny-drop-title" className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <ShieldCheck className="size-4 text-primary" />
            Penny Drop verification
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Saving or updating these details sends one verification request. A retry only happens when you select the button again.
          </p>
        </div>

        <Button
          type="button"
          variant={isVerified ? "outline" : "default"}
          size="sm"
          onClick={onSubmit}
          disabled={isLoading || isSaving || !canSubmit}
          className="h-9 shrink-0"
          aria-busy={isSaving}
        >
          {isSaving ? (
            <><RefreshCw className="mr-2 size-3.5 animate-spin" />Verifying with bank...</>
          ) : isVerified ? (
            <><RefreshCw className="mr-2 size-3.5" />Update and re-verify</>
          ) : account ? (
            <><RefreshCw className="mr-2 size-3.5" />Retry Penny Drop</>
          ) : (
            <><ShieldCheck className="mr-2 size-3.5" />Save and verify account</>
          )}
        </Button>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <RefreshCw className="size-4 animate-spin" /> Loading saved settlement account...
        </div>
      )}

      {account && (
        <div className="space-y-3 rounded-md border border-border/70 bg-muted/20 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">{isSaving ? "Previously saved account details" : "Saved settlement account"}</p>
            <VerificationBadge
              status={badgeStatus}
              label={isSaving ? "New submission pending" : readableStatus(verificationStatus)}
              size="sm"
            />
          </div>
          <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <p><span className="block text-muted-foreground">Account holder</span>{account.accountHolderName}</p>
            <p><span className="block text-muted-foreground">Account number</span><span className="font-mono">{account.accountNumberMasked}</span></p>
            <p><span className="block text-muted-foreground">IFSC</span><span className="font-mono">{account.ifsc}</span></p>
            <p><span className="block text-muted-foreground">Bank</span>{account.bankName}</p>
            {account.branchName && <p><span className="block text-muted-foreground">Branch</span>{account.branchName}</p>}
            <p><span className="block text-muted-foreground">Account type</span>{account.accountType}</p>
            {account.verificationProvider && <p><span className="block text-muted-foreground">Provider</span>{account.verificationProvider}</p>}
            {account.verificationAttemptedAt && <p><span className="block text-muted-foreground">Last attempt</span>{new Date(account.verificationAttemptedAt).toLocaleString()}</p>}
          </div>
          {isVerified && reviewComplete && (
            <p className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="size-4" /> Step 7 is complete according to onboarding review.
            </p>
          )}
          {account.failureReason && verificationStatus !== "VERIFIED" && (
            <p className="flex items-start gap-2 text-xs text-destructive" role="status">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {safeSettlementErrorMessage(new Error(account.failureReason), accountNumber)}
            </p>
          )}
        </div>
      )}

      {!isLoading && !hasLoadError && !account && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="size-4" /> No settlement account is saved yet.
        </p>
      )}

      {errorMessage && (
        <div role="alert" className="flex items-start gap-2.5 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <div><span className="block font-semibold">Penny Drop verification failed</span><span>{errorMessage}</span></div>
        </div>
      )}

      {loadErrorMessage && (
        <div role="alert" className="flex items-start gap-2.5 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <div><span className="block font-semibold">Unable to load saved account</span><span>{loadErrorMessage}</span></div>
          <Button type="button" variant="outline" size="sm" onClick={onRetryLoad} className="ml-auto shrink-0">Retry</Button>
        </div>
      )}

      {isVerified && !reviewComplete && !isLoading && (
        <p className="text-xs text-amber-700 dark:text-amber-300" role="status">
          The provider returned VERIFIED, but onboarding review has not marked Step 7 complete yet. Refresh review or try again later.
        </p>
      )}

      {isLoading === false && !hasLoadError && !account && errorMessage === null && canSubmit === false && (
        <div className="flex justify-end">
          <Button type="button" variant="ghost" size="sm" onClick={onRetryLoad}>Reload saved account</Button>
        </div>
      )}
    </section>
  );
}
