"use client";

import React, { useMemo, useEffect, useState } from "react";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { useOnboarding } from "../../hooks/OnboardingContext";
import { VerificationBadge } from "../common/VerificationBadge";
import {
  getEntityKybConfig,
  areRequiredKybDocsUploaded,
} from "../../config/kybDocuments";
import type { BusinessEntityType, OnboardingFormData } from "../../types";
import type { BeneficialOwner } from "../../kyb/types";
import { KybDocumentsSection } from "./step6/KybDocumentsSection";
import { BeneficialOwnersSection } from "./step6/BeneficialOwnersSection";
import {
  filenameFromContentDisposition,
  isStep6Completed,
  toStep6BeneficialOwner,
  toStep6UploadedDocument,
} from "../../kyb/services/kybService";
import { useKybIntegration } from "../../kyb/hooks/useKybIntegration";
import { RemoteDocumentCardData } from "../common/DocumentUploadBox";

export function Step6KYB() {
  const { formData, updateStepData, stepErrors } = useOnboarding();
  const kyb = useKybIntegration();
  const [savingOwnerId, setSavingOwnerId] = useState<string | null>(null);
  const data = formData.step6;
  const entityType: BusinessEntityType =
    formData.step3.entityType || data.entityType || "PRIVATE_LIMITED";

  // Derive GST registration status from Step 3
  const hasGstInStep3 = Boolean(
    formData.step3.gstin && !formData.step3.hasNoGstDeclaration
  );
  // Default to false for exemption; unregistered is separate from exempt
  const isGstExempt = Boolean(data.isGstExempt || formData.step3.hasNoGstDeclaration);
  const reviewKyb = kyb.review.data?.sections.kybDocuments;
  const isLimitedCompany = entityType === "PRIVATE_LIMITED" || entityType === "PUBLIC_LIMITED";
  const companySpecificDocumentFlagsApplicable = reviewKyb?.companySpecificDocumentFlagsApplicable ?? isLimitedCompany;
  const dynamicDocumentRequirements = reviewKyb?.documentRequirements;
  const step6Complete = isStep6Completed(kyb.review.data);
  const reviewUboCount = reviewKyb?.numberOfDeclaredUbos ?? reviewKyb?.beneficialOwnerSummary?.numberOfDeclaredUbos;
  const reviewTotalHolding = reviewKyb?.totalUboHolding ?? reviewKyb?.beneficialOwnerSummary?.totalHolding;
  const reviewDeclaration = reviewKyb?.noSingleIndividualHoldsThreshold ?? reviewKyb?.beneficialOwnerSummary?.noSingleIndividualHoldsThreshold;

  // Sync hasGstRegistration to Step 6 state if out of sync
  useEffect(() => {
    if (data.hasGstRegistration !== hasGstInStep3) {
      updateStepData("step6", { hasGstRegistration: hasGstInStep3 });
    }
  }, [data.hasGstRegistration, hasGstInStep3, updateStepData]);

  // Normalize beneficial owners so every owner has a stable unique ID
  useEffect(() => {
    const owners = data.beneficialOwners;
    if (owners && owners.length > 0) {
      let needsNormalization = false;
      const normalized = owners.map((owner, idx) => {
        if (!owner.id) {
          needsNormalization = true;
          return {
            ...owner,
            id: `draft_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 7)}`,
          };
        }
        return owner;
      });
      if (needsNormalization) {
        updateStepData("step6", { beneficialOwners: normalized });
      }
    }
  }, [data.beneficialOwners, updateStepData]);

  // Entity-specific document configuration
  const entityConfig = useMemo(
    () => getEntityKybConfig(entityType, hasGstInStep3, isGstExempt),
    [entityType, hasGstInStep3, isGstExempt]
  );

  // Saved document records are the source of truth for uploaded file metadata.
  useEffect(() => {
    if (!kyb.documents.isSuccess || !companySpecificDocumentFlagsApplicable) return;
    const updates: Partial<OnboardingFormData["step6"]> = {};
    for (const spec of entityConfig.documents) {
      if (!spec.field) continue;
      const serverDoc = kyb.documents.data.find((doc) => doc.documentType === spec.documentType);
      updates[spec.field] = serverDoc ? toStep6UploadedDocument(serverDoc) : undefined;
    }
    updateStepData("step6", updates);
  }, [entityConfig, kyb.documents.data, kyb.documents.isSuccess, companySpecificDocumentFlagsApplicable, updateStepData]);

  // UBO responses expose only a masked PAN; never repopulate the real PAN in browser state.
  useEffect(() => {
    if (!kyb.ubos.isSuccess) return;
    updateStepData("step6", {
      beneficialOwners: kyb.ubos.data.map(toStep6BeneficialOwner),
      ...(typeof reviewDeclaration === "boolean"
        ? { hasNoUboDeclaration: reviewDeclaration }
        : {}),
    });
  }, [kyb.ubos.data, kyb.ubos.isSuccess, reviewDeclaration, updateStepData]);

  useEffect(() => {
    if (!kyb.review.isSuccess) return;
    updateStepData("step6", {
      companySpecificDocumentFlagsApplicable,
      documentRequirements: companySpecificDocumentFlagsApplicable
        ? undefined
        : dynamicDocumentRequirements ?? [],
    });
  }, [kyb.review.isSuccess, companySpecificDocumentFlagsApplicable, dynamicDocumentRequirements, updateStepData]);

  // Group documents by category
  const registrationDocs = useMemo(
    () => companySpecificDocumentFlagsApplicable ? entityConfig.documents.filter((d) => d.category === "registration") : [],
    [entityConfig, companySpecificDocumentFlagsApplicable]
  );
  const constitutionalDocs = useMemo(
    () => companySpecificDocumentFlagsApplicable ? entityConfig.documents.filter((d) => d.category === "constitutional") : [],
    [entityConfig, companySpecificDocumentFlagsApplicable]
  );
  const taxDocs = useMemo(
    () => companySpecificDocumentFlagsApplicable ? entityConfig.documents.filter(
      (doc) => doc.category === "tax" && (doc.field !== "gstCertificateDoc" || hasGstInStep3)
    ) : [],
    [entityConfig, hasGstInStep3, companySpecificDocumentFlagsApplicable]
  );
  const dynamicDocuments = useMemo(() => (dynamicDocumentRequirements ?? []).map((requirement) => ({
    category: "registration" as const,
    label: requirement.label,
    sideBadge: requirement.required ? "Required" : "Optional",
    required: requirement.required,
    documentType: requirement.documentType,
  })), [dynamicDocumentRequirements]);

  // Document upload checklist & section stats
  const docStatus = useMemo(() => {
    return areRequiredKybDocsUploaded(data, hasGstInStep3, isGstExempt);
  }, [data, hasGstInStep3, isGstExempt]);

  // UBO holding total calculation
  const totalUboHolding = useMemo(() => {
    if (!data.beneficialOwners || data.beneficialOwners.length === 0) return 0;
    return data.beneficialOwners.reduce(
      (sum, o) => sum + (Number(o.percentageHolding) || 0),
      0
    );
  }, [data.beneficialOwners]);

  const safeKybError = (error: unknown) => {
    const status = error instanceof AxiosError ? error.response?.status : undefined;
    if (status === 400 || status === 409) return "The server rejected these details. Check the form and try again.";
    if (status === 401 || status === 403) return "Your onboarding session cannot access this operation. Refresh the page and try again.";
    if (status === 413) return "The file is too large. The maximum size is 5 MiB.";
    if (status === 415) return "This file format is not supported.";
    return "The request could not be completed. Please try again.";
  };

  const handleUpload = async (type: string, file: File, onProgress: (progress: number) => void) => {
    try {
      await kyb.uploadDocument.mutateAsync({ documentType: type, file, onProgress });
      toast.success("Document uploaded. Verification is handled separately.");
    } catch (error) {
      throw new Error(safeKybError(error));
    }
  };

  const handleDeleteDocument = async (id: number) => {
    try {
      await kyb.deleteDocument.mutateAsync(id);
      toast.success("Document deleted.");
    } catch (error) {
      throw new Error(safeKybError(error));
    }
  };

  const handleDownloadDocument = async (serverDocument: RemoteDocumentCardData) => {
    if (!kyb.reference) throw new Error("Missing onboarding reference.");
    try {
      const metadata = await kyb.getDocument(serverDocument.id);
      const response = await kyb.downloadDocument(serverDocument.id);
      const responseContentType = response.headers["content-type"];
      const contentType = metadata.contentType || serverDocument.contentType || (typeof responseContentType === "string" ? responseContentType : "application/octet-stream");
      const blob = new Blob([response.data], { type: contentType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const disposition = response.headers["content-disposition"];
      link.download = filenameFromContentDisposition(typeof disposition === "string" ? disposition : undefined) || metadata.originalFilename || serverDocument.originalFilename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      throw new Error(safeKybError(error));
    }
  };

  const handleSaveOwner = async (owner: BeneficialOwner) => {
    if (savingOwnerId) return;
    if (!owner.name.trim() || !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(owner.pan.trim().toUpperCase()) || owner.percentageHolding <= 0 || owner.percentageHolding > 100) {
      toast.error("Enter a valid name, personal PAN, and ownership percentage before saving.");
      return;
    }
    setSavingOwnerId(String(owner.id ?? "draft"));
    try {
      const payload = {
        directorId: owner.directorId ?? null,
        fullName: owner.name.trim(),
        personalPan: owner.pan.trim().toUpperCase(),
        ownershipPercentage: owner.percentageHolding,
        pep: owner.isPep,
      };
      const id = typeof owner.id === "number" ? owner.id : null;
      if (id) {
        await kyb.getUbo(id);
        await kyb.updateUbo.mutateAsync({ id, payload });
        toast.success("Beneficial owner updated.");
      } else {
        await kyb.createUbo.mutateAsync(payload);
        toast.success("Beneficial owner saved.");
      }
    } catch (error) {
      toast.error(safeKybError(error));
    } finally {
      setSavingOwnerId(null);
    }
  };

  const handleRemoveOwner = (ownerId: string | number) => {
    if (!window.confirm("Delete this beneficial owner?")) return;
    if (typeof ownerId !== "number") {
      updateStepData("step6", { beneficialOwners: (data.beneficialOwners || []).filter((owner) => String(owner.id) !== String(ownerId)) });
      return;
    }
    kyb.deleteUbo.mutate(ownerId, {
      onSuccess: () => {
        updateStepData("step6", { beneficialOwners: (data.beneficialOwners || []).filter((owner) => owner.id !== ownerId) });
        toast.success("Beneficial owner deleted.");
      },
      onError: (error) => toast.error(safeKybError(error)),
    });
  };

  // UBO Management with stable unique IDs
  const handleAddOwner = () => {
    const newOwner: BeneficialOwner = {
      id: `draft_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      name: "",
      pan: "",
      percentageHolding: entityConfig.uboThresholdPercent,
      isPep: false,
    };

    updateStepData("step6", {
      beneficialOwners: [...(data.beneficialOwners || []), newOwner],
      hasNoUboDeclaration: false,
    });
  };

  const handleOwnerFieldChange = (
    ownerId: string | number,
    field: keyof Omit<BeneficialOwner, "id">,
    value: string | number | boolean
  ) => {
    const updated = (data.beneficialOwners || []).map((owner) => {
      if (String(owner.id) === String(ownerId)) {
        return { ...owner, [field]: value };
      }
      return owner;
    });

    updateStepData("step6", {
      beneficialOwners: updated,
    });
  };

  const handleToggleNoUbo = (checked: boolean) => {
    kyb.updateDeclaration.mutate(checked, {
      onSuccess: () => {
        updateStepData("step6", {
          hasNoUboDeclaration: checked,
          beneficialOwners: checked ? [] : data.beneficialOwners,
        });
        toast.success("Ownership declaration updated.");
      },
      onError: (error) => toast.error(safeKybError(error)),
    });
  };

  const handleToggleGstExempt = (exempt: boolean) => {
    updateStepData("step6", {
      isGstExempt: exempt,
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Know Your Business (KYB) & Entity Verification
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${step6Complete ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700" : "border-border bg-muted/50 text-muted-foreground"}`}>
              Step 6 {kyb.review.isLoading ? "· Checking" : step6Complete ? "· Completed" : "· In progress"}
            </span>
            <VerificationBadge status="NOT_STARTED" label="Document verification unavailable" size="sm" />
          </div>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload statutory formation charters, board authorizations, and tax documents for{" "}
          <strong className="text-foreground">{entityConfig.entityLabel}</strong>.
        </p>
      </div>

      <section className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-2" aria-label="Saved Step 6 review summary">
        <h3 className="text-sm font-semibold text-foreground">Saved onboarding review</h3>
        {kyb.review.isError ? (
          <p className="text-xs text-destructive" role="alert">Unable to load backend Step 6 progress and summary.</p>
        ) : kyb.review.isLoading ? (
          <p className="text-xs text-muted-foreground" role="status">Loading saved Step 6 progress…</p>
        ) : reviewKyb ? (
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
            {reviewUboCount !== undefined && <span>Saved beneficial owners: {reviewUboCount}</span>}
            {reviewTotalHolding !== undefined && <span>Backend total holding: {reviewTotalHolding}%</span>}
            {reviewDeclaration !== undefined && <span>No individual holds threshold: {reviewDeclaration ? "Yes" : "No"}</span>}
            {reviewKyb.corporateKybStatus && <span>KYB document status: {reviewKyb.corporateKybStatus}</span>}
          </div>
        ) : null}
      </section>

      <div className="space-y-6">
        {/* Document Upload Sections (Registration, Constitutional, Tax) */}
        <KybDocumentsSection
          registrationDocs={registrationDocs}
          constitutionalDocs={constitutionalDocs}
          taxDocs={taxDocs}
          dynamicDocuments={companySpecificDocumentFlagsApplicable ? undefined : dynamicDocuments}
          companySpecificDocumentFlagsApplicable={companySpecificDocumentFlagsApplicable}
          serverDocuments={kyb.documents.data}
          docStatus={docStatus}
          hasGstInStep3={hasGstInStep3}
          isGstExempt={isGstExempt}
          step3Gstin={formData.step3.gstin}
          onUpload={handleUpload}
          onDeleteDocument={handleDeleteDocument}
          onDownloadDocument={handleDownloadDocument}
          documentsLoading={kyb.documents.isLoading}
          documentsError={kyb.documents.isError ? "Unable to load saved documents. Please retry." : null}
          requirementsLoading={kyb.review.isLoading}
          onToggleGstExempt={handleToggleGstExempt}
          stepErrors={stepErrors}
        />

        {/* SECTION 4: Ultimate Beneficial Ownership (UBO) Declaration */}
        <BeneficialOwnersSection
          entityConfig={entityConfig}
          beneficialOwners={data.beneficialOwners}
          hasNoUboDeclaration={data.hasNoUboDeclaration}
          totalUboHolding={totalUboHolding}
          signatoryName={formData.step5.signatoryName}
          onAddOwner={handleAddOwner}
          onRemoveOwner={handleRemoveOwner}
          onOwnerFieldChange={handleOwnerFieldChange}
          onToggleNoUbo={handleToggleNoUbo}
          onSaveOwner={handleSaveOwner}
          savingOwnerId={savingOwnerId}
          ubosLoading={kyb.ubos.isLoading}
          ubosError={kyb.ubos.isError ? "Unable to load saved beneficial owners. Please retry." : null}
          serverTotalHolding={kyb.totalHolding.data}
          stepErrors={stepErrors}
        />
      </div>
    </div>
  );
}
