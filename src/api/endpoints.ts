export const API_ENDPOINTS = {
  onboardingEmailOtpSend: "/api/v1/auth/onboarding/email-otp/send",
  onboardingEmailOtpVerify: "/api/v1/auth/onboarding/email-otp/verify",
  onboardingMobileOtpSend: "/api/v1/auth/onboarding/mobile-otp/send",
  onboardingMobileOtpVerify: "/api/v1/auth/onboarding/mobile-otp/verify",
  onboardingToken: "/api/v1/auth/onboarding/token",
  onboardingRefresh: "/api/v1/auth/onboarding/refresh",
  onboardingLogout: "/api/v1/auth/onboarding/logout",
  onboardingApplications: "/api/v1/onboarding/applications",
  businessCategories: "/api/v1/master-data/business-categories",
  businessCategorySubcategories: (categoryCode: string) =>
    `/api/v1/master-data/business-categories/${encodeURIComponent(categoryCode)}/subcategories`,
  monthlyTransactionVolumes: "/api/v1/master-data/monthly-transaction-volumes",
  businessProfile: (onboardingReference: string) =>
    `/api/v1/onboarding/${encodeURIComponent(onboardingReference)}/business-profile`,
  companyDetails: (onboardingReference: string) =>
    `/api/v1/onboarding/${encodeURIComponent(onboardingReference)}/company-details`,
  verifyCin: (onboardingReference: string) =>
    `/api/v1/onboarding/${encodeURIComponent(onboardingReference)}/company-details/verify-cin`,
  verifyGstin: (onboardingReference: string) =>
    `/api/v1/onboarding/${encodeURIComponent(onboardingReference)}/company-details/verify-gstin`,
  businessAddress: (onboardingReference: string) =>
    `/api/v1/onboarding/${encodeURIComponent(onboardingReference)}/business-address`,
} as const;
