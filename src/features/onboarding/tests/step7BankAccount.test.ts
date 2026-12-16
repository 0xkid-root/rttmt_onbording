import assert from "node:assert/strict";
import { AxiosError, AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import {
  axiosInstance,
  configureAuthHandlers,
  resetAuthSessionStateForTests,
  setApiAccessToken,
} from "../../../api/axiosInstance";
import { API_ENDPOINTS } from "../../../api/endpoints";
import { DEFAULT_ONBOARDING_FORM_DATA } from "../mocks/initialData";
import { getSubmittedApplication, loadDraftFromStorage, saveDraftToStorage } from "../services/storageService";
import { step7BankAccountSchema } from "../schemas";
import {
  createSettlementAccount,
  createSingleSubmissionGuard,
  isStep7CompletionAvailable,
  getStep7VerificationDisplayStatus,
  getSettlementAccount,
  getSettlementReview,
  isSettlementSubmissionInFlight,
  isStep7Completed,
  safeSettlementErrorMessage,
  toStep7SafeFormData,
  updateSettlementAccount,
} from "../settlement-account/services/settlementAccountService";
import type { SettlementBankResponse, SettlementReviewResponse } from "../settlement-account/types";
import type { OnboardingTokenResponse } from "../account-verification/types";

async function main() {
  const originalAdapter = axiosInstance.defaults.adapter;
  const requests: InternalAxiosRequestConfig[] = [];
  const reference = "RTTMT-SETTLEMENT-TEST";
  const accountNumberForTest = "987654321098";
  const responseDto: SettlementBankResponse = {
    accountHolderName: "Example Merchant",
    accountNumberMasked: "****1098",
    ifsc: "HDFC0001234",
    bankName: "Example Bank",
    branchName: "Example Branch",
    accountType: "CURRENT",
    verificationStatus: "VERIFIED",
    verificationProvider: "CRIMESCAN",
    verificationReference: "provider-ref-test",
    verifiedAt: "2026-12-14T10:00:00Z",
    providerBeneficiaryName: "Example Merchant",
    nameMatch: true,
    accountExists: true,
    transactionId: "txn-test",
    providerTimestamp: "2026-12-14T10:00:00Z",
    verificationAttemptedAt: "2026-12-14T10:00:00Z",
    providerStatus: "success",
    failureReason: null,
  };
  const session: OnboardingTokenResponse = {
    merchantId: 100,
    accessToken: "settlement-test-token",
    tokenType: "Bearer",
    expiresAt: "2026-12-14T12:00:00Z",
    expiresInSeconds: 900,
    authority: "ONBOARDING",
  };
  let failureMode: "none" | "not-found" | "name-mismatch" | "rate-limit" | "unavailable" = "none";
  let delayCreate = false;

  configureAuthHandlers({
    onTokenRefreshed: () => undefined,
    onRefreshFailed: () => undefined,
    onSessionRestored: () => undefined,
  });
  resetAuthSessionStateForTests();
  setApiAccessToken(null);
  axiosInstance.defaults.adapter = async (config): Promise<AxiosResponse> => {
    requests.push(config);
    const url = config.url || "";
    const method = config.method?.toLowerCase();
    if (url.includes(API_ENDPOINTS.onboardingRefresh)) {
      return {
        data: { success: true, data: session }, status: 200, statusText: "OK",
        headers: AxiosHeaders.from({ "content-type": "application/json" }), config,
      };
    }
    if (failureMode === "not-found" && method === "get" && url === API_ENDPOINTS.settlementBank(reference)) {
      throw makeAxiosError(config, 404, { message: "Settlement account not found" });
    }
    if (failureMode === "name-mismatch") {
      throw makeAxiosError(config, 400, { message: `Beneficiary name mismatch for ${accountNumberForTest}`, error: { code: "BANK_VERIFICATION_FAILED" } });
    }
    if (failureMode === "rate-limit") {
      throw makeAxiosError(config, 429, { message: "Provider rate limit or insufficient credits" });
    }
    if (failureMode === "unavailable") {
      throw makeAxiosError(config, 503, { message: "Provider unavailable" });
    }
    if (delayCreate && method === "post") await new Promise((resolve) => setTimeout(resolve, 20));
    if (url === API_ENDPOINTS.onboardingReview(reference)) {
      const review: SettlementReviewResponse = {
        currentStep: 8,
        currentStage: 6,
        stepProgress: [{ stepNumber: 7, stepStatus: "COMPLETED", completedAt: "2026-12-14T10:00:00Z" }],
        sections: {
          settlementBank: {
            bankName: responseDto.bankName,
            accountType: responseDto.accountType,
            accountNumberMasked: responseDto.accountNumberMasked,
            ifsc: responseDto.ifsc,
            branchName: responseDto.branchName,
            bankVerificationStatus: responseDto.verificationStatus,
            bankVerificationProvider: responseDto.verificationProvider,
            bankVerificationReference: responseDto.verificationReference,
            verifiedAt: responseDto.verifiedAt,
          },
        },
      };
      return { data: { success: true, data: review }, status: 200, statusText: "OK", headers: {}, config };
    }
    return {
      data: { success: true, message: "Operation completed successfully", data: responseDto },
      status: 200,
      statusText: "OK",
      headers: AxiosHeaders.from({ "content-type": "application/json" }),
      config,
    };
  };

  try {
    const payload = {
      accountHolderName: "Example Merchant",
      accountNumber: accountNumberForTest,
      confirmAccountNumber: accountNumberForTest,
      ifsc: "HDFC0001234",
      bankName: "Example Bank",
      branchName: "Example Branch",
      accountType: "CURRENT" as const,
    };

    // Backend request validation rules.
    assert.equal(step7BankAccountSchema.safeParse(payload).success, true);
    assert.equal(step7BankAccountSchema.safeParse({ ...payload, accountNumber: "12345678", confirmAccountNumber: "12345678" }).success, false);
    assert.equal(step7BankAccountSchema.safeParse({ ...payload, accountNumber: "1234567890123456789", confirmAccountNumber: "1234567890123456789" }).success, false);
    assert.equal(step7BankAccountSchema.safeParse({ ...payload, accountNumber: "12345678A", confirmAccountNumber: "12345678A" }).success, false);
    assert.equal(step7BankAccountSchema.safeParse({ ...payload, ifsc: "INVALID" }).success, false);
    assert.equal(step7BankAccountSchema.safeParse({ ...payload, accountNumber: "123456789999", confirmAccountNumber: "123456789000" }).success, false);
    assert.equal(step7BankAccountSchema.safeParse({ ...payload, accountHolderName: "x".repeat(256) }).success, false);
    assert.equal(step7BankAccountSchema.safeParse({ ...payload, bankName: "x".repeat(256) }).success, false);
    assert.equal(step7BankAccountSchema.safeParse({ ...payload, branchName: null }).success, true, "Branch name is optional");
    assert.equal(step7BankAccountSchema.safeParse({ ...payload, accountType: "SAVINGS" }).success, true);
    assert.equal(step7BankAccountSchema.safeParse({ ...payload, accountType: "FIXED" }).success, false);

    // GET: saved DTO and 404-as-empty behavior; GET is read-only.
    const saved = await getSettlementAccount(reference);
    assert.deepEqual(saved, responseDto);
    failureMode = "not-found";
    assert.equal(await getSettlementAccount(reference), null);
    failureMode = "none";

    // POST creates and PUT replaces/re-verifies using the exact request fields.
    const created = await createSettlementAccount(reference, payload);
    assert.equal(created.verificationStatus, "VERIFIED");
    await updateSettlementAccount(reference, payload);
    const post = requests.find((request) => request.url === API_ENDPOINTS.settlementBank(reference) && request.method?.toLowerCase() === "post");
    const put = requests.find((request) => request.url === API_ENDPOINTS.settlementBank(reference) && request.method?.toLowerCase() === "put");
    assert.ok(post, "POST create route was called");
    assert.ok(put, "PUT full replacement route was called");
    const postBody = typeof post?.data === "string" ? JSON.parse(post.data) : post?.data;
    assert.deepEqual(Object.keys(postBody).sort(), ["accountHolderName", "accountNumber", "accountType", "bankName", "branchName", "confirmAccountNumber", "ifsc"].sort());
    assert.deepEqual(postBody, payload);
    assert.ok(!requests.some((request) => request.url?.includes("verify") || request.method?.toLowerCase() === "delete"), "No separate verification or delete API is called");

    // A submission lock prevents concurrent duplicate provider-triggering saves.
    const guard = createSingleSubmissionGuard();
    delayCreate = true;
    const requestCountBeforeGuard = requests.length;
    const first = guard(() => createSettlementAccount(reference, payload));
    assert.equal(isSettlementSubmissionInFlight(), true);
    const second = guard(() => createSettlementAccount(reference, payload));
    assert.equal(await second, undefined);
    assert.equal((await first)?.verificationStatus, "VERIFIED");
    assert.equal(requests.length - requestCountBeforeGuard, 1);
    assert.equal(isSettlementSubmissionInFlight(), false);
    delayCreate = false;

    // Backend provider errors are surfaced with sensitive account digits redacted.
    for (const mode of ["name-mismatch", "rate-limit", "unavailable"] as const) {
      failureMode = mode;
      let capturedError: unknown;
      try {
        await createSettlementAccount(reference, payload);
      } catch (error) {
        capturedError = error;
      }
      assert.ok(capturedError instanceof AxiosError, `${mode} must be surfaced as a backend error`);
      const safe = safeSettlementErrorMessage(capturedError, accountNumberForTest);
      assert.ok(!safe.includes(accountNumberForTest), "The full account number is never exposed in error text");
      if (mode === "name-mismatch") assert.ok(safe.includes("Beneficiary name mismatch"));
      if (mode === "rate-limit") assert.ok(safe.includes("rate limit"));
      if (mode === "unavailable") assert.ok(safe.includes("unavailable"));
    }
    const nestedApiError = makeAxiosError({} as InternalAxiosRequestConfig, 400, {
      error: { code: "BANK_VERIFICATION_FAILED", message: `Name mismatch for ${accountNumberForTest}` },
    });
    const nestedSafeMessage = safeSettlementErrorMessage(nestedApiError, accountNumberForTest);
    assert.ok(nestedSafeMessage.startsWith("Name mismatch"));
    assert.ok(!nestedSafeMessage.includes(accountNumberForTest));
    failureMode = "none";

    const review = await getSettlementReview(reference);
    assert.equal(isStep7Completed(review), true);
    assert.equal(isStep7CompletionAvailable(review, true), false, "A previously completed review is not presented as complete during a re-verification attempt");
    assert.equal(isStep7CompletionAvailable(review, false), true);
    assert.equal(isStep7Completed({ ...review, currentStep: 8, stepProgress: [{ stepNumber: 7, stepStatus: "IN_PROGRESS" }] }), false, "Completion is not inferred from currentStep");
    assert.equal(isStep7Completed({ ...review, sections: { settlementBank: { ...review.sections.settlementBank!, bankVerificationStatus: "FAILED" } } }), false, "A stale completed progress row cannot override a failed current verification status");
    assert.equal(getStep7VerificationDisplayStatus(false, null, "VERIFIED"), "VERIFIED", "An existing saved account initially displays its backend status");
    assert.equal(getStep7VerificationDisplayStatus(true, "PENDING", "VERIFIED"), "PENDING", "A new verification attempt supersedes the previous VERIFIED status while pending");
    assert.equal(getStep7VerificationDisplayStatus(false, "VERIFIED", "FAILED"), "VERIFIED", "A successful latest response confirms re-verification");
    assert.equal(getStep7VerificationDisplayStatus(false, "FAILED", "VERIFIED"), "FAILED", "A failed latest response cannot preserve the previous VERIFIED state");
    assert.equal(isStep7Completed({ ...review, sections: { settlementBank: { ...review.sections.settlementBank!, bankVerificationStatus: "FAILED" } } }), false, "A failed re-verification does not complete Step 7");
    const safeFormData = toStep7SafeFormData(responseDto);
    assert.equal(safeFormData.accountNumber, "");
    assert.equal(safeFormData.confirmAccountNumber, "");
    assert.equal(safeFormData.accountNumberMasked, "****1098");

    const settlementCalls = requests.filter((request) => request.url === API_ENDPOINTS.settlementBank(reference));
    assert.ok(settlementCalls.every((request) => request.headers.get("Authorization") === `Bearer ${session.accessToken}`), "Requests use the restored onboarding bearer token");
    assert.ok(requests.some((request) => request.url?.includes(API_ENDPOINTS.onboardingRefresh)), "The existing session refresh flow is used");

    // Draft persistence keeps only the backend mask, never raw account data or confirmation.
    const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
    const previousStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    const storage = new Map<string, string>();
    Object.defineProperty(globalThis, "window", { configurable: true, value: {} });
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
      },
    });
    try {
      const formData = structuredClone(DEFAULT_ONBOARDING_FORM_DATA);
      formData.step7.accountNumber = accountNumberForTest;
      formData.step7.confirmAccountNumber = accountNumberForTest;
      formData.step7.accountNumberMasked = responseDto.accountNumberMasked;
      saveDraftToStorage(formData, 7);
      const stored = [...storage.values()][0];
      assert.ok(!stored.includes(accountNumberForTest));
      assert.ok(stored.includes(responseDto.accountNumberMasked));
      const restored = loadDraftFromStorage();
      assert.equal(restored?.formData.step7.accountNumber, "");
      assert.equal(restored?.formData.step7.confirmAccountNumber, "");
      assert.equal(restored?.formData.step7.accountNumberMasked, responseDto.accountNumberMasked);

      const oldDraft = structuredClone(DEFAULT_ONBOARDING_FORM_DATA);
      oldDraft.step7.accountNumber = accountNumberForTest;
      oldDraft.step7.confirmAccountNumber = accountNumberForTest;
      storage.delete("rttmt_onboarding_draft_v1");
      storage.set("rtmt_onboarding_draft_v1", JSON.stringify({ formData: oldDraft, currentStep: 7, lastUpdated: "2026-01-01T00:00:00Z" }));
      const migratedDraft = loadDraftFromStorage();
      assert.equal(migratedDraft?.formData.step7.accountNumber, "");
      assert.ok(![...storage.values()].some((value) => value.includes(accountNumberForTest)));
      assert.equal(storage.has("rtmt_onboarding_draft_v1"), false);

      const oldSubmission = {
        referenceId: "RTTMT-OLD-SUBMISSION",
        submittedAt: "2026-01-01T00:00:00Z",
        formData: oldDraft,
      };
      storage.set("rtmt_onboarding_submission_v1", JSON.stringify(oldSubmission));
      const migratedSubmission = getSubmittedApplication();
      assert.equal(migratedSubmission?.formData.step7.accountNumber, "");
      assert.ok(!storage.get("rttmt_onboarding_submission_v1")?.includes(accountNumberForTest));
      assert.equal(storage.has("rtmt_onboarding_submission_v1"), false);
    } finally {
      if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
      else Reflect.deleteProperty(globalThis, "window");
      if (previousStorage) Object.defineProperty(globalThis, "localStorage", previousStorage);
      else Reflect.deleteProperty(globalThis, "localStorage");
    }

    console.log("Step 7 settlement account API and security tests passed.");
  } finally {
    axiosInstance.defaults.adapter = originalAdapter;
    configureAuthHandlers(null);
    resetAuthSessionStateForTests();
    setApiAccessToken(null);
  }
}

function makeAxiosError(
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown
): AxiosError {
  const response: AxiosResponse = {
    data,
    status,
    statusText: "Error",
    headers: AxiosHeaders.from({ "content-type": "application/json" }),
    config,
  };
  return new AxiosError("Request failed", undefined, config, undefined, response);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
