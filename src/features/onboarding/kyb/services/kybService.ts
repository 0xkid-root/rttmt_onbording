import { ApiResponse, axiosInstance } from "@/api/axiosInstance";
import { API_ENDPOINTS } from "@/api/endpoints";
import type { UploadedDocument } from "../../types";
import type { BeneficialOwner } from "../types";

export const KYB_DOCUMENT_TYPES = {
  incorporation: "COMPANY_CERTIFICATE_OF_INCORPORATION",
  moaAoa: "COMPANY_MOA_AOA",
  boardResolution: "BOARD_RESOLUTION_AUTHORIZED_SIGNATORY",
  companyPan: "COMPANY_PAN",
  gstRegistration: "COMPANY_GST_REGISTRATION",
} as const;

export type KybDocumentType = (typeof KYB_DOCUMENT_TYPES)[keyof typeof KYB_DOCUMENT_TYPES];
export type DocumentUploadStatus = "PENDING" | "UPLOADED" | "FAILED";
export type DocumentVerificationStatus = "NOT_STARTED" | "PENDING" | "VERIFIED" | "FAILED" | "UNAVAILABLE";

export interface DocumentResponse {
  id: number;
  onboardingId: number;
  signatoryId?: number | null;
  documentType: string;
  documentCategory: string;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  uploadStatus: DocumentUploadStatus;
  verificationStatus: DocumentVerificationStatus;
  uploadedAt: string;
}

export interface UboRequest {
  directorId: number | null;
  fullName: string;
  personalPan: string;
  ownershipPercentage: number;
  pep: boolean;
}

export interface UboResponse {
  id: number;
  directorId: number | null;
  fullName: string;
  panMasked: string;
  ownershipPercentage: number;
  pep: boolean;
}

export interface ReviewStepProgress {
  stepNumber: number;
  stepStatus: string;
  completedAt?: string | null;
}

export interface ReviewDocumentRequirement {
  documentType: string;
  label: string;
  required: boolean;
  uploaded: boolean;
}

export interface ReviewKybDocuments {
  corporateKybStatus?: string;
  certificateOfIncorporation?: boolean;
  moaAoa?: boolean;
  boardResolution?: boolean;
  companyPan?: boolean;
  gstRegistrationCertificate?: boolean;
  kybDocuments?: DocumentResponse[];
  beneficialOwnerSummary?: {
    numberOfDeclaredUbos: number;
    totalHolding: number;
    noSingleIndividualHoldsThreshold: boolean;
  };
  numberOfDeclaredUbos?: number;
  totalUboHolding?: number;
  noSingleIndividualHoldsThreshold?: boolean;
  ubos?: UboResponse[];
  entityType?: string;
  companySpecificDocumentFlagsApplicable?: boolean;
  documentRequirements?: ReviewDocumentRequirement[];
}

export interface ReviewResponse {
  onboardingReference: string;
  currentStep?: number;
  currentStage?: number;
  stepProgress: ReviewStepProgress[];
  sections: {
    kybDocuments: ReviewKybDocuments;
  };
}

export function isStep6Completed(review: ReviewResponse | undefined): boolean {
  return review?.stepProgress.some(
    (step) => step.stepNumber === 6 && step.stepStatus === "COMPLETED"
  ) ?? false;
}

export function toStep6UploadedDocument(document: DocumentResponse): UploadedDocument {
  return {
    id: String(document.id),
    name: document.originalFilename,
    size: document.fileSize,
    type: document.contentType,
    uploadedAt: document.uploadedAt,
    // Document upload and verification are separate; UNAVAILABLE is not a verified state.
    status: "PENDING",
    documentType: document.documentType,
  };
}

export function toStep6BeneficialOwner(ubo: UboResponse): BeneficialOwner {
  return {
    id: ubo.id,
    directorId: ubo.directorId,
    name: ubo.fullName,
    pan: "",
    panMasked: ubo.panMasked,
    percentageHolding: ubo.ownershipPercentage,
    isPep: ubo.pep,
  };
}

export function filenameFromContentDisposition(header: string | undefined): string | undefined {
  if (!header) return undefined;
  const encoded = header.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (encoded) {
    try { return decodeURIComponent(encoded.replace(/^"|"$/g, "")); }
    catch { return undefined; }
  }
  const quoted = header.match(/filename="([^"]+)"/i)?.[1];
  const plain = quoted || header.match(/filename=([^;]+)/i)?.[1]?.trim();
  return plain?.replace(/^"|"$/g, "");
}

export const kybService = {
  uploadDocument(reference: string, documentType: string, file: File, onProgress?: (progress: number) => void, signatoryId?: number) {
    const body = new FormData();
    body.append("documentType", documentType);
    if (typeof signatoryId === "number") body.append("signatoryId", String(signatoryId));
    body.append("file", file);
    return axiosInstance
      .post<ApiResponse<DocumentResponse>>(API_ENDPOINTS.kybDocuments(reference), body, {
        onUploadProgress: (event) => {
          if (event.total) onProgress?.(Math.round((event.loaded * 100) / event.total));
        },
      })
      .then((response) => response.data.data);
  },
  listDocuments(reference: string) {
    return axiosInstance.get<ApiResponse<DocumentResponse[]>>(API_ENDPOINTS.kybDocuments(reference)).then((r) => r.data.data);
  },
  getDocument(reference: string, id: number) {
    return axiosInstance.get<ApiResponse<DocumentResponse>>(API_ENDPOINTS.kybDocument(reference, id)).then((r) => r.data.data);
  },
  downloadDocument(reference: string, id: number) {
    return axiosInstance.get<Blob>(API_ENDPOINTS.kybDocumentContent(reference, id), { responseType: "blob" });
  },
  deleteDocument(reference: string, id: number) {
    return axiosInstance.delete(API_ENDPOINTS.kybDocument(reference, id)).then(() => undefined);
  },
  listUbos(reference: string) {
    return axiosInstance.get<ApiResponse<UboResponse[]>>(API_ENDPOINTS.kybUbos(reference)).then((r) => r.data.data);
  },
  getUbo(reference: string, id: number) {
    return axiosInstance.get<ApiResponse<UboResponse>>(API_ENDPOINTS.kybUbo(reference, id)).then((r) => r.data.data);
  },
  createUbo(reference: string, payload: UboRequest) {
    return axiosInstance.post<ApiResponse<UboResponse>>(API_ENDPOINTS.kybUbos(reference), payload).then((r) => r.data.data);
  },
  updateUbo(reference: string, id: number, payload: UboRequest) {
    return axiosInstance.put<ApiResponse<UboResponse>>(API_ENDPOINTS.kybUbo(reference, id), payload).then((r) => r.data.data);
  },
  deleteUbo(reference: string, id: number) {
    return axiosInstance.delete(API_ENDPOINTS.kybUbo(reference, id)).then(() => undefined);
  },
  totalHolding(reference: string) {
    return axiosInstance.get<ApiResponse<number>>(API_ENDPOINTS.kybTotalHolding(reference)).then((r) => r.data.data);
  },
  updateNoSingleIndividual(reference: string, value: boolean) {
    return axiosInstance
      .put<ApiResponse<null>>(API_ENDPOINTS.kybNoSingleIndividual(reference), null, { params: { value } })
      .then(() => undefined);
  },
  review(reference: string) {
    return axiosInstance.get<ApiResponse<ReviewResponse>>(API_ENDPOINTS.onboardingReview(reference)).then((r) => r.data.data);
  },
};
