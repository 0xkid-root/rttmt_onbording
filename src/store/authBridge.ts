import {
  configureAuthHandlers,
  restoreOnboardingSession,
} from "@/api/axiosInstance";
import { store } from "@/store";
import {
  clearOnboardingSessionFromStorage,
  resolveStoredOnboardingSession,
} from "@/features/onboarding/services/sessionStorage";
import { clearAuth, setOnboardingToken } from "./slices/authSlice";
import {
  applyRestoredOnboardingSession,
  clearOnboardingSession,
  markOnboardingSessionResolved,
} from "./slices/onboardingSlice";

let initialized = false;

/**
 * Connects the Axios refresh flow to the existing Redux auth slice without
 * letting the HTTP layer import the store directly.
 */
export function initializeAuthBridge(): void {
  if (initialized) return;
  initialized = true;

  configureAuthHandlers({
    onTokenRefreshed: (session) => {
      store.dispatch(
        setOnboardingToken({
          merchantId: session.merchantId,
          accessToken: session.accessToken,
          tokenType: session.tokenType,
          expiresAt: session.expiresAt,
          authority: session.authority,
        })
      );
    },
    onRefreshFailed: () => {
      // clearAuth also clears the in-memory Axios access token.
      store.dispatch(clearAuth());
    },
    onSessionRestored: (session) => {
      if (!session) {
        // No valid refresh cookie: nothing to restore, but stop gating requests.
        store.dispatch(markOnboardingSessionResolved());
        return;
      }

      // Never hydrate a reference owned by a different merchant.
      const restored = resolveStoredOnboardingSession(session.merchantId);
      if (!restored) {
        store.dispatch(markOnboardingSessionResolved());
        return;
      }

      store.dispatch(
        applyRestoredOnboardingSession({
          onboardingReference: restored.onboardingReference,
          idempotencyKey: restored.idempotencyKey,
          currentStage: restored.currentStage,
          currentStep: restored.currentStep,
        })
      );
    },
  });
}

/**
 * Performs the single application-start session restoration call. All other
 * protected requests wait for this promise through the Axios interceptor.
 */
export function bootstrapAuthSession(): Promise<boolean> {
  initializeAuthBridge();
  return restoreOnboardingSession();
}

/**
 * Waits for the application-start restoration and returns the reference that
 * is now active in Redux. Step 2+ mutations call this before reading the
 * reference so they never run against a session that is still restoring.
 */
export function ensureOnboardingSessionReady(): Promise<string | null> {
  initializeAuthBridge();
  return restoreOnboardingSession().then(
    () => store.getState().onboarding.onboardingReference
  );
}

/**
 * Shared logout cleanup: removes the persisted onboarding identity and the
 * in-memory reference so the next merchant cannot inherit it.
 */
export function clearOnboardingSessionState(): void {
  clearOnboardingSessionFromStorage();
  store.dispatch(clearOnboardingSession());
}
