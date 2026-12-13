import assert from "node:assert/strict";
import {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import {
  axiosInstance,
  getApiAccessToken,
  resetAuthSessionStateForTests,
  setApiAccessToken,
} from "../../../api/axiosInstance";
import { API_ENDPOINTS } from "../../../api/endpoints";
import { store } from "@/store";
import {
  bootstrapAuthSession,
  clearOnboardingSessionState,
  ensureOnboardingSessionReady,
} from "@/store/authBridge";
import { clearAuth, setOnboardingToken } from "@/store/slices/authSlice";
import {
  applyRestoredOnboardingSession,
  markOnboardingSessionResolved,
  resetOnboardingState,
  setOnboardingReference,
} from "@/store/slices/onboardingSlice";
import {
  ONBOARDING_SESSION_STORAGE_KEY,
  loadOnboardingSessionFromStorage,
  persistCreatedOnboardingApplication,
  resolveStoredOnboardingSession,
  updateStoredOnboardingProgress,
} from "../services/sessionStorage";
import {
  canRunProtectedOnboardingQuery,
  canRunReferenceOnboardingQuery,
} from "../services/sessionReadiness";
import { saveCompanyDetails } from "../company-details/services/companyDetailsService";
import { saveBusinessAddress } from "../business-address/services/businessAddressService";
import { sendEmailOtp } from "../account-verification/services/accountVerificationService";
import type { OnboardingTokenResponse } from "../account-verification/types";

console.log("🚀 Starting RTTMT onboarding session persistence test suite...\n");

// The storage helpers use `window.localStorage`, so provide an in-memory shim
// for the Node test runner.
function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    get length(): number {
      return data.size;
    },
    clear(): void {
      data.clear();
    },
    getItem(key: string): string | null {
      return data.has(key) ? (data.get(key) as string) : null;
    },
    key(index: number): string | null {
      return Array.from(data.keys())[index] ?? null;
    },
    removeItem(key: string): void {
      data.delete(key);
    },
    setItem(key: string, value: string): void {
      data.set(key, String(value));
    },
  };
}

const memoryStorage = createMemoryStorage();
Object.defineProperty(globalThis, "window", {
  configurable: true,
  value: { localStorage: memoryStorage },
});

const MERCHANT_ID = 42;
const OTHER_MERCHANT_ID = 99;
const REFERENCE = "RTTMT-ONB-42";
const IDEMPOTENCY_KEY = "idem-key-42";

const refreshedSession: OnboardingTokenResponse = {
  merchantId: MERCHANT_ID,
  accessToken: "fresh-access-token",
  tokenType: "Bearer",
  expiresAt: "2026-12-12T00:00:00Z",
  expiresInSeconds: 900,
  authority: "ONBOARDING",
};

function makeResponse<T>(
  config: InternalAxiosRequestConfig,
  status: number,
  data: T
): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: status < 300 ? "OK" : "Unauthorized",
    headers: {},
    config,
  };
}

function unauthorized(config: InternalAxiosRequestConfig): Promise<never> {
  return Promise.reject(
    new AxiosError(
      "Unauthorized",
      "ERR_BAD_REQUEST",
      config,
      undefined,
      makeResponse(config, 401, {
        success: false,
        message: "Unauthorized",
        error: "UNAUTHORIZED",
      })
    )
  );
}

function isRefreshRequest(config: InternalAxiosRequestConfig): boolean {
  return Boolean(config.url?.includes(API_ENDPOINTS.onboardingRefresh));
}

function resetTestState(): void {
  resetAuthSessionStateForTests();
  memoryStorage.clear();
  store.dispatch(clearAuth());
  store.dispatch(resetOnboardingState());
}

function persistReference(
  merchantId: number,
  currentStage = 3,
  currentStep = 4
): void {
  persistCreatedOnboardingApplication({
    merchantId,
    onboardingReference: REFERENCE,
    idempotencyKey: IDEMPOTENCY_KEY,
    currentStage,
    currentStep,
  });
}

async function main() {
  // Test 1: Step 1 application creation persists the non-secret identity.
  console.log("▶ Test 1: Step 1 creation persists the onboarding reference");
  resetTestState();
  const saved = persistCreatedOnboardingApplication({
    merchantId: MERCHANT_ID,
    onboardingReference: REFERENCE,
    idempotencyKey: IDEMPOTENCY_KEY,
    currentStage: 1,
    currentStep: 2,
  });
  assert.ok(saved, "A created application must produce a stored session");
  const stored = loadOnboardingSessionFromStorage();
  assert.equal(stored?.onboardingReference, REFERENCE);
  assert.equal(stored?.merchantId, MERCHANT_ID);
  assert.equal(stored?.idempotencyKey, IDEMPOTENCY_KEY);
  assert.equal(stored?.currentStage, 1);
  assert.equal(stored?.currentStep, 2);
  assert.ok(stored?.lastUpdated, "The stored record must carry lastUpdated");
  const rawRecord = memoryStorage.getItem(ONBOARDING_SESSION_STORAGE_KEY) ?? "";
  assert.equal(
    rawRecord.includes("accessToken"),
    false,
    "The persisted session must never contain an access token"
  );
  assert.equal(
    rawRecord.includes("refreshToken"),
    false,
    "The persisted session must never contain a refresh token"
  );
  console.log("   ✓ Reference, merchant, idempotency key and progress persisted\n");

  // Test 2: Progress updates never replace the original reference.
  console.log("▶ Test 2: Progress updates preserve the original reference");
  updateStoredOnboardingProgress(2, 3);
  const progressed = loadOnboardingSessionFromStorage();
  assert.equal(progressed?.onboardingReference, REFERENCE);
  assert.equal(progressed?.idempotencyKey, IDEMPOTENCY_KEY);
  assert.equal(progressed?.currentStage, 2);
  assert.equal(progressed?.currentStep, 3);
  console.log("   ✓ Reference and idempotency key preserved during navigation\n");

  // Test 3: Reload + successful refresh restores the reference.
  console.log("▶ Test 3: Reload restores the reference after a successful refresh");
  resetTestState();
  persistReference(MERCHANT_ID);
  let refreshCalls = 0;
  axiosInstance.defaults.adapter = (async (config) => {
    if (isRefreshRequest(config)) {
      refreshCalls += 1;
      return makeResponse(config, 200, {
        success: true,
        data: refreshedSession,
      });
    }
    return unauthorized(config);
  }) satisfies AxiosAdapter;

  assert.equal(
    store.getState().onboarding.sessionRestored,
    false,
    "A fresh process starts with restoration pending"
  );
  assert.equal(await bootstrapAuthSession(), true);
  assert.equal(refreshCalls, 1, "Bootstrap must refresh exactly once");
  assert.equal(getApiAccessToken(), refreshedSession.accessToken);
  assert.equal(store.getState().auth.merchantId, MERCHANT_ID);
  assert.equal(
    store.getState().onboarding.onboardingReference,
    REFERENCE,
    "The persisted reference must be restored into Redux"
  );
  assert.equal(store.getState().onboarding.currentStage, 3);
  assert.equal(store.getState().onboarding.currentStep, 4);
  assert.equal(store.getState().onboarding.sessionRestored, true);
  console.log("   ✓ Reference and progress restored before requests proceed\n");

  // Test 4: Matching merchant restores; mismatched merchant does not.
  console.log("▶ Test 4: A different merchant never inherits the session");
  resetTestState();
  persistReference(OTHER_MERCHANT_ID);
  axiosInstance.defaults.adapter = (async (config) => {
    if (isRefreshRequest(config)) {
      return makeResponse(config, 200, {
        success: true,
        data: refreshedSession,
      });
    }
    return unauthorized(config);
  }) satisfies AxiosAdapter;

  assert.equal(await bootstrapAuthSession(), true);
  assert.equal(store.getState().auth.merchantId, MERCHANT_ID);
  assert.equal(
    store.getState().onboarding.onboardingReference,
    null,
    "A reference owned by another merchant must not be restored"
  );
  assert.equal(store.getState().onboarding.sessionRestored, true);
  assert.equal(
    loadOnboardingSessionFromStorage(),
    null,
    "The mismatched record must be discarded from storage"
  );
  assert.equal(
    resolveStoredOnboardingSession(MERCHANT_ID),
    null,
    "Resolution by the authenticated merchant must return nothing"
  );
  console.log("   ✓ Mismatched record cleared, no cross-merchant inheritance\n");

  // Test 5: Token expiry + refresh keeps the restored reference intact.
  console.log("▶ Test 5: Expired token refresh preserves the reference");
  resetTestState();
  persistReference(MERCHANT_ID);
  axiosInstance.defaults.adapter = (async (config) => {
    if (isRefreshRequest(config)) {
      return makeResponse(config, 200, {
        success: true,
        data: refreshedSession,
      });
    }
    return unauthorized(config);
  }) satisfies AxiosAdapter;
  await bootstrapAuthSession();

  const protectedUrl = API_ENDPOINTS.companyDetails(REFERENCE);
  let protectedAttempts = 0;
  let rotatedRefreshCalls = 0;
  axiosInstance.defaults.adapter = (async (config) => {
    if (isRefreshRequest(config)) {
      rotatedRefreshCalls += 1;
      return makeResponse(config, 200, {
        success: true,
        data: { ...refreshedSession, accessToken: "rotated-access-token" },
      });
    }
    if (config.url === protectedUrl) {
      protectedAttempts += 1;
      if (protectedAttempts === 1) return unauthorized(config);
      return makeResponse(config, 200, {
        success: true,
        data: { onboardingReference: REFERENCE, completed: true },
      });
    }
    return unauthorized(config);
  }) satisfies AxiosAdapter;

  setApiAccessToken("expired-access-token");
  const retried = await axiosInstance.get(protectedUrl);
  assert.equal(retried.status, 200);
  assert.equal(protectedAttempts, 2, "The request is retried once after refresh");
  assert.equal(rotatedRefreshCalls, 1);
  assert.equal(getApiAccessToken(), "rotated-access-token");
  assert.equal(
    store.getState().onboarding.onboardingReference,
    REFERENCE,
    "Refreshing the access token must not clear the onboarding reference"
  );
  assert.equal(loadOnboardingSessionFromStorage()?.onboardingReference, REFERENCE);
  console.log("   ✓ Reference survives token rotation\n");

  // Test 6: Step 3 saves once the session is restored.
  console.log("▶ Test 6: Step 3 save uses the restored reference");
  resetTestState();
  persistReference(MERCHANT_ID);
  axiosInstance.defaults.adapter = (async (config) => {
    if (isRefreshRequest(config)) {
      return makeResponse(config, 200, {
        success: true,
        data: refreshedSession,
      });
    }
    return unauthorized(config);
  }) satisfies AxiosAdapter;
  await bootstrapAuthSession();

  assert.equal(await ensureOnboardingSessionReady(), REFERENCE);
  let companyDetailsUrl = "";
  axiosInstance.defaults.adapter = (async (config) => {
    companyDetailsUrl = config.url ?? "";
    return makeResponse(config, 200, {
      success: true,
      data: {
        onboardingReference: REFERENCE,
        entityType: "PRIVATE_LIMITED",
        completed: true,
      },
    });
  }) satisfies AxiosAdapter;

  const companyDetails = await saveCompanyDetails(REFERENCE, {
    entityType: "PRIVATE_LIMITED",
    cinNumber: "U62013MH2021PTC362311",
    legalEntityName: "AT MOON VENTURES PRIVATE LIMITED",
    incorporationDate: "2021-06-17",
    companyPan: "AAVCA3496N",
    gstin: "09AAVCA3496N1ZM",
  });
  assert.equal(companyDetails.completed, true);
  assert.equal(companyDetailsUrl, API_ENDPOINTS.companyDetails(REFERENCE));
  console.log("   ✓ Step 3 PUT reached the reference-scoped endpoint\n");

  // Test 7: Step 4 saves once the session is restored.
  console.log("▶ Test 7: Step 4 save uses the restored reference");
  let businessAddressUrl = "";
  axiosInstance.defaults.adapter = (async (config) => {
    businessAddressUrl = config.url ?? "";
    return makeResponse(config, 200, {
      success: true,
      data: {
        onboardingReference: REFERENCE,
        registeredAddress: {
          line1: "Office Address",
          line2: "",
          landmark: "",
          city: "Mumbai",
          state: "Maharashtra",
          postalCode: "400069",
        },
        operatingAddress: null,
        isOperatingAddressSame: true,
        completed: true,
      },
    });
  }) satisfies AxiosAdapter;

  const address = await saveBusinessAddress(REFERENCE, {
    registeredAddress: {
      line1: "Office Address",
      line2: "",
      landmark: "",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400069",
    },
    operatingAddress: null,
    isOperatingAddressSame: true,
  });
  assert.equal(address.completed, true);
  assert.equal(businessAddressUrl, API_ENDPOINTS.businessAddress(REFERENCE));
  console.log("   ✓ Step 4 PUT reached the reference-scoped endpoint\n");

  // Test 8: Protected queries stay disabled until restoration finishes.
  console.log("▶ Test 8: Queries stay disabled before restoration");
  resetTestState();
  store.dispatch(
    setOnboardingToken({
      merchantId: MERCHANT_ID,
      accessToken: "token-before-restore",
      tokenType: "Bearer",
      expiresAt: "2026-12-12T00:00:00Z",
      authority: "ONBOARDING",
    })
  );
  store.dispatch(setOnboardingReference(REFERENCE));

  const pending = store.getState();
  assert.equal(
    pending.onboarding.sessionRestored,
    false,
    "Restoration is still pending"
  );
  assert.equal(
    canRunProtectedOnboardingQuery(
      pending.onboarding.sessionRestored,
      pending.auth.accessToken
    ),
    false,
    "A protected query must not run while restoration is pending"
  );
  assert.equal(
    canRunReferenceOnboardingQuery(
      pending.onboarding.sessionRestored,
      pending.auth.accessToken,
      pending.onboarding.onboardingReference
    ),
    false,
    "A reference query must not run while restoration is pending"
  );

  store.dispatch(markOnboardingSessionResolved());
  const readyState = store.getState();
  assert.equal(
    canRunReferenceOnboardingQuery(
      readyState.onboarding.sessionRestored,
      readyState.auth.accessToken,
      readyState.onboarding.onboardingReference
    ),
    true,
    "Queries are allowed once restoration is complete"
  );
  console.log("   ✓ Disabled during restoration, enabled afterwards\n");

  // Test 9: Explicit logout clears the persisted session.
  console.log("▶ Test 9: Logout clears persisted and in-memory onboarding state");
  resetTestState();
  persistReference(MERCHANT_ID);
  store.dispatch(
    applyRestoredOnboardingSession({
      onboardingReference: REFERENCE,
      idempotencyKey: IDEMPOTENCY_KEY,
      currentStage: 3,
      currentStep: 4,
    })
  );
  assert.ok(loadOnboardingSessionFromStorage(), "Precondition: session stored");

  clearOnboardingSessionState();
  store.dispatch(clearAuth());
  assert.equal(
    loadOnboardingSessionFromStorage(),
    null,
    "Logout must remove the persisted onboarding session"
  );
  assert.equal(store.getState().onboarding.onboardingReference, null);
  assert.equal(store.getState().onboarding.idempotencyKey, null);
  assert.equal(store.getState().onboarding.sessionRestored, true);
  assert.equal(store.getState().auth.accessToken, null);
  console.log("   ✓ Persisted and in-memory identity cleared\n");

  // Test 10: OTP verification flow is unchanged and does not persist a session.
  console.log("▶ Test 10: OTP verification flow remains unchanged");
  resetTestState();
  let otpUrl = "";
  let otpPayload: unknown;
  axiosInstance.defaults.adapter = (async (config) => {
    otpUrl = config.url ?? "";
    otpPayload = config.data;
    return makeResponse(config, 200, {
      success: true,
      data: {
        message: "Email OTP sent successfully.",
        expiresInSeconds: 120,
        resendCooldownSeconds: 30,
        verificationSession: "verification-session",
        sessionExpiresAt: "2026-12-12T00:10:00Z",
        sessionExpiresInSeconds: 600,
      },
    });
  }) satisfies AxiosAdapter;

  const otpResponse = await sendEmailOtp("merchant@example.com");
  assert.equal(otpResponse.verificationSession, "verification-session");
  assert.equal(otpUrl, API_ENDPOINTS.onboardingEmailOtpSend);
  assert.deepEqual(JSON.parse(String(otpPayload)), {
    email: "merchant@example.com",
  });
  assert.equal(
    loadOnboardingSessionFromStorage(),
    null,
    "OTP verification must not create an onboarding session"
  );
  console.log("   ✓ Email OTP endpoint and payload unchanged\n");

  console.log("✅ Onboarding session persistence test suite passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
