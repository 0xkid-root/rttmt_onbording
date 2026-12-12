import {
  configureAuthHandlers,
  restoreOnboardingSession,
} from "@/api/axiosInstance";
import { store } from "@/store";
import { clearAuth, setOnboardingToken } from "./slices/authSlice";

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
