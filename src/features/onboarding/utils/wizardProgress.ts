export interface ReviewCompletionProgress {
  completedSteps?: number;
  totalSteps?: number;
}

export function clampOnboardingStep(step: number): number {
  if (!Number.isFinite(step)) return 1;
  return Math.min(9, Math.max(1, Math.round(step)));
}

export function resolveWizardProgress(
  reviewCompletion: ReviewCompletionProgress | undefined,
  fallbackCompletedSteps: number,
  fallbackTotalSteps = 9
): { completedCount: number; totalSteps: number; percentage: number } {
  const totalSteps =
    typeof reviewCompletion?.totalSteps === "number" && reviewCompletion.totalSteps > 0
      ? reviewCompletion.totalSteps
      : fallbackTotalSteps;

  const completedCount =
    typeof reviewCompletion?.completedSteps === "number"
      ? Math.min(Math.max(reviewCompletion.completedSteps, 0), totalSteps)
      : Math.min(Math.max(fallbackCompletedSteps, 0), totalSteps);

  return {
    completedCount,
    totalSteps,
    percentage: Math.round((completedCount / totalSteps) * 100),
  };
}

export function shouldHydrateServerStep(input: {
  hasHydratedServerStep: boolean;
  hasManualNavigation: boolean;
  lifecycleStatus?: string;
  reviewCurrentStep?: number;
}): boolean {
  if (input.hasHydratedServerStep || input.hasManualNavigation) return false;
  if (input.lifecycleStatus === "SUBMITTED") return false;
  return typeof input.reviewCurrentStep === "number" && Number.isFinite(input.reviewCurrentStep);
}
