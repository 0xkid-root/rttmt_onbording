import { ApiResponse, axiosInstance } from "@/api/axiosInstance";
import { API_ENDPOINTS } from "@/api/endpoints";
import type {
  CreateOnboardingApplicationRequest,
  EmailVerifyResponse,
  MobileVerifyResponse,
  OnboardingApplicationResponse,
  OnboardingTokenResponse,
  OtpSendResponse,
} from "../types";

async function post<T>(endpoint: string, payload: object): Promise<T> {
  const response = await axiosInstance.post<ApiResponse<T>>(endpoint, payload);
  return response.data.data;
}

let logoutPromise: Promise<void> | null = null;

export function sendEmailOtp(email: string) {
  return post<OtpSendResponse>(API_ENDPOINTS.onboardingEmailOtpSend, { email });
}

export function verifyEmailOtp(email: string, otp: string, verificationSession: string) {
  return post<EmailVerifyResponse>(API_ENDPOINTS.onboardingEmailOtpVerify, {
    email,
    otp,
    verificationSession,
  });
}

export function sendMobileOtp(mobileNumber: string, verificationSession: string) {
  return post<OtpSendResponse>(API_ENDPOINTS.onboardingMobileOtpSend, {
    mobileNumber,
    verificationSession,
  });
}

export function verifyMobileOtp(mobileNumber: string, otp: string, verificationSession: string) {
  return post<MobileVerifyResponse>(API_ENDPOINTS.onboardingMobileOtpVerify, {
    mobileNumber,
    otp,
    verificationSession,
  });
}

export function issueOnboardingToken(payload: {
  email: string;
  mobileNumber: string;
  verificationSession: string;
  emailVerificationGrant: string;
  mobileVerificationGrant: string;
}) {
  return post<OnboardingTokenResponse>(API_ENDPOINTS.onboardingToken, payload);
}

export function createOnboardingApplication(
  payload: CreateOnboardingApplicationRequest,
  idempotencyKey: string,
  accessToken: string
) {
  return axiosInstance
    .post<ApiResponse<OnboardingApplicationResponse>>(API_ENDPOINTS.onboardingApplications, payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Idempotency-Key": idempotencyKey,
      },
    })
    .then((response) => response.data.data);
}

/**
 * Revokes the current refresh session and clears the HttpOnly cookie.
 * The browser sends the cookie; no access token or request body is required.
 * Concurrent calls share one request so the session is revoked only once.
 */
export function logoutOnboardingSession(): Promise<void> {
  if (logoutPromise) return logoutPromise;

  logoutPromise = axiosInstance
    .post<ApiResponse<null>>(API_ENDPOINTS.onboardingLogout, undefined, {
      skipAuthRefresh: true,
      withCredentials: true,
    })
    .then(() => undefined)
    .finally(() => {
      logoutPromise = null;
    });

  return logoutPromise;
}
