/**
 * Shared readiness gates for protected Step 2+ requests.
 *
 * The onboarding reference and access token are restored asynchronously on
 * application start. React Query hooks must stay disabled until that
 * restoration has finished so no protected request runs against a half-restored
 * session.
 */

export function canRunProtectedOnboardingQuery(
  sessionRestored: boolean,
  accessToken: string | null
): boolean {
  return sessionRestored && Boolean(accessToken);
}

export function canRunReferenceOnboardingQuery(
  sessionRestored: boolean,
  accessToken: string | null,
  onboardingReference: string | null
): boolean {
  return (
    canRunProtectedOnboardingQuery(sessionRestored, accessToken) &&
    Boolean(onboardingReference)
  );
}
