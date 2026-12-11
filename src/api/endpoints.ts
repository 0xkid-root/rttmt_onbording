export const API_ENDPOINTS = {
  onboardingEmailOtpSend: "/api/v1/auth/onboarding/email-otp/send",
  onboardingEmailOtpVerify: "/api/v1/auth/onboarding/email-otp/verify",
  onboardingMobileOtpSend: "/api/v1/auth/onboarding/mobile-otp/send",
  onboardingMobileOtpVerify: "/api/v1/auth/onboarding/mobile-otp/verify",
  onboardingToken: "/api/v1/auth/onboarding/token",
  onboardingApplications: "/api/v1/onboarding/applications",
} as const;
