export interface OtpSendResponse {
  message: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
  verificationSession: string;
  sessionExpiresAt: string;
  sessionExpiresInSeconds: number;
}

export interface EmailVerifyResponse {
  verified: boolean;
  message: string;
  verificationGrant: string;
}

export interface MobileVerifyResponse {
  verified: boolean;
  message: string;
  verificationGrant: string;
}

export interface CreateOnboardingApplicationRequest {
  email: string;
  mobileNumber: string;
}

export interface OnboardingApplicationResponse {
  onboardingReference: string;
  status: string;
  currentStage: number;
  currentStep: number;
  email: string;
  mobile: string;
  emailVerifiedAt: string;
  mobileVerifiedAt: string;
  createdAt: string;
  businessProfileStep: number;
}

export interface OnboardingTokenResponse {
  merchantId: number;
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  expiresInSeconds: number;
  authority: string;
}
