"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ensureOnboardingSessionReady } from "@/store/authBridge";
import { useAppSelector } from "@/store/hooks";
import { canRunReferenceOnboardingQuery } from "../../services/sessionReadiness";
import { Step5KYCData, UploadedDocument } from "../../types";
import { kybService, type DocumentResponse } from "../../kyb/services/kybService";
import { formatPan, formatPhoneNumber } from "../../utils/formatters";
import {
  checkAadhaarDigiLocker,
  friendlySignatoryError,
  getSignatory,
  isNoSignatoryError,
  saveSignatory,
  startAadhaarDigiLocker,
} from "../services/signatoryService";
import { SIGNATORY_DOCUMENT_TYPES } from "../types";
import type { SignatoryResponse, SignatoryVerificationState } from "../types";

interface UseSignatoryKycParams {
  data: Step5KYCData;
  updateStepData: (stepKey: "step5", data: Partial<Step5KYCData>) => void;
}

const SIGNATORY_DOC_TYPES = new Set<string>(Object.values(SIGNATORY_DOCUMENT_TYPES));

function toRemoteDoc(document: DocumentResponse): UploadedDocument {
  return { id: String(document.id), name: document.originalFilename, size: document.fileSize, type: document.contentType, uploadedAt: document.uploadedAt, status: "PENDING", documentType: document.documentType };
}

function mapPanStatus(status?: SignatoryVerificationState): Step5KYCData["panVerificationStatus"] {
  if (status === "VERIFIED") return "VERIFIED";
  if (status === "FAILED" || status === "NAME_MISMATCH") return "FAILED";
  if (status === "PENDING") return "PENDING";
  return "NOT_STARTED";
}

function mapAadhaarStatus(status?: SignatoryVerificationState): Step5KYCData["idVerificationStatus"] {
  if (status === "VERIFIED") return "VERIFIED";
  if (status === "FAILED" || status === "NAME_MISMATCH") return "FAILED";
  if (status === "PENDING" || status === "UNAVAILABLE") return "PENDING";
  return "NOT_STARTED";
}

function buildMergedStep5(current: Step5KYCData, signatory: SignatoryResponse | null, docs: DocumentResponse[]): Partial<Step5KYCData> {
  const byType = new Map<string, DocumentResponse>();
  for (const doc of docs) if (SIGNATORY_DOC_TYPES.has(doc.documentType)) byType.set(doc.documentType, doc);
  const panDoc = byType.get(SIGNATORY_DOCUMENT_TYPES.personalPan);
  const aadhaarFront = byType.get(SIGNATORY_DOCUMENT_TYPES.aadhaarFront);
  const aadhaarBack = byType.get(SIGNATORY_DOCUMENT_TYPES.aadhaarBack);
  const addressDoc = byType.get(SIGNATORY_DOCUMENT_TYPES.addressProof);
  const identityProofFiles = { ...(aadhaarFront ? { front: toRemoteDoc(aadhaarFront) } : {}), ...(aadhaarBack ? { back: toRemoteDoc(aadhaarBack) } : {}) };
  const addressProofFiles = addressDoc ? { front: toRemoteDoc(addressDoc) } : undefined;
  const panVerificationStatus = mapPanStatus(signatory?.panVerificationStatus);
  const idVerificationStatus = mapAadhaarStatus(signatory?.aadhaarVerificationStatus);
  const next: Partial<Step5KYCData> = {
    signatoryName: signatory?.fullName ?? current.signatoryName ?? "",
    designation: signatory?.designation ?? current.designation ?? "",
    signatoryEmail: signatory?.email ?? current.signatoryEmail ?? "",
    signatoryPhone: signatory?.mobileNumber ? formatPhoneNumber(signatory.mobileNumber) : (current.signatoryPhone ?? ""),
    directorId: signatory?.directorId ?? current.directorId ?? null,
    personalPan: current.personalPan ?? "",
    panMasked: signatory?.panMasked ?? current.panMasked,
    isPanVerified: panVerificationStatus === "VERIFIED",
    panVerifiedName: signatory?.panVerifiedName ?? undefined,
    panVerificationStatus,
    idDocumentType: "AADHAAR",
    idDocumentNumber: current.idDocumentNumber ?? "",
    aadhaarMasked: signatory?.aadhaarMasked ?? current.aadhaarMasked,
    isIdVerified: idVerificationStatus === "VERIFIED",
    idVerificationStatus,
    panCardDocument: panDoc ? toRemoteDoc(panDoc) : undefined,
    identityProofFiles: Object.keys(identityProofFiles).length ? identityProofFiles : undefined,
    identityProofDocument: aadhaarFront ? toRemoteDoc(aadhaarFront) : aadhaarBack ? toRemoteDoc(aadhaarBack) : undefined,
    addressProofFiles,
    addressProofDocument: addressDoc ? toRemoteDoc(addressDoc) : undefined,
    isKycVerified: Boolean(signatory && signatory.kycStatus === "VERIFIED"),
  };
  if (signatory?.panMasked) next.personalPan = current.personalPan;
  if (signatory?.aadhaarMasked) next.idDocumentNumber = current.idDocumentNumber;
  return next;
}

export function useSignatoryKyc({ data, updateStepData }: UseSignatoryKycParams) {
  const reference = useAppSelector((s) => s.onboarding.onboardingReference);
  const token = useAppSelector((s) => s.auth.accessToken);
  const restored = useAppSelector((s) => s.onboarding.sessionRestored);
  const ready = canRunReferenceOnboardingQuery(restored, token, reference);
  const queryClient = useQueryClient();
  const [aadhaarMessage, setAadhaarMessage] = useState<string | null>(null);
  const [aadhaarError, setAadhaarError] = useState<string | null>(null);
  const [aadhaarBusy, setAadhaarBusy] = useState(false);
  const popupRef = useRef<Window | null>(null);
  const pollRef = useRef<number | null>(null);

  const signatoryQuery = useQuery({ queryKey: ["onboarding", reference, "signatory"], enabled: ready, queryFn: () => getSignatory(reference!), retry: (count, error) => !isNoSignatoryError(error) && count < 1 });
  const documentsQuery = useQuery({ queryKey: ["onboarding", reference, "documents"], enabled: ready, queryFn: () => kybService.listDocuments(reference!) });
  const signatoryDocs = useMemo(() => (documentsQuery.data ?? []).filter((d) => SIGNATORY_DOC_TYPES.has(d.documentType)), [documentsQuery.data]);
  const knownSignatoryId = useMemo(() => {
    const fromDoc = signatoryDocs.find((d) => typeof d.signatoryId === "number")?.signatoryId;
    return typeof fromDoc === "number" ? fromDoc : null;
  }, [signatoryDocs]);

  useEffect(() => {
    if (!signatoryQuery.isSuccess && !documentsQuery.isSuccess) return;
    updateStepData("step5", buildMergedStep5(data, signatoryQuery.data ?? null, signatoryDocs));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signatoryQuery.data, documentsQuery.dataUpdatedAt, signatoryQuery.dataUpdatedAt]);

  const invalidate = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["onboarding", reference, "signatory"] }),
      queryClient.invalidateQueries({ queryKey: ["onboarding", reference, "documents"] }),
      queryClient.invalidateQueries({ queryKey: ["onboarding", reference, "review"] }),
    ]);
  }, [queryClient, reference]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const ref = reference ?? (await ensureOnboardingSessionReady());
      if (!ref) throw new Error("The onboarding reference is missing.");
      return saveSignatory(ref, {
        directorId: data.directorId ?? null,
        fullName: (data.signatoryName || "").trim() || undefined,
        designation: (data.designation || "").trim(),
        email: (data.signatoryEmail || "").trim(),
        mobileNumber: (data.signatoryPhone || "").trim(),
        personalPan: (data.personalPan || "").trim().toUpperCase(),
      });
    },
    onSuccess: async (saved) => {
      toast.success("Signatory details saved", {
        description:
          saved.panVerificationStatus === "VERIFIED" ? "PAN details were verified by the provider." :
          saved.panVerificationStatus === "NAME_MISMATCH" ? "PAN was verified, but the provider name does not match the signatory name." :
          "Details saved. Review the PAN verification status.",
      });
      await invalidate();
    },
    onError: (error) => { toast.error("Unable to save signatory details", { description: friendlySignatoryError(error) }); },
  });

  const stopPolling = useCallback(() => { if (pollRef.current) window.clearInterval(pollRef.current); pollRef.current = null; setAadhaarBusy(false); }, []);
  useEffect(() => () => stopPolling(), [stopPolling]);

  const runAadhaarCheck = useCallback(async (silent = false) => {
    const ref = reference ?? (await ensureOnboardingSessionReady());
    if (!ref) throw new Error("The onboarding reference is missing.");
    const result = await checkAadhaarDigiLocker(ref);
    await invalidate();
    setAadhaarMessage(result.verificationStatusMessage);
    if (result.aadhaarVerificationStatus === "VERIFIED") { setAadhaarError(null); stopPolling(); toast.success("Aadhaar verification complete"); }
    else if (result.aadhaarVerificationStatus === "NAME_MISMATCH") { setAadhaarError(result.verificationStatusMessage || "Aadhaar name did not match the signatory name."); stopPolling(); }
    else if (["FAILED", "UNAVAILABLE"].includes(result.aadhaarVerificationStatus)) { setAadhaarError(result.verificationStatusMessage || "Aadhaar verification could not be completed."); stopPolling(); }
    else if (!silent) setAadhaarError(null);
    return result;
  }, [invalidate, reference, stopPolling]);

  const startAadhaar = useCallback(async () => {
    setAadhaarError(null); setAadhaarMessage(null); setAadhaarBusy(true);
    try {
      const ref = reference ?? (await ensureOnboardingSessionReady());
      if (!ref) throw new Error("The onboarding reference is missing.");
      const started = await startAadhaarDigiLocker(ref);
      setAadhaarMessage(started.verificationStatusMessage);
      await invalidate();
      if (started.digilockerUrl) {
        popupRef.current = window.open(started.digilockerUrl, "_blank", "noopener,noreferrer");
        if (!popupRef.current) toast.info("Allow pop-ups to open DigiLocker", { description: "Then click Check status after completing Aadhaar verification." });
      }
      if (started.checkAgain) {
        stopPolling(); setAadhaarBusy(true);
        pollRef.current = window.setInterval(() => { void runAadhaarCheck(true).catch(() => undefined); if (popupRef.current?.closed) void runAadhaarCheck(true).catch(() => undefined); }, 5000);
      } else { setAadhaarBusy(false); }
    } catch (error) { setAadhaarBusy(false); const message = friendlySignatoryError(error); setAadhaarError(message); toast.error("Unable to start Aadhaar verification", { description: message }); }
  }, [invalidate, reference, runAadhaarCheck, stopPolling]);

  const checkAadhaar = useCallback(async () => {
    setAadhaarBusy(true);
    try { await runAadhaarCheck(false); } catch (error) { const message = friendlySignatoryError(error); setAadhaarError(message); toast.error("Unable to check Aadhaar status", { description: message }); }
    finally { if (!pollRef.current) setAadhaarBusy(false); }
  }, [runAadhaarCheck]);

  const uploadDocument = useMutation({
    mutationFn: async ({ documentType, file, onProgress }: { documentType: string; file: File; onProgress?: (p: number) => void }) => {
      const ref = reference ?? (await ensureOnboardingSessionReady());
      if (!ref) throw new Error("The onboarding reference is missing.");
      if (!signatoryQuery.data) throw new Error("Save signatory details before uploading documents.");
      // Backend requires signatoryId for Step 5 doc linkage but does not expose it in SignatoryResponse.
      // Use the signatoryId discovered from existing signatory documents when available.
      return kybService.uploadDocument(ref, documentType, file, onProgress, knownSignatoryId ?? undefined);
    },
    onSuccess: async () => { toast.success("Document uploaded"); await invalidate(); },
  });
  const deleteDocument = useMutation({
    mutationFn: async (id: number) => { const ref = reference ?? (await ensureOnboardingSessionReady()); if (!ref) throw new Error("The onboarding reference is missing."); await kybService.deleteDocument(ref, id); },
    onSuccess: async () => { toast.success("Document deleted"); await invalidate(); },
  });
  const downloadDocument = async (doc: { id: number; originalFilename: string; contentType: string }) => {
    const ref = reference ?? (await ensureOnboardingSessionReady()); if (!ref) throw new Error("The onboarding reference is missing.");
    const response = await kybService.downloadDocument(ref, doc.id);
    const blob = new Blob([response.data], { type: doc.contentType || "application/octet-stream" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = doc.originalFilename || "document"; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const getSignatoryRoleLabel = (entityType: string) => {
    if (entityType === "SOLE_PROPRIETORSHIP") return "Sole Proprietor";
    if (entityType === "LLP") return "Designated Partner";
    if (["PRIVATE_LIMITED", "PUBLIC_LIMITED"].includes(entityType)) return "Director / Authorized Signatory";
    if (entityType === "PARTNERSHIP") return "Managing Partner";
    return "Authorized Trustee / Signatory";
  };
  const handleFieldChange = (updates: Partial<Step5KYCData>) => {
    const panTouched = Object.prototype.hasOwnProperty.call(updates, "personalPan");
    const nameTouched = Object.prototype.hasOwnProperty.call(updates, "signatoryName");
    const directorTouched = Object.prototype.hasOwnProperty.call(updates, "directorId");
    updateStepData("step5", { ...updates, ...(panTouched || nameTouched || directorTouched ? { isPanVerified: false, panVerificationStatus: "NOT_STARTED" as const, panVerifiedName: undefined, isKycVerified: false } : {}) });
  };
  const handlePanChange = (rawValue: string) => { updateStepData("step5", { personalPan: formatPan(rawValue), isPanVerified: false, panVerificationStatus: "NOT_STARTED", panVerifiedName: undefined, isKycVerified: false }); };
  const handleAadhaarChange = (rawValue: string) => { const digits = rawValue.replace(/\D/g, "").slice(0, 12); const formatted = digits.replace(/(.{4})/g, "$1 ").trim(); updateStepData("step5", { idDocumentType: "AADHAAR", idDocumentNumber: formatted, isIdVerified: signatoryQuery.data?.aadhaarVerificationStatus === "VERIFIED", idVerificationStatus: mapAadhaarStatus(signatoryQuery.data?.aadhaarVerificationStatus) }); };

  return { reference, signatory: signatoryQuery.data ?? null, signatoryDocs, isLoading: signatoryQuery.isLoading || documentsQuery.isLoading, isError: signatoryQuery.isError || documentsQuery.isError, errorMessage: signatoryQuery.error ? friendlySignatoryError(signatoryQuery.error) : documentsQuery.error ? friendlySignatoryError(documentsQuery.error) : null, refetch: async () => { await Promise.all([signatoryQuery.refetch(), documentsQuery.refetch()]); }, saveSignatory: saveMutation.mutateAsync, isSaving: saveMutation.isPending, startAadhaar, checkAadhaar, aadhaarBusy, aadhaarMessage, aadhaarError, uploadDocument: uploadDocument.mutateAsync, deleteDocument: deleteDocument.mutateAsync, downloadDocument, isUploading: uploadDocument.isPending, getSignatoryRoleLabel, handleFieldChange, handlePanChange, handleAadhaarChange };
}
