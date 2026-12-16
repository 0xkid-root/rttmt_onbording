import { AxiosError } from "axios";
import { ApiResponse, axiosInstance, getApiErrorCode, getApiErrorMessage } from "@/api/axiosInstance";
import { API_ENDPOINTS } from "@/api/endpoints";
import type { DigiLockerCheckResponse, DigiLockerStartResponse, SignatoryResponse, SignatorySaveRequest } from "../types";

export function isNoSignatoryError(error: unknown): boolean {
  return error instanceof AxiosError && error.response?.status === 404;
}

export async function getSignatory(reference: string): Promise<SignatoryResponse | null> {
  try {
    const response = await axiosInstance.get<ApiResponse<SignatoryResponse>>(API_ENDPOINTS.signatory(reference));
    return response.data.data;
  } catch (error) {
    if (isNoSignatoryError(error)) return null;
    throw error;
  }
}

export async function saveSignatory(reference: string, payload: SignatorySaveRequest): Promise<SignatoryResponse> {
  const response = await axiosInstance.put<ApiResponse<SignatoryResponse>>(API_ENDPOINTS.signatory(reference), payload);
  return response.data.data;
}

export async function startAadhaarDigiLocker(reference: string): Promise<DigiLockerStartResponse> {
  const response = await axiosInstance.post<ApiResponse<DigiLockerStartResponse>>(API_ENDPOINTS.signatoryAadhaarStart(reference), null, { timeout: 60000 });
  return response.data.data;
}

export async function checkAadhaarDigiLocker(reference: string): Promise<DigiLockerCheckResponse> {
  const response = await axiosInstance.post<ApiResponse<DigiLockerCheckResponse>>(API_ENDPOINTS.signatoryAadhaarCheck(reference), null, { timeout: 60000 });
  return response.data.data;
}

export function friendlySignatoryError(error: unknown): string {
  const code = getApiErrorCode(error);
  const message = getApiErrorMessage(error);
  const lower = message.toLowerCase();
  if (code === "DIGILOCKER_RESULT_ID_MISSING") return "Start DigiLocker verification before checking status.";
  if (code === "ONBOARDING_NOT_EDITABLE" || lower.includes("not editable")) return "This application is not editable in its current status.";
  if (code === "ONBOARDING_OWNERSHIP_MISMATCH") return "Your session does not have access to this onboarding application. Please sign in again.";
  if (code === "INVALID_SIGNATORY" || code === "SIGNATORY_NOT_FOUND") return "Save the signatory details before uploading documents or starting Aadhaar verification.";
  if (code === "INVALID_DOCUMENT_TYPE") return "The selected document type is not valid for this upload.";
  return message;
}
