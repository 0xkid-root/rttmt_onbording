/**
 * Focused tests for onboarding step hydration and progress calculation.
 * Covers:
 * - server DRAFT step hydration
 * - manual navigation protection
 * - backend completion-based progress (5/9 => 56%)
 * - local fallback when review is unavailable
 * - SUBMITTED step behavior guard
 */

import assert from "node:assert/strict";
import {
  clampOnboardingStep,
  resolveWizardProgress,
  shouldHydrateServerStep,
} from "../utils/wizardProgress";

function run() {
  console.log("Starting wizard step/progress tests...");

  // Bug 1: restore server-owned DRAFT step.
  assert.equal(clampOnboardingStep(7), 7);
  assert.equal(clampOnboardingStep(0), 1);
  assert.equal(clampOnboardingStep(99), 9);
  assert.equal(
    shouldHydrateServerStep({
      hasHydratedServerStep: false,
      hasManualNavigation: false,
      lifecycleStatus: "DRAFT",
      reviewCurrentStep: 7,
    }),
    true
  );

  // Manual navigation must win over late review hydration.
  assert.equal(
    shouldHydrateServerStep({
      hasHydratedServerStep: false,
      hasManualNavigation: true,
      lifecycleStatus: "DRAFT",
      reviewCurrentStep: 7,
    }),
    false
  );
  assert.equal(
    shouldHydrateServerStep({
      hasHydratedServerStep: true,
      hasManualNavigation: false,
      lifecycleStatus: "DRAFT",
      reviewCurrentStep: 2,
    }),
    false
  );

  // SUBMITTED keeps existing Step 9 behavior (no DRAFT-step hydration path).
  assert.equal(
    shouldHydrateServerStep({
      hasHydratedServerStep: false,
      hasManualNavigation: false,
      lifecycleStatus: "SUBMITTED",
      reviewCurrentStep: 7,
    }),
    false
  );

  // Bug 2: backend completion is authoritative when review exists.
  const fromReview = resolveWizardProgress({ completedSteps: 5, totalSteps: 9 }, 7, 9);
  assert.deepEqual(fromReview, { completedCount: 5, totalSteps: 9, percentage: 56 });

  // Fallback preserves existing local validation progress when review is missing.
  const fallback = resolveWizardProgress(undefined, 7, 9);
  assert.deepEqual(fallback, { completedCount: 7, totalSteps: 9, percentage: 78 });

  // Guard rails.
  const clamped = resolveWizardProgress({ completedSteps: 99, totalSteps: 9 }, 0, 9);
  assert.deepEqual(clamped, { completedCount: 9, totalSteps: 9, percentage: 100 });

  console.log("Wizard step/progress tests passed.");
}

run();
