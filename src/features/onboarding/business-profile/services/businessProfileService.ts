import { ApiResponse, axiosInstance } from "@/api/axiosInstance";
import { API_ENDPOINTS } from "@/api/endpoints";
import type {
  BusinessCategory,
  BusinessProfile,
  BusinessSubcategory,
  MonthlyTransactionVolume,
  SaveBusinessProfileRequest,
} from "../types";

export function getBusinessCategories(): Promise<BusinessCategory[]> {
  return axiosInstance
    .get<ApiResponse<BusinessCategory[]>>(API_ENDPOINTS.businessCategories)
    .then((response) => response.data.data);
}

export function getBusinessSubcategories(categoryCode: string): Promise<BusinessSubcategory[]> {
  const normalizedCategoryCode = categoryCode?.trim();
  if (!normalizedCategoryCode || /\s/.test(normalizedCategoryCode) || normalizedCategoryCode !== normalizedCategoryCode.toUpperCase()) {
    return Promise.reject(new Error("A valid business category code is required."));
  }
  return axiosInstance
    .get<ApiResponse<BusinessSubcategory[]>>(API_ENDPOINTS.businessCategorySubcategories(normalizedCategoryCode))
    .then((response) => response.data.data);
}

export function getMonthlyTransactionVolumes(): Promise<MonthlyTransactionVolume[]> {
  return axiosInstance
    .get<ApiResponse<MonthlyTransactionVolume[]>>(API_ENDPOINTS.monthlyTransactionVolumes)
    .then((response) => response.data.data);
}

export function getBusinessProfile(onboardingReference: string): Promise<BusinessProfile> {
  return axiosInstance
    .get<ApiResponse<BusinessProfile>>(API_ENDPOINTS.businessProfile(onboardingReference))
    .then((response) => response.data.data);
}

export function saveBusinessProfile(
  onboardingReference: string,
  payload: SaveBusinessProfileRequest
): Promise<BusinessProfile> {
  return axiosInstance
    .put<ApiResponse<BusinessProfile>>(API_ENDPOINTS.businessProfile(onboardingReference), payload)
    .then((response) => response.data.data);
}
