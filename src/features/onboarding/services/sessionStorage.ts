/**
 * Persistence for the non-secret onboarding session identity.
 *
 * The onboarding reference is issued by `POST /api/v1/onboarding/applications`
 * and is required by every Step 2+ request. It lives in Redux at runtime, so a
 * full page reload would otherwise lose it. This record keeps the reference and
 * progress across reloads without ever storing the access/refresh tokens.
 *
 * The record is separate from the form draft stored in `storageService.ts`.
 */

export const ONBOARDING_SESSION_STORAGE_KEY = "rttmt_onboarding_session_v1";

export interface StoredOnboardingSession {
  merchantId: number;
  onboardingReference: string;
  idempotencyKey: string | null;
  currentStage: number;
  currentStep: number;
  lastUpdated: string;
}

export type OnboardingSessionInput = Omit<StoredOnboardingSession, "lastUpdated">;

function getLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isStoredOnboardingSession(value: unknown): value is StoredOnboardingSession {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.merchantId === "number" &&
    typeof candidate.onboardingReference === "string" &&
    candidate.onboardingReference.trim().length > 0 &&
    typeof candidate.currentStage === "number" &&
    typeof candidate.currentStep === "number" &&
    typeof candidate.lastUpdated === "string" &&
    (candidate.idempotencyKey === null ||
      typeof candidate.idempotencyKey === "string")
  );
}

export function loadOnboardingSessionFromStorage(): StoredOnboardingSession | null {
  const storage = getLocalStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(ONBOARDING_SESSION_STORAGE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!isStoredOnboardingSession(parsed)) {
      storage.removeItem(ONBOARDING_SESSION_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch (err) {
    console.warn("Failed to load onboarding session from localStorage:", err);
    return null;
  }
}

/**
 * Persists the onboarding session identity. Called only after a successful
 * `POST /api/v1/onboarding/applications` response.
 */
export function saveOnboardingSessionToStorage(
  session: OnboardingSessionInput
): StoredOnboardingSession | null {
  const storage = getLocalStorage();
  if (!storage) return null;

  const payload: StoredOnboardingSession = {
    ...session,
    lastUpdated: new Date().toISOString(),
  };

  try {
    storage.setItem(
      ONBOARDING_SESSION_STORAGE_KEY,
      JSON.stringify(payload)
    );
    return payload;
  } catch (err) {
    console.warn("Failed to save onboarding session to localStorage:", err);
    return null;
  }
}

/**
 * Persists the identity returned by a successful Step 1 application creation.
 * Called from `useCreateOnboardingApplication.onSuccess`; no record is written
 * until the backend has issued the reference.
 */
export function persistCreatedOnboardingApplication(input: {
  merchantId: number | null;
  onboardingReference: string;
  idempotencyKey: string | null;
  currentStage: number;
  currentStep: number;
}): StoredOnboardingSession | null {
  if (input.merchantId == null) return null;

  return saveOnboardingSessionToStorage({
    merchantId: input.merchantId,
    onboardingReference: input.onboardingReference,
    idempotencyKey: input.idempotencyKey,
    currentStage: input.currentStage,
    currentStep: input.currentStep,
  });
}

/**
 * Updates only the progress fields, preserving the original reference,
 * merchant id and idempotency key. Never creates a record that does not exist.
 */
export function updateStoredOnboardingProgress(
  currentStage: number,
  currentStep: number
): void {
  const existing = loadOnboardingSessionFromStorage();
  if (!existing) return;

  saveOnboardingSessionToStorage({
    merchantId: existing.merchantId,
    onboardingReference: existing.onboardingReference,
    idempotencyKey: existing.idempotencyKey,
    currentStage,
    currentStep,
  });
}

export function clearOnboardingSessionFromStorage(): void {
  const storage = getLocalStorage();
  if (!storage) return;

  try {
    storage.removeItem(ONBOARDING_SESSION_STORAGE_KEY);
  } catch (err) {
    console.warn("Failed to clear onboarding session from localStorage:", err);
  }
}

/**
 * Returns the stored session only when it belongs to the authenticated
 * merchant. A record from a different merchant is discarded so one merchant can
 * never inherit another merchant's onboarding reference.
 */
export function resolveStoredOnboardingSession(
  merchantId: number
): StoredOnboardingSession | null {
  const stored = loadOnboardingSessionFromStorage();
  if (!stored) return null;

  if (stored.merchantId !== merchantId) {
    clearOnboardingSessionFromStorage();
    return null;
  }

  return stored;
}
