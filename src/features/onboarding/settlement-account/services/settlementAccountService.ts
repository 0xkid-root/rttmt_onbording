import { AxiosError } from "axios";
import { ApiResponse, axiosInstance, getApiErrorMessage } from "@/api/axiosInstance";
import { API_ENDPOINTS } from "@/api/endpoints";
import type {
  SettlementBankRequest,
  SettlementBankResponse,
  SettlementReviewResponse,
} from "../types";
import type { Step7BankAccountData } from "../../types";

export async function getSettlementAccount(
  reference: string
): Promise<SettlementBankResponse | null> {
  try {
    const response = await axiosInstance.get<ApiResponse<SettlementBankResponse>>(
      API_ENDPOINTS.settlementBank(reference)
    );
    return response.data.data;
  } catch (error) {
    if (error instanceof AxiosError && error.response?.status === 404) return null;
    throw error;
  }
}

export function createSettlementAccount(
  reference: string,
  payload: SettlementBankRequest
): Promise<SettlementBankResponse> {
  return axiosInstance
    .post<ApiResponse<SettlementBankResponse>>(API_ENDPOINTS.settlementBank(reference), payload)
    .then((response) => response.data.data);
}

export function updateSettlementAccount(
  reference: string,
  payload: SettlementBankRequest
): Promise<SettlementBankResponse> {
  return axiosInstance
    .put<ApiResponse<SettlementBankResponse>>(API_ENDPOINTS.settlementBank(reference), payload)
    .then((response) => response.data.data);
}

export function getSettlementReview(reference: string): Promise<SettlementReviewResponse> {
  return axiosInstance
    .get<ApiResponse<SettlementReviewResponse>>(API_ENDPOINTS.onboardingReview(reference))
    .then((response) => response.data.data);
}

export function isStep7Completed(review: SettlementReviewResponse | undefined): boolean {
  const progressCompleted = review?.stepProgress.some(
    (step) => step.stepNumber === 7 && step.stepStatus === "COMPLETED"
  ) ?? false;
  return (
    progressCompleted &&
    (review?.sections.settlementBank?.bankVerificationStatus ??
      review?.sections.settlementBank?.verificationStatus) === "VERIFIED"
  );
}

export function isStep7CompletionAvailable(
  review: SettlementReviewResponse | undefined,
  verificationInFlight: boolean
): boolean {
  return !verificationInFlight && isStep7Completed(review);
}

export function getStep7VerificationDisplayStatus(
  isSaving: boolean,
  latestAttemptStatus: string | null,
  savedStatus: string | null | undefined
): string {
  if (isSaving) return "PENDING";
  return latestAttemptStatus ?? savedStatus ?? "NOT_STARTED";
}

export function toStep7SafeFormData(response: SettlementBankResponse): Partial<Step7BankAccountData> {
  return {
    accountHolderName: response.accountHolderName,
    accountNumber: "",
    confirmAccountNumber: "",
    accountNumberMasked: response.accountNumberMasked,
    ifscCode: response.ifsc,
    accountType: response.accountType,
    bankName: response.bankName,
    branchName: response.branchName || "",
    isBankVerified: response.verificationStatus === "VERIFIED",
  };
}

let settlementSubmissionInFlight = false;

export function isSettlementSubmissionInFlight(): boolean {
  return settlementSubmissionInFlight;
}

export function createSingleSubmissionGuard() {
  return async function runOnce<T>(operation: () => Promise<T>): Promise<T | undefined> {
    if (settlementSubmissionInFlight) return undefined;
    settlementSubmissionInFlight = true;
    try {
      return await operation();
    } finally {
      settlementSubmissionInFlight = false;
    }
  };
}

export function safeSettlementErrorMessage(error: unknown, accountNumber?: string): string {
  const axiosError = error instanceof AxiosError ? error : null;
  const body = axiosError?.response?.data as {
    message?: unknown;
    error?: unknown;
  } | undefined;
  const nestedError = body?.error && typeof body.error === "object"
    ? body.error as { message?: unknown }
    : undefined;
  const apiMessage = typeof body?.message === "string"
    ? body.message
    : typeof body?.error === "string"
      ? body.error
      : typeof nestedError?.message === "string"
        ? nestedError.message
        : getApiErrorMessage(error);
  let message = typeof apiMessage === "string" ? apiMessage : "Unable to verify settlement account.";
  if (!body?.message && !nestedError?.message && !body?.error && axiosError?.response?.status === 429) {
    message = "The verification provider is rate limited or has insufficient credits. Please retry manually later.";
  } else if (!body?.message && !nestedError?.message && !body?.error && axiosError?.response?.status === 503) {
    message = "Settlement account saving or the verification provider is unavailable. Please try again later.";
  }
  if (accountNumber) {
    const escaped = accountNumber.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    message = message.replace(new RegExp(escaped, "g"), "[account number]");
  }
  return message.replace(/(?<!\d)(?:\d[\s-]?){8,17}\d(?!\d)/g, "[account number]");
}
