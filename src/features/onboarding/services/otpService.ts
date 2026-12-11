// Obsolete OTP verification service module

export const DEMO_OTP_CODE = "123456";

export interface OtpRequestResponse {
  success: boolean;
  message: string;
  demoOtp: string;
  expiresInSeconds: number;
}

export interface OtpVerificationResponse {
  verified: boolean;
  message: string;
}

// Removed the mock implementation of requestEmailOtp and requestPhoneOtp
// as well as the verifyEmailOtp and verifyPhoneOtp functions.
// This module no longer provides OTP verification services.
