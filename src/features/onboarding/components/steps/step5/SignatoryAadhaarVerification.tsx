"use client";

import React from "react";
import { AlertCircle, CheckCircle2, ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VerificationBadge } from "../../common/VerificationBadge";

interface Props {
  aadhaarMasked?: string;
  isIdVerified: boolean;
  aadhaarStatus: "NOT_STARTED" | "PENDING" | "VERIFIED" | "FAILED";
  isBusy: boolean;
  message: string | null;
  error: string | null;
  canStart: boolean;
  onStart: () => void;
  onCheck: () => void;
  stepErrors: Record<string, string>;
}

export function SignatoryAadhaarVerification({ aadhaarMasked, isIdVerified, aadhaarStatus, isBusy, message, error, canStart, onStart, onCheck, stepErrors }: Props) {
  const status = aadhaarStatus === "VERIFIED" ? "VERIFIED" : aadhaarStatus === "FAILED" ? "FAILED" : aadhaarStatus === "PENDING" ? "PENDING" : "NOT_STARTED";
  return (
    <div className="space-y-3 border-t border-border/60 pt-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-foreground">Aadhaar verification (DigiLocker)</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">The backend starts a DigiLocker verification and confirms the result. Aadhaar number is not stored by the onboarding form.</p>
        </div>
        <VerificationBadge status={status} label={isIdVerified ? "Aadhaar verified" : aadhaarStatus === "PENDING" ? "Pending" : aadhaarStatus === "FAILED" ? "Needs action" : "Not started"} size="sm" />
      </div>

      {aadhaarMasked && <p className="text-xs text-muted-foreground">Verified Aadhaar: <span className="font-mono">{aadhaarMasked}</span></p>}

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={onStart} disabled={!canStart || isBusy}>
          {isBusy ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ExternalLink className="mr-2 size-4" />}
          {aadhaarStatus === "PENDING" ? "Restart DigiLocker" : "Start DigiLocker verification"}
        </Button>
        <Button type="button" variant="outline" onClick={onCheck} disabled={!canStart || isBusy}>
          <ShieldCheck className="mr-2 size-4" />Check status
        </Button>
      </div>

      {!canStart && <p className="text-xs text-muted-foreground">Save signatory details first so DigiLocker verification can be linked to this application.</p>}
      {message && !error && (
        <div className="flex items-start gap-2 rounded-md border border-border bg-muted/30 p-3 text-xs text-foreground">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive" role="alert">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {stepErrors.isKycVerified && <p className="text-xs text-destructive" role="alert">{stepErrors.isKycVerified}</p>}
    </div>
  );
}
