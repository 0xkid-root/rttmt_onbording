"use client";

import React, { useState, useCallback } from "react";
import {
  Building2,
  Calendar,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  Users,
  AlertCircle,
  FileCheck2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ENTITY_TYPE_OPTIONS, getEntityTypeLabel } from "../../../mocks/options";
import { Step3CompanyDetailsData, BusinessEntityType } from "../../../types";
import { useVerifyCin } from "../../../company-details/hooks/useCompanyDetails";
import {
  UNKNOWN_COMPANY_STATUS,
  toStep3CompanyDetailsFromCinVerification,
} from "../../../company-details/utils/companyDetailsHydration";
import type { CompanyDirectorRecord } from "../../../types";

function formatVerificationDate(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDirectorYesNo(value?: string | null): string | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "n" || normalized === "no") return "No";
  if (normalized === "y" || normalized === "yes") return "Yes";
  return value;
}

function directorLabel(director: CompanyDirectorRecord): string {
  return director.fullName || director.name || "Director";
}

function directorDin(director: CompanyDirectorRecord): string | null {
  return director.dinNumber || director.din || null;
}

function registryStatusLabel(status?: string | null): string {
  if (!status || status === "NOT_STARTED") return "Not verified";
  if (status === "VERIFIED") return "Verified";
  if (status === "FAILED") return "Verification failed";
  if (status === "PENDING") return "Verification pending";
  if (status === "UNAVAILABLE") return "Verification unavailable";
  return status.replace(/_/g, " ");
}

function registryStatusClasses(status?: string | null): string {
  if (status === "VERIFIED") return "bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300";
  if (status === "FAILED" || status === "UNAVAILABLE") return "bg-destructive/10 border-destructive/20 text-destructive";
  if (status === "PENDING") return "bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-300";
  return "bg-muted/50 border-border text-muted-foreground";
}

interface EntityClassificationSectionProps {
  data: Step3CompanyDetailsData;
  onUpdate: (updates: Partial<Step3CompanyDetailsData>) => void;
  stepErrors: Record<string, string>;
  maxDate: string;
}

export function EntityClassificationSection({
  data,
  onUpdate,
  stepErrors,
  maxDate,
}: EntityClassificationSectionProps) {
  const [registryError, setRegistryError] = useState<string | null>(null);
  const verifyCin = useVerifyCin();

  const currentEntityConfig = ENTITY_TYPE_OPTIONS.find(
    (e) => e.value === data.entityType
  );

  const isCorporate = ["PRIVATE_LIMITED", "PUBLIC_LIMITED"].includes(data.entityType);
  const isLlp = data.entityType === "LLP";
  const isPartnership = data.entityType === "PARTNERSHIP";
  const isSoleProp = data.entityType === "SOLE_PROPRIETORSHIP";
  const isRegistryEligible = isCorporate;
  const isDemoCompanyData = data.companyDataSource === "DEMO";
  const registryStatus = data.registryVerificationStatus;
  const hasRealRegistryVerification =
    data.isRegistryVerified === true &&
    registryStatus === "VERIFIED" &&
    !isDemoCompanyData;
  const hasRegistryResult =
    !isDemoCompanyData && !!registryStatus && registryStatus !== "NOT_STARTED";
  const verificationDate = formatVerificationDate(data.registryVerifiedAt);
  // Custom label and helper based on entity constitution
  const registrationLabel = isCorporate
    ? "CIN (Corporate Identity Number)"
    : isLlp
    ? "LLPIN (LLP Identification Number)"
    : isPartnership
    ? "RoF Registration / Firm Deed Reference"
    : isSoleProp
    ? "Trade License / Udyam MSME / Shop & Est Number"
    : "Registration Identifier";

  const dateLabel = isSoleProp
    ? "Date of Business Commencement"
    : isPartnership
    ? "Date of Partnership Deed / Registration"
    : "Date of Incorporation / Registration";

  const registrationPlaceholder = isCorporate
    ? "Enter 21-character CIN"
    : isLlp
    ? "Enter LLPIN"
    : isPartnership
    ? "Enter firm registration number"
    : isSoleProp
    ? "Enter registration number"
    : "Enter registration identifier";

  const isRequiredRegistration = isCorporate || isLlp;

  // Execute CIN Registry Verification & Director Retrieval
  const handleVerifyRegistry = useCallback(async () => {
    if (!data.registrationNumber || !data.registrationNumber.trim()) {
      setRegistryError(
        isCorporate
          ? "Please enter a valid 21-character CIN before verifying."
          : "Please enter a valid LLPIN before verifying."
      );
      return;
    }

    setRegistryError(null);

    try {
      const result = await verifyCin.mutateAsync({
        cinNumber: data.registrationNumber,
      });

      onUpdate(toStep3CompanyDetailsFromCinVerification(result, data));

      if (result.registryVerificationStatus === "VERIFIED") {
        setRegistryError(null);
      } else if (result.registryVerificationStatus === "PENDING") {
        setRegistryError("CIN verification is pending. Please try again shortly.");
      } else if (result.registryVerificationStatus === "FAILED") {
        setRegistryError("CIN verification failed. Please check the number or enter details manually.");
      } else {
        setRegistryError("CIN verification is unavailable right now. Please retry or enter details manually.");
      }
    } catch {
      setRegistryError("CIN verification failed. Please retry or enter details manually.");
    }
  }, [data, isCorporate, onUpdate, verifyCin]);

  return (
    <div className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-4">
      {/* Corporate / Entity Registration Identifier with MCA Lookup for Companies & LLPs */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="registrationNumber">
            {registrationLabel}{" "}
            {isRequiredRegistration ? (
              <span className="text-destructive">*</span>
            ) : (
              <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
            )}
          </Label>
          {isDemoCompanyData && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full shrink-0">
              Demo Data
            </span>
          )}
          {hasRealRegistryVerification && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full shrink-0">
              <CheckCircle2 className="size-3" />
              MCA Registry Verified
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            id="registrationNumber"
            value={data.registrationNumber || ""}
            onChange={(e) => {
              const val = e.target.value.toUpperCase();
              onUpdate({
                registrationNumber: val,
                isRegistryVerified: false,
                registryVerificationStatus: "NOT_STARTED",
                companyDataSource: undefined,
                retrievedDirectors: [],
                companyStatus: undefined,
                companyRegistrationNumber: undefined,
                companyCategory: undefined,
                classOfCompany: undefined,
                companySubCategory: undefined,
                companyEmail: undefined,
                authorisedCapital: undefined,
                paidUpCapital: undefined,
                industry: undefined,
                providerEntityType: undefined,
                registryProvider: undefined,
                registryVerifiedAt: undefined,
                registryVerificationReference: undefined,
                lastBalanceSheetDate: undefined,
                lastAgmDate: undefined,
              });
              setRegistryError(null);
            }}
            placeholder={registrationPlaceholder}
            className="font-mono text-sm uppercase flex-1"
            aria-invalid={Boolean(stepErrors["registrationNumber"] || registryError)}
            aria-describedby={
              stepErrors["registrationNumber"] ? "registrationNumber-error" : undefined
            }
          />

          {isRegistryEligible && (
            <Button
              type="button"
              variant={hasRealRegistryVerification ? "outline" : "default"}
              size="sm"
              onClick={handleVerifyRegistry}
              disabled={verifyCin.isPending || !data.registrationNumber?.trim()}
              className="h-10 px-4 shrink-0 font-medium"
            >
              {verifyCin.isPending ? (
                <>
                  <RefreshCw className="mr-1.5 size-3.5 animate-spin" />
                  Verifying...
                </>
              ) : hasRealRegistryVerification ? (
                <>
                  <ShieldCheck className="mr-1.5 size-3.5 text-emerald-600 dark:text-emerald-400" />
                  Re-Verify
                </>
              ) : (
                <>
                  <ShieldCheck className="mr-1.5 size-3.5" />
                  Verify with MCA
                </>
              )}
            </Button>
          )}
        </div>

        {currentEntityConfig?.helperText && (
          <p className="text-[11px] text-muted-foreground">
            {currentEntityConfig.helperText}
          </p>
        )}

        {registryError && (
          <div
            role="alert"
            className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 pt-0.5"
          >
            <AlertCircle className="size-3.5 shrink-0" />
            <span>{registryError}</span>
          </div>
        )}

        {stepErrors["registrationNumber"] && (
          <p id="registrationNumber-error" role="alert" className="text-xs font-medium text-destructive">
            {stepErrors["registrationNumber"]}
          </p>
        )}
      </div>

      {/* Business Constitution / Entity Type */}
      <div className="space-y-1.5">
        <Label htmlFor="entityType" className="text-sm font-semibold">
          Business Constitution / Entity Type <span className="text-destructive">*</span>
        </Label>
        <Select
          value={data.entityType}
          onValueChange={(val) => {
            if (val && val !== data.entityType) {
              onUpdate({
                entityType: val as BusinessEntityType,
                registrationNumber: "",
                isRegistryVerified: false,
                registryVerificationStatus: "NOT_STARTED",
                companyDataSource: undefined,
                retrievedDirectors: [],
                companyStatus: undefined,
                companyRegistrationNumber: undefined,
                companyCategory: undefined,
                classOfCompany: undefined,
                companySubCategory: undefined,
                companyEmail: undefined,
                authorisedCapital: undefined,
                paidUpCapital: undefined,
                industry: undefined,
                providerEntityType: undefined,
                registryProvider: undefined,
                registryVerifiedAt: undefined,
                registryVerificationReference: undefined,
                lastBalanceSheetDate: undefined,
                lastAgmDate: undefined,
              });
              setRegistryError(null);
            }
          }}
        >
          <SelectTrigger
            id="entityType"
            className="w-full"
            aria-invalid={Boolean(stepErrors["entityType"])}
            aria-describedby={stepErrors["entityType"] ? "entityType-error" : undefined}
          >
            <SelectValue placeholder="Select business constitution">
              {getEntityTypeLabel(data.entityType)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {ENTITY_TYPE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                <div className="flex flex-col text-left py-0.5">
                  <span className="font-semibold text-foreground">{opt.label}</span>
                  <span className="text-xs text-muted-foreground">{opt.description}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {stepErrors["entityType"] && (
          <p id="entityType-error" role="alert" className="text-xs font-medium text-destructive">
            {stepErrors["entityType"]}
          </p>
        )}
      </div>

      {/* CIN Verification Result (real backend response only; never demo) */}
      {hasRegistryResult && (
        <div className={`rounded-lg border p-4 text-xs space-y-3 ${hasRealRegistryVerification ? "border-emerald-500/30 bg-emerald-500/10" : "border-border bg-muted/20"}`}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between border-b border-border/60 pb-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <FileCheck2 className={`size-4 shrink-0 ${hasRealRegistryVerification ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`} />
                <span>CIN Verification Result</span>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">

                {verificationDate && <span>Verified at: <span className="font-medium text-foreground">{verificationDate}</span></span>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${registryStatusClasses(registryStatus)}`}>
                {registryStatusLabel(registryStatus)}
              </span>
              {hasRealRegistryVerification && (
                <span className="inline-flex items-center rounded-full border border-border bg-background/80 px-2.5 py-0.5 text-[10px] font-mono uppercase text-muted-foreground">
                  Company: {data.companyStatus || UNKNOWN_COMPANY_STATUS}
                </span>
              )}
            </div>
          </div>

          {!hasRealRegistryVerification && (
            <p className="text-[11px] text-muted-foreground">
              {registryStatus === "PENDING"
                ? "Verification is pending. You can retry after a moment."
                : "The entered CIN could not be verified. You can retry verification or continue with manual details."}
            </p>
          )}

          {(data.retrievedDirectors?.length ?? 0) > 0 && (
            <div className="space-y-2">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-muted-foreground">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <Users className="size-3.5 text-primary" />
                  Retrieved {isLlp ? "Designated Partners" : "Directors"} ({data.retrievedDirectors?.length || 0})
                </span>
                {hasRealRegistryVerification && (
                  <span className="text-[11px]">MCA Verified &bull; No manual DIN entry needed</span>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-2 pt-1">
                {(data.retrievedDirectors || []).map((director, idx) => {
                  const disqualified = formatDirectorYesNo(director.disqualified1642);
                  const dinDeactivated = formatDirectorYesNo(director.dinDeactivated);
                  const retrievedAt = formatVerificationDate(director.retrievedAt);
                  const din = directorDin(director);
                  return (
                    <div
                      key={`${din || directorLabel(director)}-${idx}`}
                      className="rounded border border-border/80 bg-background/80 p-2.5 space-y-1.5 min-w-0"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-foreground text-xs break-words">{directorLabel(director)}</span>
                        {din && (
                          <span className="font-mono text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded shrink-0">
                            DIN: {din}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        {director.designation && <span>Designation: <span className="text-foreground">{director.designation}</span></span>}
                        {director.appointedDate && <span>Appointment: <span className="text-foreground">{director.appointedDate}</span></span>}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        {director.directorStatus && <span>Status: <span className="text-foreground">{director.directorStatus}</span></span>}
                        {director.source && <span>Source: <span className="text-foreground">{director.source}</span></span>}
                        {retrievedAt && <span>Retrieved: <span className="text-foreground">{retrievedAt}</span></span>}
                      </div>
                      {(disqualified || dinDeactivated) && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                          {disqualified && <span>Disqualified u/s 164(2): <span className="text-foreground">{disqualified}</span></span>}
                          {dinDeactivated && <span>DIN deactivated: <span className="text-foreground">{dinDeactivated}</span></span>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {hasRealRegistryVerification && (
            <p className="text-[11px] text-muted-foreground pt-1">
              Note: MCA registry records confirmed. Individual KYC verification is only required for the authorized signatory in Step 5.
            </p>
          )}
        </div>
      )}

      {/* Legal Entity Name */}
      <div className="space-y-1.5">
        <Label htmlFor="legalEntityName">
          Legal Entity Name (As per PAN / Registry) <span className="text-destructive">*</span>
        </Label>
        <div className="relative">
          <Building2 className="absolute left-3 top-2.5 size-4 text-muted-foreground pointer-events-none" />
          <Input
            id="legalEntityName"
            value={data.legalEntityName}
            onChange={(e) => onUpdate({ legalEntityName: e.target.value })}
            placeholder="Enter legal entity name"
            className="pl-9"
            aria-invalid={Boolean(stepErrors["legalEntityName"])}
            aria-describedby={stepErrors["legalEntityName"] ? "legalEntityName-error" : undefined}
          />
        </div>
        {stepErrors["legalEntityName"] && (
          <p id="legalEntityName-error" role="alert" className="text-xs font-medium text-destructive">
            {stepErrors["legalEntityName"]}
          </p>
        )}
      </div>

      {/* Incorporation Date */}
      <div className="space-y-1.5">
        <Label htmlFor="incorporationDate">
          {dateLabel} <span className="text-destructive">*</span>
        </Label>
        <div className="relative">
          <Calendar className="absolute left-3 top-2.5 size-4 text-muted-foreground pointer-events-none" />
          <Input
            id="incorporationDate"
            type="date"
            max={maxDate}
            value={data.incorporationDate}
            onChange={(e) => onUpdate({ incorporationDate: e.target.value })}
            className="pl-9"
            aria-invalid={Boolean(stepErrors["incorporationDate"])}
            aria-describedby={stepErrors["incorporationDate"] ? "incorporationDate-error" : undefined}
          />
        </div>
        {stepErrors["incorporationDate"] && (
          <p id="incorporationDate-error" role="alert" className="text-xs font-medium text-destructive">
            {stepErrors["incorporationDate"]}
          </p>
        )}
      </div>
    </div>
  );
}
