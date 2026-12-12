import assert from "node:assert";
import {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import {
  axiosInstance,
  configureAuthHandlers,
  getApiAccessToken,
  isRefreshExemptEndpoint,
  refreshOnboardingSession,
  restoreOnboardingSession,
  setApiAccessToken,
} from "../../../api/axiosInstance";
import { API_ENDPOINTS } from "../../../api/endpoints";
import type { OnboardingTokenResponse } from "../account-verification/types";

console.log("🚀 Starting RTTMT onboarding auth refresh test suite...\n");

const refreshUrl = API_ENDPOINTS.onboardingRefresh;
const session: OnboardingTokenResponse = {
  merchantId: 42,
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
  return Boolean(config.url?.includes(refreshUrl));
}

async function main() {
// Test 1: refresh-exempt endpoint classification
console.log("▶ Test 1: Refresh-exempt endpoint classification");
assert.strictEqual(isRefreshExemptEndpoint(API_ENDPOINTS.onboardingEmailOtpSend), true);
assert.strictEqual(isRefreshExemptEndpoint(API_ENDPOINTS.onboardingEmailOtpVerify), true);
assert.strictEqual(isRefreshExemptEndpoint(API_ENDPOINTS.onboardingMobileOtpSend), true);
assert.strictEqual(isRefreshExemptEndpoint(API_ENDPOINTS.onboardingMobileOtpVerify), true);
assert.strictEqual(isRefreshExemptEndpoint(API_ENDPOINTS.onboardingToken), true);
assert.strictEqual(isRefreshExemptEndpoint(API_ENDPOINTS.onboardingRefresh), true);
assert.strictEqual(isRefreshExemptEndpoint(API_ENDPOINTS.onboardingLogout), true);
assert.strictEqual(isRefreshExemptEndpoint(API_ENDPOINTS.onboardingApplications), false);
assert.strictEqual(isRefreshExemptEndpoint("/api/v1/onboarding/ABC/business-profile"), false);
console.log("   ✓ Only public OTP/token/refresh/logout endpoints skip refresh\n");

// Shared auth handler counters
let refreshedCount = 0;
let refreshFailedCount = 0;
configureAuthHandlers({
  onTokenRefreshed: () => {
    refreshedCount += 1;
  },
  onRefreshFailed: () => {
    refreshFailedCount += 1;
  },
});

// Test 2: application-start restoration fails silently when the cookie is absent
console.log("▶ Test 2: App-start restoration is a single silent call");
let restoreRefreshCalls = 0;
axiosInstance.defaults.adapter = (async (config) => {
  if (isRefreshRequest(config)) {
    restoreRefreshCalls += 1;
    return unauthorized(config);
  }
  return unauthorized(config);
}) satisfies AxiosAdapter;

refreshFailedCount = 0;
assert.strictEqual(await restoreOnboardingSession(), false);
assert.strictEqual(await restoreOnboardingSession(), false);
assert.strictEqual(restoreRefreshCalls, 1, "Restoration must call refresh exactly once");
assert.strictEqual(refreshFailedCount, 1, "Failed restoration clears auth exactly once");
assert.strictEqual(getApiAccessToken(), null);
console.log("   ✓ One restoration request, auth cleared once\n");

// Test 3: protected 401 triggers refresh and retries exactly once with the new token
console.log("▶ Test 3: Protected 401 refreshes and retries once");
const protectedUrl = "/api/v1/onboarding/REF/business-profile";
let protectedAttempts = 0;
let refreshCalls = 0;
let refreshCredentials: boolean | undefined;
let protectedCredentials: boolean | undefined;
const retryAuthHeaders: string[] = [];

axiosInstance.defaults.adapter = (async (config) => {
  if (isRefreshRequest(config)) {
    refreshCalls += 1;
    refreshCredentials = config.withCredentials;
    return makeResponse(config, 200, { success: true, data: session });
  }
  if (config.url?.includes(protectedUrl)) {
    protectedAttempts += 1;
    protectedCredentials = config.withCredentials;
    retryAuthHeaders.push(String(config.headers?.Authorization ?? ""));
    if (protectedAttempts === 1) return unauthorized(config);
    return makeResponse(config, 200, { success: true, data: { ok: true } });
  }
  return unauthorized(config);
}) satisfies AxiosAdapter;

setApiAccessToken("stale-access-token");
refreshedCount = 0;
refreshFailedCount = 0;

const retried = await axiosInstance.get(protectedUrl);
assert.strictEqual(retried.status, 200);
assert.strictEqual(protectedAttempts, 2, "Original request must be retried exactly once");
assert.strictEqual(refreshCalls, 1, "Exactly one refresh call");
assert.strictEqual(refreshedCount, 1, "Redux bridge notified once");
assert.strictEqual(refreshFailedCount, 0);
assert.strictEqual(getApiAccessToken(), session.accessToken);
assert.strictEqual(
  retryAuthHeaders[0],
  "Bearer stale-access-token",
  "Original request must carry the current access token"
);
assert.strictEqual(
  retryAuthHeaders[1],
  `Bearer ${session.accessToken}`,
  "Retried request must use the refreshed token"
);
assert.strictEqual(refreshCredentials, true, "Refresh request must send the HttpOnly cookie");
assert.strictEqual(
  protectedCredentials,
  false,
  "Protected APIs must not use credentialed CORS (backend policy does not allow it)"
);
console.log("   ✓ Refresh once, retry once, new Bearer token attached\n");

// Test 4: concurrent 401s share one in-flight refresh
console.log("▶ Test 4: Concurrent 401s share a single refresh (single-flight)");
let concurrentRefreshCalls = 0;
let releaseRefresh!: () => void;
const refreshGate = new Promise<void>((resolve) => {
  releaseRefresh = resolve;
});
const concurrentAttempts: Record<string, number> = { "/api/protected/a": 0, "/api/protected/b": 0 };

axiosInstance.defaults.adapter = (async (config) => {
  if (isRefreshRequest(config)) {
    concurrentRefreshCalls += 1;
    await refreshGate;
    return makeResponse(config, 200, { success: true, data: session });
  }
  const url = config.url ?? "";
  if (url in concurrentAttempts) {
    concurrentAttempts[url] += 1;
    if (concurrentAttempts[url] === 1) return unauthorized(config);
    return makeResponse(config, 200, { success: true, data: { url } });
  }
  return unauthorized(config);
}) satisfies AxiosAdapter;

setApiAccessToken("expired-access-token");
refreshedCount = 0;
const first = axiosInstance.get("/api/protected/a");
const second = axiosInstance.get("/api/protected/b");

// Wait until the first refresh request is in flight (it is blocked by the gate).
while (concurrentRefreshCalls === 0) {
  await new Promise((resolve) => setTimeout(resolve, 0));
}
// Give the second queued 401 time to join the same in-flight refresh.
await new Promise((resolve) => setTimeout(resolve, 25));
releaseRefresh();

const [firstResult, secondResult] = await Promise.all([first, second]);
assert.strictEqual(firstResult.status, 200);
assert.strictEqual(secondResult.status, 200);
assert.strictEqual(concurrentRefreshCalls, 1, "Both 401s must share one refresh request");
assert.strictEqual(concurrentAttempts["/api/protected/a"], 2);
assert.strictEqual(concurrentAttempts["/api/protected/b"], 2);
assert.strictEqual(refreshedCount, 1, "Single refresh notifies the bridge once");
console.log("   ✓ One refresh request served both queued retries\n");

// Test 5: refresh failure rejects all queued requests and clears auth once
console.log("▶ Test 5: Refresh failure rejects queued requests and clears auth once");
let failingRefreshCalls = 0;
const failingAttempts: Record<string, number> = { "/api/protected/c": 0, "/api/protected/d": 0 };

axiosInstance.defaults.adapter = (async (config) => {
  if (isRefreshRequest(config)) {
    failingRefreshCalls += 1;
    await new Promise((resolve) => setTimeout(resolve, 25));
    return unauthorized(config);
  }
  const url = config.url ?? "";
  if (url in failingAttempts) {
    failingAttempts[url] += 1;
    return unauthorized(config);
  }
  return unauthorized(config);
}) satisfies AxiosAdapter;

setApiAccessToken("expired-access-token");
refreshFailedCount = 0;

const results = await Promise.allSettled([
  axiosInstance.get("/api/protected/c"),
  axiosInstance.get("/api/protected/d"),
]);
assert.strictEqual(results[0].status, "rejected");
assert.strictEqual(results[1].status, "rejected");
assert.strictEqual(failingRefreshCalls, 1, "Queued 401s share one failing refresh");
assert.strictEqual(refreshFailedCount, 1, "Auth state is cleared once, not per request");
assert.strictEqual(getApiAccessToken(), null);
console.log("   ✓ Queued requests rejected, auth cleared once\n");

// Test 6: 401 from an exempt endpoint never refreshes
console.log("▶ Test 6: 401 from exempt endpoints never refreshes");
let exemptRefreshCalls = 0;
let tokenCredentials: boolean | undefined;
let otpCredentials: boolean | undefined;
let tokenAuthHeader: unknown;
let otpAuthHeader: unknown;
axiosInstance.defaults.adapter = (async (config) => {
  if (isRefreshRequest(config)) {
    exemptRefreshCalls += 1;
    return makeResponse(config, 200, { success: true, data: session });
  }
  if (config.url?.includes(API_ENDPOINTS.onboardingToken)) {
    tokenCredentials = config.withCredentials;
    tokenAuthHeader = config.headers?.Authorization;
  } else {
    otpCredentials = config.withCredentials;
    otpAuthHeader = config.headers?.Authorization;
  }
  return unauthorized(config);
}) satisfies AxiosAdapter;

setApiAccessToken("existing-access-token");
const exemptResults = await Promise.allSettled([
  axiosInstance.post(API_ENDPOINTS.onboardingToken, {}),
  axiosInstance.post(API_ENDPOINTS.onboardingEmailOtpVerify, {}),
  axiosInstance.post(API_ENDPOINTS.onboardingMobileOtpSend, {}),
]);
for (const result of exemptResults) {
  assert.strictEqual(result.status, "rejected");
}
assert.strictEqual(exemptRefreshCalls, 0, "Exempt endpoint 401s must not trigger refresh");
assert.strictEqual(tokenCredentials, true, "Token issuance must send/receive the refresh cookie");
assert.strictEqual(otpCredentials, false, "OTP endpoints must not use credentialed CORS");
assert.strictEqual(tokenAuthHeader, undefined, "Token issuance must not receive a stale Bearer token");
assert.strictEqual(otpAuthHeader, undefined, "OTP endpoints must not receive a stale Bearer token");
setApiAccessToken(null);
console.log("   ✓ No refresh for OTP/token 401s\n");

// Extra guard: the public refresh function also rejects without retrying itself
console.log("▶ Test 7: Direct refresh failure rejects without recursion");
let directRefreshCalls = 0;
axiosInstance.defaults.adapter = (async (config) => {
  if (isRefreshRequest(config)) {
    directRefreshCalls += 1;
    return unauthorized(config);
  }
  return unauthorized(config);
}) satisfies AxiosAdapter;

await assert.rejects(() => refreshOnboardingSession());
assert.strictEqual(directRefreshCalls, 1, "Refresh endpoint must not trigger its own refresh");
console.log("   ✓ Direct refresh failure is terminal\n");

console.log("✅ Auth refresh test suite passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
