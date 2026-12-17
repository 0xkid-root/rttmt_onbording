"use client";

import React from "react";
import { CreditCard } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { formatPan, formatGstin } from "../../../utils/formatters";
import { Step3CompanyDetailsData } from "../../../types";
import {
  useSavedCompanyDetails,
  useVerifyGstin,
} from "../../../company-details/hooks/useCompanyDetails";
import { Button } from "@/components/ui/button";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { useAppSelector } from "@/store/hooks";

interface StatutoryTaxIdentifiersSectionProps {
  data: Step3CompanyDetailsData;
  onUpdate: (updates: Partial<Step3CompanyDetailsData>) => void;
  stepErrors: Record<string, string>;
  isGstinRequired: boolean;
}

export function StatutoryTaxIdentifiersSection({
  data,
  onUpdate,
  stepErrors,
  isGstinRequired,
}: StatutoryTaxIdentifiersSectionProps) {
  const verifyGstin = useVerifyGstin();
  const savedCompanyDetails = useSavedCompanyDetails();
  const currentOnboardingReference = useAppSelector((state) => state.onboarding.onboardingReference);
  const gstinDetails = savedCompanyDetails.data?.gstinDetails;
  const currentGstin = (data.gstin || "").trim().toUpperCase();
  const detailsGstin = (
    gstinDetails?.gstinVerifiedGstin ||
    gstinDetails?.verifiedGstin ||
    gstinDetails?.gstin ||
    ""
  ).toString().toUpperCase();
  const detailsVerificationStatus =
    gstinDetails?.gstinVerificationStatus ||
    gstinDetails?.verificationStatus ||
    "";
  const isVerifiedForCurrentGstin =
    savedCompanyDetails.data?.onboardingReference === currentOnboardingReference &&
    detailsGstin === currentGstin &&
    (
      (data.gstinVerificationStatus === "VERIFIED" &&
        (data.verifiedGstin || "").toUpperCase() === currentGstin) ||
      detailsVerificationStatus.toUpperCase() === "VERIFIED"
    );
  const gstinStatus = isVerifiedForCurrentGstin
    ? (gstinDetails?.gstinStatus || gstinDetails?.status || "Verified")
    : null;
  const gstinLegalName = isVerifiedForCurrentGstin
    ? (
      gstinDetails?.gstinLegalName ||
      gstinDetails?.legalName ||
      savedCompanyDetails.data?.legalEntityName
    )
    : null;

  const handleVerifyGstin = async () => {
    const gstin = (data.gstin || "").trim().toUpperCase();
    if (!gstin) return;
    const { data: result } = await verifyGstin.mutateAsync(gstin);
    if (result.gstinVerificationStatus === "VERIFIED") {
      onUpdate({
        gstin: result.gstinVerifiedGstin || gstin,
        gstinVerificationStatus: "VERIFIED",
        verifiedGstin: result.gstinVerifiedGstin || gstin,
      });
    } else {
      onUpdate({
        gstinVerificationStatus: "FAILED",
        verifiedGstin: undefined,
      });
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-4">
      <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
        <CreditCard className="size-4 text-primary" />
        Tax Identification Numbers (Income Tax & GST)
      </h3>

      <div className="space-y-4">
        {/* PAN */}
        <div className="space-y-1.5">
          <Label htmlFor="panNumber">
            {data.entityType === "SOLE_PROPRIETORSHIP"
              ? "Proprietor PAN (Personal / Business)"
              : ["PRIVATE_LIMITED", "PUBLIC_LIMITED"].includes(data.entityType)
              ? "Company PAN Card"
              : ["LLP", "PARTNERSHIP"].includes(data.entityType)
              ? "Firm PAN (Partnership / LLP)"
              : "Business / Entity PAN"}{" "}
            <span className="text-destructive">*</span>
          </Label>
          <Input
            id="panNumber"
            maxLength={10}
            value={data.panNumber}
            onChange={(e) => onUpdate({ panNumber: formatPan(e.target.value) })}
            placeholder="Enter Company PAN"
            className="font-mono text-sm tracking-wider uppercase"
            aria-invalid={Boolean(stepErrors["panNumber"])}
            aria-describedby={stepErrors["panNumber"] ? "panNumber-error" : undefined}
          />
          {stepErrors["panNumber"] && (
            <p id="panNumber-error" role="alert" className="text-xs font-medium text-destructive">
              {stepErrors["panNumber"]}
            </p>
          )}
        </div>

        {/* GSTIN */}
        <div className="space-y-1.5">
          <Label htmlFor="gstin">
            GSTIN (Goods & Services Tax Identifier){" "}
            {isGstinRequired ? (
              <span className="text-destructive">*</span>
            ) : (
              <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
            )}
          </Label>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              id="gstin"
              maxLength={15}
              value={data.gstin || ""}
              onChange={(e) => {
                const gstin = formatGstin(e.target.value);
                onUpdate({
                  gstin,
                  gstinVerificationStatus:
                    data.verifiedGstin && data.verifiedGstin !== gstin
                      ? "NOT_STARTED"
                      : data.gstinVerificationStatus,
                  verifiedGstin:
                    data.verifiedGstin && data.verifiedGstin !== gstin
                      ? undefined
                      : data.verifiedGstin,
                });
              }}
              disabled={Boolean(data.hasNoGstDeclaration)}
              placeholder={
                data.hasNoGstDeclaration
                  ? "Exemption self-declared (GSTIN not applicable)"
                  : "Enter GSTIN"
              }
              className="font-mono text-sm tracking-wider uppercase disabled:opacity-60 disabled:cursor-not-allowed flex-1"
              aria-invalid={Boolean(stepErrors["gstin"])}
              aria-describedby={stepErrors["gstin"] ? "gstin-error" : undefined}
            />
            {isGstinRequired && (
              <Button
                type="button"
                variant={data.gstinVerificationStatus === "VERIFIED" ? "outline" : "default"}
                size="sm"
                onClick={handleVerifyGstin}
                disabled={verifyGstin.isPending || !(data.gstin || "").trim()}
                className="h-10 px-4 shrink-0"
              >
                {verifyGstin.isPending ? (
                  <>
                    <RefreshCw className="mr-1.5 size-3.5 animate-spin" />
                    Verifying...
                  </>
                ) : data.gstinVerificationStatus === "VERIFIED" &&
                  data.verifiedGstin === (data.gstin || "").toUpperCase() ? (
                  <>
                    <ShieldCheck className="mr-1.5 size-3.5 text-emerald-600" />
                    Re-Verify GSTIN
                  </>
                ) : (
                  <>
                    <ShieldCheck className="mr-1.5 size-3.5" />
                    Verify GSTIN
                  </>
                )}
              </Button>
            )}
          </div>
          {stepErrors["gstin"] && (
            <p id="gstin-error" role="alert" className="text-xs font-medium text-destructive">
              {stepErrors["gstin"]}
            </p>
          )}

          {/* Conditional GST Exemption Declaration for Non-Corporate Entities */}
          {!isGstinRequired && (
            <div className="flex items-start gap-2 pt-1.5">
              <Checkbox
                id="hasNoGstDeclaration"
                checked={Boolean(data.hasNoGstDeclaration)}
                onCheckedChange={(checked) => {
                  const isChecked = Boolean(checked);
                  onUpdate({
                    hasNoGstDeclaration: isChecked,
                    ...(isChecked ? { gstin: "" } : {}),
                  });
                }}
                className="mt-0.5"
              />
              <div className="grid gap-0.5 leading-none">
                <Label
                  htmlFor="hasNoGstDeclaration"
                  className="text-xs font-normal text-muted-foreground cursor-pointer select-none leading-relaxed"
                >
                  Entity claims statutory GST exemption (e.g. turnover below registration threshold or dealing in exempt supplies)
                </Label>
              </div>
            </div>
          )}
        </div>
      </div>

      {isVerifiedForCurrentGstin && (
        <div className="rounded-lg border border-border bg-muted/20 p-3 text-xs">
          <p className="font-semibold text-foreground">GSTIN Verification Summary</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-3 text-muted-foreground">
            <span>GSTIN: <span className="font-medium text-foreground">{currentGstin || "—"}</span></span>
            <span>Status: <span className="font-medium text-foreground">{data.gstinVerificationStatus === "VERIFIED" ? "VERIFIED" : detailsVerificationStatus || "—"}</span></span>
            <span>Legal name: <span className="font-medium text-foreground">{gstinLegalName || "—"}</span></span>
          </div>
          <p className="mt-2 text-muted-foreground">
            Registration status: <span className="font-medium text-foreground">{gstinStatus || "—"}</span>
          </p>
        </div>
      )}
    </div>
  );
}
