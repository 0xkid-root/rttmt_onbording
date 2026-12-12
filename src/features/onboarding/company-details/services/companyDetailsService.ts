import { ApiResponse, axiosInstance } from "@/api/axiosInstance";
import { API_ENDPOINTS } from "@/api/endpoints";
import type {
  CinVerificationResponse,
  CompanyDetails,
  GstinVerificationResponse,
  SaveCompanyDetailsRequest,
} from "../types";

export function getCompanyDetails(onboardingReference: string): Promise<CompanyDetails> {
  return axiosInstance
    .get<ApiResponse<CompanyDetails>>(API_ENDPOINTS.companyDetails(onboardingReference))
    .then((response) => response.data.data);
}

export function verifyCin(
  onboardingReference: string,
  entityType: string,
  cinNumber: string
): Promise<CinVerificationResponse> {
  return axiosInstance
    .post<ApiResponse<CinVerificationResponse>>(
      API_ENDPOINTS.verifyCin(onboardingReference),
      undefined,
      { params: { entityType, cinNumber } }
    )
    .then((response) => response.data.data);
}

export function verifyGstin(
  onboardingReference: string,
  gstinNumber: string
): Promise<GstinVerificationResponse> {
  return axiosInstance
    .post<ApiResponse<GstinVerificationResponse>>(
      API_ENDPOINTS.verifyGstin(onboardingReference),
      undefined,
      { params: { gstinNumber } }
    )
    .then((response) => response.data.data);
}

export function saveCompanyDetails(
  onboardingReference: string,
  payload: SaveCompanyDetailsRequest
): Promise<CompanyDetails> {
  return axiosInstance
    .put<ApiResponse<CompanyDetails>>(API_ENDPOINTS.companyDetails(onboardingReference), payload)
    .then((response) => response.data.data);
}
