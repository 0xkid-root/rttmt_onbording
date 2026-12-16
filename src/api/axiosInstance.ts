import axios, { AxiosError } from "axios";
import { API_ENDPOINTS } from "@/api/endpoints";
import type { OnboardingTokenResponse } from "@/features/onboarding/account-verification/types";

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
  timestamp?: string;
  traceId?: string;
}

export interface ApiFieldErrorDetail {
  field?: string;
  rejectedValue?: unknown;
  message?: string;
}

export interface ApiErrorDetailObject {
  code?: string;
  message?: string;
  details?: ApiFieldErrorDetail[];
}

export interface ApiErrorBody {
  message?: string;
  /**
   * The onboarding backend returns a structured error object
   * (`{ code, message, details }`), while some older endpoints returned a
   * plain string. Keep both shapes so callers never render `[object Object]`.
   */
  error?: string | ApiErrorDetailObject;
  traceId?: string;
}

declare module "axios" {
  export interface AxiosRequestConfig {
    /** Prevents the response interceptor from attempting a token refresh. */
    skipAuthRefresh?: boolean;
    /** Internal marker set after a request was retried once with a fresh token. */
    _retry?: boolean;
  }
}

interface AuthHandlers {
  onTokenRefreshed: (session: OnboardingTokenResponse) => void;
  onRefreshFailed: () => void;
  /**
   * Called once the application-start restoration has finished, before the
   * restoration promise resolves. Receives the refreshed session on success and
   * `null` when no valid refresh cookie exists.
   */
  onSessionRestored?: (session: OnboardingTokenResponse | null) => void;
}

/**
 * Public endpoints that must never trigger the automatic refresh flow.
 * A 401 from any of these is a real authentication/verification failure.
 */
const REFRESH_EXEMPT_ENDPOINTS = new Set<string>([
  API_ENDPOINTS.onboardingEmailOtpSend,
  API_ENDPOINTS.onboardingEmailOtpVerify,
  API_ENDPOINTS.onboardingMobileOtpSend,
  API_ENDPOINTS.onboardingMobileOtpVerify,
  API_ENDPOINTS.onboardingToken,
  API_ENDPOINTS.onboardingRefresh,
  API_ENDPOINTS.onboardingLogout,
]);

/**
 * Endpoints that must exchange the HttpOnly refresh cookie with the backend.
 * The backend exposes a dedicated CORS policy with credentials enabled only
 * for these routes; the general API policy does not allow credentialed
 * requests, so cookies stay disabled everywhere else.
 */
const CREDENTIALED_ENDPOINTS = new Set<string>([
  API_ENDPOINTS.onboardingToken,
  API_ENDPOINTS.onboardingRefresh,
  API_ENDPOINTS.onboardingLogout,
]);

let accessToken: string | null = null;
let authHandlers: AuthHandlers | null = null;
let refreshPromise: Promise<OnboardingTokenResponse> | null = null;
let restorePromise: Promise<boolean> | null = null;
let sessionRestored = false;
let restoreResult = false;

export function setApiAccessToken(token: string | null) {
  accessToken = token;
}

export function getApiAccessToken(): string | null {
  return accessToken;
}

export function configureAuthHandlers(handlers: AuthHandlers | null) {
  authHandlers = handlers;
}

function matchesEndpoint(url: string | undefined, endpoints: Set<string>): boolean {
  if (!url) return false;
  return Array.from(endpoints).some((endpoint) => url.includes(endpoint));
}

export function isRefreshExemptEndpoint(url: string | undefined): boolean {
  return !url || matchesEndpoint(url, REFRESH_EXEMPT_ENDPOINTS);
}

export const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080",
  // Cookie flows need credentialed requests; the request interceptor keeps
  // this scoped to endpoints whose backend CORS policy allows credentials.
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

axiosInstance.interceptors.request.use(async (config) => {
  const isExempt =
    Boolean(config.skipAuthRefresh) || isRefreshExemptEndpoint(config.url);

  // On a full page load the in-memory access token is gone. Wait for the
  // single session restoration call before sending protected requests.
  if (!sessionRestored && !isExempt) {
    await restoreOnboardingSession();
  }

  // Exchange cookies only with the endpoints whose CORS policy allows it.
  config.withCredentials = matchesEndpoint(config.url, CREDENTIALED_ENDPOINTS);

  // Axios must generate the multipart boundary for browser FormData uploads.
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    config.headers.delete("Content-Type");
    config.headers.delete("content-type");
  }

  // Only protected requests carry the in-memory access token.
  if (accessToken && !isRefreshExemptEndpoint(config.url)) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

/**
 * Refreshes the onboarding access token using the HttpOnly refresh cookie.
 * Concurrent callers share the same in-flight request, so the backend rotates
 * the cookie at most once per expiration event.
 */
export function refreshOnboardingSession(): Promise<OnboardingTokenResponse> {
  if (refreshPromise) return refreshPromise;

  const tokenAtStart = accessToken;

  refreshPromise = axiosInstance
    .post<ApiResponse<OnboardingTokenResponse>>(
      API_ENDPOINTS.onboardingRefresh,
      undefined,
      { skipAuthRefresh: true, withCredentials: true }
    )
    .then((response) => {
      const session = response.data.data;
      setApiAccessToken(session.accessToken);
      authHandlers?.onTokenRefreshed(session);
      return session;
    })
    .catch((error) => {
      // Only clear state if no newer token replaced the expired one while the
      // refresh request was in flight (e.g. a fresh login).
      if (accessToken === tokenAtStart) {
        setApiAccessToken(null);
        authHandlers?.onRefreshFailed();
      }
      throw error;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

/**
 * Restores the onboarding session once on application start using the
 * HttpOnly refresh cookie. Never throws: a missing/expired cookie simply
 * means the merchant is unauthenticated.
 */
export function restoreOnboardingSession(): Promise<boolean> {
  if (sessionRestored) return Promise.resolve(restoreResult);
  if (restorePromise) return restorePromise;

  restorePromise = refreshOnboardingSession()
    .then((session) => {
      restoreResult = true;
      // Restore the persisted onboarding identity before callers proceed, so
      // Step 2+ requests always start with the merchant's reference in place.
      authHandlers?.onSessionRestored?.(session);
      return true;
    })
    .catch(() => {
      authHandlers?.onSessionRestored?.(null);
      return false;
    })
    .finally(() => {
      sessionRestored = true;
      restorePromise = null;
    });

  return restorePromise;
}

/**
 * Test-only helper: clears the module-level restoration cache so the
 * application-start flow can be exercised more than once in a single process.
 */
export function resetAuthSessionStateForTests(): void {
  accessToken = null;
  refreshPromise = null;
  restorePromise = null;
  sessionRestored = false;
  restoreResult = false;
}

export function getApiErrorCode(error: unknown): string | null {
  if (!(error instanceof AxiosError)) return null;
  const data = error.response?.data as ApiErrorBody | undefined;
  const nested = data?.error;
  if (nested && typeof nested === "object" && typeof nested.code === "string") return nested.code;
  if (typeof nested === "string") return nested;
  return typeof error.code === "string" ? error.code : null;
}

export function getApiErrorDetails(error: unknown): ApiFieldErrorDetail[] {
  if (!(error instanceof AxiosError)) return [];
  const data = error.response?.data as ApiErrorBody | undefined;
  const nested = data?.error;
  if (nested && typeof nested === "object" && Array.isArray(nested.details)) {
    return nested.details;
  }
  return [];
}

/** Maps backend field details to the wizard's flattened `field` → message shape. */
export function getApiFieldErrors(error: unknown): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const detail of getApiErrorDetails(error)) {
    if (!detail.field || !detail.message || fieldErrors[detail.field]) continue;
    fieldErrors[detail.field] = detail.message;
  }
  return fieldErrors;
}

export function getApiErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as ApiErrorBody | undefined;
    const nested = data?.error;
    const nestedMessage =
      nested && typeof nested === "object" ? nested.message : undefined;
    return (
      data?.message ||
      (typeof nested === "string" ? nested : nestedMessage) ||
      (error.code === "ECONNABORTED"
        ? "The request timed out. Please try again."
        : "Unable to contact RTTMT. Please check that the backend is running.")
    );
  }
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    // Surface nested backend error messages and codes
    if (error.response?.data) {
      const { message, error: errorCode } = error.response.data;
      error.message = message || (typeof errorCode === "string" ? errorCode : error.message);
      if (typeof errorCode === "string") {
        error.code = errorCode;
      } else if (errorCode && typeof errorCode === "object" && errorCode.code) {
        error.code = errorCode.code;
      }
    }

    const originalRequest = error.config;
    const isUnauthorized = error.response?.status === 401;

    if (
      !isUnauthorized ||
      !originalRequest ||
      originalRequest.skipAuthRefresh ||
      originalRequest._retry ||
      isRefreshExemptEndpoint(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const session = await refreshOnboardingSession();
      originalRequest.headers.Authorization = `Bearer ${session.accessToken}`;
      // Retry the original request exactly once. A second 401 is rejected
      // because `_retry` is now set.
      return axiosInstance(originalRequest);
    } catch (refreshError) {
      // refreshOnboardingSession already cleared auth state on failure.
      return Promise.reject(refreshError);
    }
  }
);
