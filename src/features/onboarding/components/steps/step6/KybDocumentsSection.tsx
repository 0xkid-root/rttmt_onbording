"use client";

import React from "react";
import { Building2, FileText, CreditCard, CheckCircle2 } from "lucide-react";
import { DocumentUploadBox } from "../../common/DocumentUploadBox";
import { KybDocumentSpec } from "../../../config/kybDocuments";
import { GstExemptionDeclaration } from "./GstExemptionDeclaration";
import type { DocumentResponse } from "../../../kyb/services/kybService";
import { RemoteDocumentCardData } from "../../common/DocumentUploadBox";

interface KybDocumentsSectionProps {
  registrationDocs: KybDocumentSpec[];
  constitutionalDocs: KybDocumentSpec[];
  taxDocs: KybDocumentSpec[];
  dynamicDocuments?: KybDocumentSpec[];
  companySpecificDocumentFlagsApplicable?: boolean;
  serverDocuments?: DocumentResponse[];
  docStatus: {
    isComplete: boolean;
    sections: {
      registration: { isComplete: boolean; uploadedRequired: number; totalRequired: number };
      constitutional: { isComplete: boolean; uploadedRequired: number; totalRequired: number };
      tax: { isComplete: boolean; uploadedRequired: number; totalRequired: number };
    };
  };
  hasGstInStep3: boolean;
  isGstExempt: boolean;
  step3Gstin?: string;
  onToggleGstExempt: (exempt: boolean) => void;
  stepErrors: Record<string, string>;
  documentsLoading?: boolean;
  requirementsLoading?: boolean;
  documentsError?: string | null;
  onUpload?: (documentType: string, file: File, onProgress: (progress: number) => void) => Promise<void>;
  onDeleteDocument?: (documentId: number) => Promise<void>;
  onDownloadDocument?: (document: RemoteDocumentCardData) => Promise<void>;
}

export function KybDocumentsSection({
  registrationDocs,
  constitutionalDocs,
  taxDocs,
  dynamicDocuments,
  companySpecificDocumentFlagsApplicable = true,
  serverDocuments = [],
  docStatus,
  hasGstInStep3,
  isGstExempt,
  step3Gstin,
  onToggleGstExempt,
  stepErrors,
  documentsLoading = false,
  requirementsLoading = false,
  documentsError,
  onUpload,
  onDeleteDocument,
  onDownloadDocument,
}: KybDocumentsSectionProps) {
  const documentActions = { onUpload, onDelete: onDeleteDocument, onDownload: onDownloadDocument };
  const remoteDocumentFor = (documentType: string) => serverDocuments.find((document) => document.documentType === documentType);
  const dynamicMode = !companySpecificDocumentFlagsApplicable && Boolean(dynamicDocuments);
  const renderDocument = (spec: KybDocumentSpec) => {
    const remoteDocument = remoteDocumentFor(spec.documentType);
    const cardDocument: RemoteDocumentCardData | undefined = remoteDocument ? {
      id: remoteDocument.id,
      originalFilename: remoteDocument.originalFilename,
      contentType: remoteDocument.contentType,
      fileSize: remoteDocument.fileSize,
      uploadStatus: remoteDocument.uploadStatus,
      verificationStatus: remoteDocument.verificationStatus,
      uploadedAt: remoteDocument.uploadedAt,
    } : undefined;
    return (
      <DocumentUploadBox
        key={`${spec.documentType}-${spec.label}`}
        label={spec.label}
        sideBadge={spec.sideBadge}
        required={spec.required}
        documentType={spec.documentType}
        document={undefined}
        remoteDocument={cardDocument}
        onDocumentChange={() => undefined}
        error={spec.field ? stepErrors[spec.field] : undefined}
        {...documentActions}
      />
    );
  };
  return (
    <>
      {documentsLoading && <p className="text-xs text-muted-foreground" role="status">Loading saved KYB documents…</p>}
      {documentsError && <p className="text-xs text-destructive" role="alert">{documentsError}</p>}
      {dynamicMode && (
        <div className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-4">
          <div className="border-b border-border/60 pb-3">
            <h3 className="text-sm font-semibold text-foreground">Documents required for this entity</h3>
            <p className="mt-1 text-xs text-muted-foreground">Requirements are supplied by the onboarding review.</p>
          </div>
          {dynamicDocuments?.length ? (
            <div className="grid gap-4 sm:grid-cols-2 items-stretch">{dynamicDocuments.map(renderDocument)}</div>
          ) : requirementsLoading ? (
            <p className="text-sm text-muted-foreground" role="status">Loading entity document requirements…</p>
          ) : (
            <p className="text-sm text-muted-foreground">No document requirements were returned.</p>
          )}
        </div>
      )}
      {!dynamicMode && <>
      {/* SECTION 1: Business Registration Documents */}
      <div className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Building2 className="size-4 text-primary" />
            1. Business Registration Documents
          </h3>
          {docStatus.sections.registration.isComplete ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full shrink-0">
              <CheckCircle2 className="size-3" />
              Uploaded
            </span>
          ) : (
            <span className="text-[11px] text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full border border-border shrink-0">
              {docStatus.sections.registration.totalRequired > 1
                ? `${docStatus.sections.registration.uploadedRequired} of ${docStatus.sections.registration.totalRequired} uploaded`
                : "Required"}
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 items-stretch">
          {registrationDocs.map(renderDocument)}
        </div>
      </div>

      {/* SECTION 2: Constitutional and Authorization Documents */}
      {constitutionalDocs.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <FileText className="size-4 text-primary" />
              2. Constitutional and Authorization Documents
            </h3>
            {docStatus.sections.constitutional.isComplete ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full shrink-0">
                <CheckCircle2 className="size-3" />
                Uploaded
              </span>
            ) : (
              <span className="text-[11px] text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full border border-border shrink-0">
                {docStatus.sections.constitutional.uploadedRequired} of{" "}
                {docStatus.sections.constitutional.totalRequired} uploaded
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 items-stretch">
            {constitutionalDocs.map(renderDocument)}
          </div>
        </div>
      )}

      {/* SECTION 3: Company Tax Documents */}
      {taxDocs.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/60 pb-3">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <CreditCard className="size-4 text-primary" />
              3. Company Tax Documents
            </h3>

            <div className="flex items-center gap-2 shrink-0">
              <GstExemptionDeclaration
                hasGstInStep3={hasGstInStep3}
                gstin={step3Gstin}
                isGstExempt={isGstExempt}
                onToggleGstExempt={onToggleGstExempt}
              />

              {docStatus.sections.tax.isComplete ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full shrink-0">
                  <CheckCircle2 className="size-3" />
                  Uploaded
                </span>
              ) : (
                <span className="text-[11px] text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full border border-border shrink-0">
                  {docStatus.sections.tax.uploadedRequired} of{" "}
                  {docStatus.sections.tax.totalRequired} uploaded
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 items-stretch">
            {taxDocs.map(renderDocument)}
          </div>
        </div>
      )}
      </>}
    </>
  );
}
