import { AxiosError } from "axios";
import { ApiResponse, axiosInstance } from "@/api/axiosInstance";
import { API_ENDPOINTS } from "@/api/endpoints";
import type {
  SubmitOnboardingRequest,
  SubmitOnboardingResponse,
} from "../../compliance/types";
import type { OnboardingReviewResponse } from "../types";

export const REVIEW_QUERY_KEY_ROOT = "review";

/** Shared query key so every consumer reads the same GET /review result. */
export function reviewQueryKey(reference: string | null) {
  return ["onboarding", reference, "review"] as const;
}

export function getOnboardingReview(
  reference: string
): Promise<OnboardingReviewResponse> {
  return axiosInstance
    .get<ApiResponse<OnboardingReviewResponse>>(
      API_ENDPOINTS.onboardingReview(reference)
    )
    .then((response) => response.data.data);
}

export function submitOnboardingApplication(
  reference: string,
  payload: SubmitOnboardingRequest
): Promise<SubmitOnboardingResponse> {
  return axiosInstance
    .post<ApiResponse<SubmitOnboardingResponse>>(
      API_ENDPOINTS.onboardingSubmit(reference),
      payload
    )
    .then((response) => response.data.data);
}

export function isSubmissionNotFound(error: unknown): boolean {
  return error instanceof AxiosError && error.response?.status === 404;
}

/**
 * Server completion excludes Step 9 declarations, so both checkboxes must be
 * satisfied locally in addition to `completion.canSubmit`.
 */
export function isSubmissionGatingSatisfied(
  completionCanSubmit: boolean,
  declarationAccepted: boolean,
  authorizedSignatoryConfirmation: boolean
): boolean {
  return (
    completionCanSubmit === true &&
    declarationAccepted === true &&
    authorizedSignatoryConfirmation === true
  );
}

/**
 * The backend reports the first blocking step in messages such as
 * "Step 5 is not complete." Extract it so the wizard can navigate there.
 */
export function extractIncompleteStep(error: unknown): number | null {
  if (!(error instanceof AxiosError)) return null;
  const data = error.response?.data as
    | { message?: unknown; error?: unknown }
    | undefined;
  const nested =
    data?.error && typeof data.error === "object"
      ? (data.error as { message?: unknown })
      : undefined;
  const candidates = [data?.message, nested?.message].filter(
    (value): value is string => typeof value === "string"
  );
  for (const message of candidates) {
    const match = message.match(/\bstep\s+([1-8])\b/i);
    if (match) return Number(match[1]);
  }
  return null;
}
