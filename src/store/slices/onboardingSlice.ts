import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface OnboardingState {
  onboardingReference: string | null;
  currentStage: number;
  currentStep: number;
  progress: number;
  applicationReference: string | null;
  idempotencyKey: string | null;
  /**
   * True once the application-start session restoration has finished (whether
   * it restored a session, found none, or the refresh failed). Protected
   * onboarding requests wait for this flag before executing.
   */
  sessionRestored: boolean;
}

const initialState: OnboardingState = {
  onboardingReference: null,
  currentStage: 1,
  currentStep: 1,
  progress: 0,
  applicationReference: null,
  idempotencyKey: null,
  sessionRestored: false,
};

const onboardingSlice = createSlice({
  name: "onboarding",
  initialState,
  reducers: {
    setCurrentStep(state, action: PayloadAction<number>) {
      state.currentStep = action.payload;
      state.progress = ((action.payload - 1) / 9) * 100;
    },
    setApplicationProgress(state, action: PayloadAction<{ currentStage: number; currentStep: number }>) {
      state.currentStage = action.payload.currentStage;
      state.currentStep = action.payload.currentStep;
      state.progress = ((action.payload.currentStep - 1) / 9) * 100;
    },
    setOnboardingReference(state, action: PayloadAction<string>) {
      state.onboardingReference = action.payload;
    },
    setApplicationReference(state, action: PayloadAction<string>) {
      state.applicationReference = action.payload;
    },
    setIdempotencyKey(state, action: PayloadAction<string>) {
      state.idempotencyKey = action.payload;
    },
    /**
     * Applies the persisted session restored during application bootstrap.
     * This is the only place a stored reference is written back into Redux.
     */
    applyRestoredOnboardingSession(
      state,
      action: PayloadAction<{
        onboardingReference: string;
        idempotencyKey: string | null;
        currentStage: number;
        currentStep: number;
      }>
    ) {
      state.onboardingReference = action.payload.onboardingReference;
      state.idempotencyKey = action.payload.idempotencyKey;
      state.currentStage = action.payload.currentStage;
      state.currentStep = action.payload.currentStep;
      state.progress = ((action.payload.currentStep - 1) / 9) * 100;
      state.sessionRestored = true;
    },
    /** Marks restoration finished when no session was restored. */
    markOnboardingSessionResolved(state) {
      state.sessionRestored = true;
    },
    /**
     * Clears onboarding identity on explicit logout. `sessionRestored` stays
     * true so a later login is not blocked waiting for bootstrap again.
     */
    clearOnboardingSession(state) {
      state.onboardingReference = null;
      state.applicationReference = null;
      state.idempotencyKey = null;
      state.currentStage = 1;
      state.currentStep = 1;
      state.progress = 0;
      state.sessionRestored = true;
    },
    /** Returns the slice to its pre-bootstrap state. Used when discarding a session. */
    resetOnboardingState(state) {
      Object.assign(state, initialState);
    },
  },
});

export const {
  setCurrentStep,
  setApplicationProgress,
  setOnboardingReference,
  setApplicationReference,
  setIdempotencyKey,
  applyRestoredOnboardingSession,
  markOnboardingSessionResolved,
  clearOnboardingSession,
  resetOnboardingState,
} = onboardingSlice.actions;
export default onboardingSlice.reducer;
