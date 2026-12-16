"use client";

import React from "react";
import Link from "next/link";
import { CalendarClock, CheckCircle2, Lock } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { SubmitOnboardingResponse } from "../../../compliance/types";

interface SubmissionConfirmationProps {
  submission: SubmitOnboardingResponse | null;
  onboardingReference: string | null;
  submittedAt: string | null;
  declarationAcceptedAt: string | null;
  authorizedSignatoryConfirmedAt: string | null;
  declarationPolicyVersion: string | null;
  alreadySubmitted: boolean;
}

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
}

export function SubmissionConfirmation({
  submission,
  onboardingReference,
  submittedAt,
  declarationAcceptedAt,
  authorizedSignatoryConfirmedAt,
  declarationPolicyVersion,
  alreadySubmitted,
}: SubmissionConfirmationProps) {
  const reference = submission?.onboardingReference || onboardingReference;
  const effectiveSubmittedAt = submission?.submittedAt || submittedAt;
  const declarationAt =
    submission?.declarationAcceptedAt || declarationAcceptedAt;
  const signatoryAt =
    submission?.authorizedSignatoryConfirmedAt || authorizedSignatoryConfirmedAt;
  const policyVersion =
    submission?.declarationPolicyVersion || declarationPolicyVersion;
  const isAlready = submission?.alreadySubmitted ?? alreadySubmitted;

  return (
    <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 sm:p-6 space-y-4">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-primary" />
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-foreground">
            {isAlready
              ? "Application already submitted"
              : "Application submitted successfully"}
          </h3>
          <p className="text-xs text-muted-foreground">
            Your onboarding packet has been accepted and recorded by RTTMT. The
            application is now read-only while underwriting reviews it.
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-[11px] text-muted-foreground">Onboarding Reference</dt>
          <dd className="font-mono font-semibold text-foreground">
            {reference || "—"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">Lifecycle Status</dt>
          <dd className="font-semibold text-foreground">
            {submission?.lifecycleStatus || "SUBMITTED"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">Submitted At</dt>
          <dd className="font-medium text-foreground">
            {formatDateTime(effectiveSubmittedAt)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">Declaration Policy</dt>
          <dd className="font-medium text-foreground">{policyVersion || "—"}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">
            Declaration Accepted At
          </dt>
          <dd className="font-medium text-foreground">
            {formatDateTime(declarationAt)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">
            Signatory Confirmed At
          </dt>
          <dd className="font-medium text-foreground">
            {formatDateTime(signatoryAt)}
          </dd>
        </div>
      </dl>

      <div className="flex flex-col gap-2 border-t border-primary/20 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Lock className="size-3" />
          Editing and re-submission are disabled for this application.
        </p>
        <Link
          href="/onboarding/status"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <CalendarClock className="mr-1.5 size-4" />
          View Application Status
        </Link>
      </div>
    </div>
  );
}
