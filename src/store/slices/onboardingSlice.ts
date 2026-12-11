import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface OnboardingState {
  onboardingReference: string | null;
  currentStage: number;
  currentStep: number;
  progress: number;
  applicationReference: string | null;
  idempotencyKey: string | null;
}

const initialState: OnboardingState = {
  onboardingReference: null,
  currentStage: 1,
  currentStep: 1,
  progress: 0,
  applicationReference: null,
  idempotencyKey: null,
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
  },
});

export const {
  setCurrentStep,
  setApplicationProgress,
  setOnboardingReference,
  setApplicationReference,
  setIdempotencyKey,
} = onboardingSlice.actions;
export default onboardingSlice.reducer;
