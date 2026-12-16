"use client";

import React, { useMemo } from "react";
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, Save, ShieldCheck } from "lucide-react";
import { useOnboarding } from "../../hooks/OnboardingContext";
import { VerificationBadge } from "../common/VerificationBadge";
import { useSignatoryKyc } from "../../signatory/hooks/useSignatoryKyc";
import { SignatoryPersonalDetails } from "./step5/SignatoryPersonalDetails";
import { SignatoryPanVerification } from "./step5/SignatoryPanVerification";
import { SignatoryAadhaarVerification } from "./step5/SignatoryAadhaarVerification";
import { SignatoryDocumentUploads } from "./step5/SignatoryDocumentUploads";
import { Button } from "@/components/ui/button";
import { isValidIndianMobileNumber, isOfficialCompanyEmail } from "../../utils/formatters";

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export function Step5KYC() {
  const { formData, updateStepData, stepErrors } = useOnboarding();
  const data = formData.step5;
  const entityType = formData.step3.entityType;
  const kyc = useSignatoryKyc({ data, updateStepData });

  const canSave = useMemo(() => {
    const nameOk = (data.signatoryName || "").trim().length >= 3;
    const designationOk = (data.designation || "").trim().length >= 2;
    const emailOk = isOfficialCompanyEmail(data.signatoryEmail || "").isValid;
    const phoneOk = isValidIndianMobileNumber(data.signatoryPhone || "").isValid;
    const panOk = PAN_REGEX.test((data.personalPan || "").trim().toUpperCase());
    return nameOk && designationOk && emailOk && phoneOk && panOk;
  }, [data.designation, data.personalPan, data.signatoryEmail, data.signatoryName, data.signatoryPhone]);

  const docs = useMemo(() => {
    const byType = new Map(kyc.signatoryDocs.map((d) => [d.documentType, d]));
    return {
      pan: byType.get("SIGNATORY_PAN"),
      aadhaarFront: byType.get("SIGNATORY_AADHAAR_FRONT"),
      aadhaarBack: byType.get("SIGNATORY_AADHAAR_BACK"),
      address: byType.get("SIGNATORY_ADDRESS_PROOF"),
    };
  }, [kyc.signatoryDocs]);

  const handleUpload = (documentType: string) => async (file: File, onProgress: (p: number) => void) => {
    await kyc.uploadDocument({ documentType, file, onProgress });
  };

  const handleDelete = async (id: number) => { await kyc.deleteDocument(id); };
  const handleDownload = async (doc: { id: number; originalFilename: string; contentType: string }) => { await kyc.downloadDocument(doc); };

  const panStatus = data.panVerificationStatus ?? "NOT_STARTED";
  const aadhaarStatus = data.idVerificationStatus ?? "NOT_STARTED";

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Authorized Signatory KYC Verification</h2>
            <p className="mt-1 text-sm text-muted-foreground">Save signatory details, complete PAN verification, finish DigiLocker Aadhaar verification, and upload the required documents.</p>
          </div>
          <VerificationBadge
            status={data.isKycVerified ? "VERIFIED" : panStatus === "FAILED" || aadhaarStatus === "FAILED" ? "FAILED" : panStatus === "PENDING" || aadhaarStatus === "PENDING" ? "PENDING" : "NOT_STARTED"}
            label={data.isKycVerified ? "KYC complete" : "KYC in progress"}
          />
        </div>
        {kyc.isError && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <div className="flex-1">
              <p>{kyc.errorMessage || "Unable to load saved signatory details."}</p>
              <button type="button" className="mt-1 underline underline-offset-2" onClick={() => void kyc.refetch()}>Retry</button>
            </div>
          </div>
        )}
        {!kyc.isLoading && !kyc.signatory && (
          <p className="mt-3 text-xs text-muted-foreground">No signatory details saved yet. Save the form below to create the Step 5 record.</p>
        )}
      </div>

      <div className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5"><ShieldCheck className="size-4 text-primary" />Signatory identity</h3>
          <Button type="button" onClick={() => void kyc.saveSignatory()} disabled={!canSave || kyc.isSaving}>
            {kyc.isSaving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Save className="mr-2 size-4" />}
            {kyc.signatory ? "Save & verify PAN" : "Save signatory"}
          </Button>
        </div>
        {!canSave && <p className="text-xs text-muted-foreground">Enter a valid name, designation, official email, Aadhaar-linked mobile number, and personal PAN to save.</p>}
        <SignatoryPersonalDetails
          signatoryName={data.signatoryName}
          designation={data.designation}
          signatoryEmail={data.signatoryEmail}
          signatoryPhone={data.signatoryPhone}
          roleLabel={kyc.getSignatoryRoleLabel(entityType)}
          retrievedDirectors={formData.step3.retrievedDirectors}
          onFieldChange={kyc.handleFieldChange}
          stepErrors={stepErrors}
        />
        <SignatoryPanVerification
          personalPan={data.personalPan}
          panMasked={data.panMasked}
          isPanVerified={Boolean(data.isPanVerified)}
          panVerificationStatus={panStatus}
          panVerifiedName={data.panVerifiedName}
          signatoryName={data.signatoryName}
          isSaving={kyc.isSaving}
          canSave={canSave}
          onPanChange={kyc.handlePanChange}
          onSave={() => void kyc.saveSignatory()}
          stepErrors={stepErrors}
        />
        <SignatoryAadhaarVerification
          aadhaarMasked={data.aadhaarMasked}
          isIdVerified={Boolean(data.isIdVerified)}
          aadhaarStatus={aadhaarStatus}
          isBusy={kyc.aadhaarBusy}
          message={kyc.aadhaarMessage}
          error={kyc.aadhaarError}
          canStart={Boolean(kyc.signatory) && !kyc.isSaving}
          onStart={() => void kyc.startAadhaar()}
          onCheck={() => void kyc.checkAadhaar()}
          stepErrors={stepErrors}
        />
      </div>

      <SignatoryDocumentUploads
        panDocument={docs.pan}
        aadhaarFrontDocument={docs.aadhaarFront}
        aadhaarBackDocument={docs.aadhaarBack}
        addressDocument={docs.address}
        onUpload={handleUpload}
        onDelete={handleDelete}
        onDownload={handleDownload}
        disabled={!kyc.signatory || kyc.isUploading}
        stepErrors={stepErrors}
      />

      <div className="rounded-lg border border-border bg-muted/20 p-3 text-xs text-muted-foreground">
        <div className="flex items-start gap-2">
          {data.isKycVerified ? <CheckCircle2 className="mt-0.5 size-4 text-emerald-600" /> : <RefreshCw className="mt-0.5 size-4" />}
          <p>{data.isKycVerified ? "All required signatory details, documents, and verifications are complete for this application." : "Step 5 becomes complete only after the server confirms the saved signatory, required documents, and applicable verification checks."}</p>
        </div>
      </div>
    </div>
  );
}
