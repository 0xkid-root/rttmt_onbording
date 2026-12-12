import { ApiResponse, axiosInstance } from "@/api/axiosInstance";
import { API_ENDPOINTS } from "@/api/endpoints";
import type { BusinessAddress, SaveBusinessAddressRequest } from "../types";

export function getBusinessAddress(onboardingReference: string): Promise<BusinessAddress> {
  return axiosInstance
    .get<ApiResponse<BusinessAddress>>(API_ENDPOINTS.businessAddress(onboardingReference))
    .then((response) => response.data.data);
}

export function saveBusinessAddress(
  onboardingReference: string,
  payload: SaveBusinessAddressRequest
): Promise<BusinessAddress> {
  return axiosInstance
    .put<ApiResponse<BusinessAddress>>(API_ENDPOINTS.businessAddress(onboardingReference), payload)
    .then((response) => response.data.data);
}
