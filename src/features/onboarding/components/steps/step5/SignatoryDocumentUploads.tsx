"use client";

import React from "react";
import { DocumentUploadBox } from "../../common/DocumentUploadBox";
import type { DocumentResponse } from "../../../kyb/services/kybService";
import { SIGNATORY_DOCUMENT_TYPES } from "../../../signatory/types";

interface Props {
  panDocument?: DocumentResponse;
  aadhaarFrontDocument?: DocumentResponse;
  aadhaarBackDocument?: DocumentResponse;
  addressDocument?: DocumentResponse;
  onUpload: (documentType: string) => (file: File, onProgress: (p: number) => void) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onDownload: (doc: { id: number; originalFilename: string; contentType: string }) => Promise<void>;
  disabled: boolean;
  stepErrors: Record<string, string>;
}

function toRemote(doc?: DocumentResponse) {
  if (!doc) return undefined;
  return { id: doc.id, originalFilename: doc.originalFilename, contentType: doc.contentType, fileSize: doc.fileSize, uploadStatus: doc.uploadStatus, verificationStatus: doc.verificationStatus, uploadedAt: doc.uploadedAt };
}

export function SignatoryDocumentUploads({ panDocument, aadhaarFrontDocument, aadhaarBackDocument, addressDocument, onUpload, onDelete, onDownload, disabled, stepErrors }: Props) {
  const box = (label: string, documentType: string, doc?: DocumentResponse, required = true) => (
    <DocumentUploadBox
      label={label}
      required={required}
      documentType={documentType}
      onDocumentChange={() => undefined}
      remoteDocument={toRemote(doc)}
      onUpload={async (_type, file, onProgress) => { await onUpload(documentType)(file, onProgress); }}
      onDelete={onDelete}
      onDownload={async (remote) => { await onDownload({ id: remote.id, originalFilename: remote.originalFilename, contentType: remote.contentType }); }}
      error={stepErrors[documentType] || (disabled && !doc ? "Save signatory details before uploading documents." : undefined)}
    />
  );

  return (
    <div className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Signatory documents</h3>
        <p className="mt-1 text-xs text-muted-foreground">Upload the four required signatory documents. Documents are stored by the backend and linked to the saved signatory.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {box("Signatory PAN", SIGNATORY_DOCUMENT_TYPES.personalPan, panDocument)}
        {box("Aadhaar front", SIGNATORY_DOCUMENT_TYPES.aadhaarFront, aadhaarFrontDocument)}
        {box("Aadhaar back", SIGNATORY_DOCUMENT_TYPES.aadhaarBack, aadhaarBackDocument)}
        {box("Address proof", SIGNATORY_DOCUMENT_TYPES.addressProof, addressDocument)}
      </div>
    </div>
  );
}
