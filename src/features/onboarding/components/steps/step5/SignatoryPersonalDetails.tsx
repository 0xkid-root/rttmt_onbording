"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isOfficialCompanyEmail, isValidIndianMobileNumber } from "../../../utils/formatters";
import type { CompanyDirectorRecord } from "../../../types";

interface Props {
  signatoryName: string;
  designation: string;
  signatoryEmail: string;
  signatoryPhone: string;
  roleLabel: string;
  retrievedDirectors?: CompanyDirectorRecord[];
  onFieldChange: (updates: Record<string, unknown>) => void;
  stepErrors: Record<string, string>;
}

export function SignatoryPersonalDetails({ signatoryName, designation, signatoryEmail, signatoryPhone, roleLabel, retrievedDirectors, onFieldChange, stepErrors }: Props) {
  const emailHint = signatoryEmail ? (isOfficialCompanyEmail(signatoryEmail).isValid ? "" : "Use an official company email address.") : "";
  const phoneHint = signatoryPhone ? (isValidIndianMobileNumber(signatoryPhone).isValid ? "" : "Enter a valid 10-digit Aadhaar-linked mobile number.") : "";

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="signatoryName">Full legal name <span className="text-destructive">*</span></Label>
        <Input id="signatoryName" value={signatoryName} onChange={(e) => onFieldChange({ signatoryName: e.target.value })} placeholder="As per PAN / company records" aria-invalid={Boolean(stepErrors.signatoryName)} />
        {stepErrors.signatoryName && <p className="text-xs text-destructive" role="alert">{stepErrors.signatoryName}</p>}
        {retrievedDirectors && retrievedDirectors.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {retrievedDirectors.slice(0, 4).map((d) => (
              <button key={d.din} type="button" className="rounded-full border border-border bg-muted/30 px-2 py-1 text-[11px] text-foreground hover:bg-muted" onClick={() => onFieldChange({ signatoryName: d.name, designation: d.designation || designation })}>
                Use {d.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="designation">Designation <span className="text-destructive">*</span></Label>
        <Input id="designation" value={designation} onChange={(e) => onFieldChange({ designation: e.target.value })} placeholder={roleLabel} aria-invalid={Boolean(stepErrors.designation)} />
        {stepErrors.designation && <p className="text-xs text-destructive" role="alert">{stepErrors.designation}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="signatoryEmail">Official email <span className="text-destructive">*</span></Label>
        <Input id="signatoryEmail" type="email" value={signatoryEmail} onChange={(e) => onFieldChange({ signatoryEmail: e.target.value })} placeholder="name@company.com" aria-invalid={Boolean(stepErrors.signatoryEmail || emailHint)} />
        {(stepErrors.signatoryEmail || emailHint) && <p className="text-xs text-destructive" role="alert">{stepErrors.signatoryEmail || emailHint}</p>}
      </div>

      <div className="space-y-1.5 sm:col-span-2 md:col-span-1">
        <Label htmlFor="signatoryPhone">Aadhaar-linked mobile number <span className="text-destructive">*</span></Label>
        <Input id="signatoryPhone" inputMode="numeric" value={signatoryPhone} onChange={(e) => onFieldChange({ signatoryPhone: e.target.value.replace(/\D/g, "").slice(0, 10) })} placeholder="10-digit mobile number" aria-invalid={Boolean(stepErrors.signatoryPhone || phoneHint)} />
        {(stepErrors.signatoryPhone || phoneHint) && <p className="text-xs text-destructive" role="alert">{stepErrors.signatoryPhone || phoneHint}</p>}
      </div>
    </div>
  );
}
