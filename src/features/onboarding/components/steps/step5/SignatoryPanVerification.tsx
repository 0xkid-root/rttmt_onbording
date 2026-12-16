"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { VerificationBadge } from "../../common/VerificationBadge";

interface Props {
  personalPan: string;
  panMasked?: string;
  isPanVerified: boolean;
  panVerificationStatus: "NOT_STARTED" | "PENDING" | "VERIFIED" | "FAILED";
  panVerifiedName?: string;
  signatoryName: string;
  isSaving: boolean;
  canSave: boolean;
  onPanChange: (raw: string) => void;
  onSave: () => void;
  stepErrors: Record<string, string>;
}

export function SignatoryPanVerification({ personalPan, panMasked, isPanVerified, panVerificationStatus, panVerifiedName, signatoryName, isSaving, canSave, onPanChange, onSave, stepErrors }: Props) {
  const status = panVerificationStatus === "VERIFIED" ? "VERIFIED" : panVerificationStatus === "FAILED" ? "FAILED" : panVerificationStatus === "PENDING" ? "PENDING" : "NOT_STARTED";
  const nameMismatch = panVerificationStatus === "FAILED" && Boolean(panVerifiedName);

  return (
    <div className="space-y-2 border-t border-border/60 pt-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <Label htmlFor="personalPan">Personal PAN <span className="text-destructive">*</span></Label>
          <p className="mt-0.5 text-[11px] text-muted-foreground">PAN is verified by the backend when you save signatory details. The full PAN is never shown back after save.</p>
        </div>
        <VerificationBadge status={status} label={isPanVerified ? "PAN verified" : panVerificationStatus === "FAILED" ? "PAN check failed" : "PAN not verified"} size="sm" />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="flex-1 space-y-1">
          <Input id="personalPan" value={personalPan} onChange={(e) => onPanChange(e.target.value)} placeholder={panMasked || "ABCDE1234F"} maxLength={10} className="font-mono uppercase" aria-invalid={Boolean(stepErrors.personalPan)} />
          {stepErrors.personalPan && <p className="text-xs text-destructive" role="alert">{stepErrors.personalPan}</p>}
          {panMasked && <p className="text-[11px] text-muted-foreground">Saved PAN: <span className="font-mono">{panMasked}</span></p>}
        </div>
        <Button type="button" variant="outline" onClick={onSave} disabled={!canSave || isSaving} className="sm:mt-0">
          {isSaving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ShieldCheck className="mr-2 size-4" />}
          Verify via Save
        </Button>
      </div>

      {panVerifiedName && (
        <div className={`rounded-md border p-3 text-xs ${nameMismatch ? "border-amber-500/30 bg-amber-500/5 text-amber-900 dark:text-amber-200" : "border-emerald-500/30 bg-emerald-500/5 text-emerald-900 dark:text-emerald-200"}`}>
          <div className="flex items-start gap-2">
            {nameMismatch ? <AlertCircle className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
            <div className="space-y-1">
              <p className="font-medium">{nameMismatch ? "PAN verified, but the provider name needs review." : "Provider PAN name received."}</p>
              <p>Provider name: <span className="font-medium">{panVerifiedName}</span></p>
              <p>Entered signatory name: <span className="font-medium">{signatoryName || "—"}</span></p>
              {nameMismatch && <p>Correct the signatory name or PAN and save again.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
