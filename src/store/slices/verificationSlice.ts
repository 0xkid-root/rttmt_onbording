import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface VerificationState {
  verificationSession: string | null;
  sessionExpiresAt: string | null;
  email: string;
  emailVerificationGrant: string | null;
  emailStatus: "NOT_STARTED" | "PENDING" | "VERIFIED" | "FAILED";
  mobileNumber: string;
  mobileVerificationGrant: string | null;
  mobileStatus: "NOT_STARTED" | "PENDING" | "VERIFIED" | "FAILED";
}

const initialState: VerificationState = {
  verificationSession: null,
  sessionExpiresAt: null,
  email: "",
  emailVerificationGrant: null,
  emailStatus: "NOT_STARTED",
  mobileNumber: "",
  mobileVerificationGrant: null,
  mobileStatus: "NOT_STARTED",
};

const verificationSlice = createSlice({
  name: "verification",
  initialState,
  reducers: {
    setEmailSession(state, action: PayloadAction<{ email: string; verificationSession: string; sessionExpiresAt: string }>) {
      state.email = action.payload.email;
      state.verificationSession = action.payload.verificationSession;
      state.sessionExpiresAt = action.payload.sessionExpiresAt;
      state.emailVerificationGrant = null;
      state.emailStatus = "PENDING";
    },
    setEmailVerified(state, action: PayloadAction<{ grant: string }>) {
      state.emailVerificationGrant = action.payload.grant;
      state.emailStatus = "VERIFIED";
    },
    setMobileSession(state, action: PayloadAction<{ mobileNumber: string }>) {
      state.mobileNumber = action.payload.mobileNumber;
      state.mobileVerificationGrant = null;
      state.mobileStatus = "PENDING";
    },
    setMobileVerified(state, action: PayloadAction<{ grant: string }>) {
      state.mobileVerificationGrant = action.payload.grant;
      state.mobileStatus = "VERIFIED";
    },
    clearVerification(state) {
      Object.assign(state, initialState);
    },
    clearEmailVerification(state) {
      state.verificationSession = null;
      state.sessionExpiresAt = null;
      state.emailVerificationGrant = null;
      state.emailStatus = "NOT_STARTED";
    },
    clearMobileVerification(state) {
      state.mobileVerificationGrant = null;
      state.mobileStatus = "NOT_STARTED";
    },
  },
});

export const { setEmailSession, setEmailVerified, setMobileSession, setMobileVerified, clearVerification, clearEmailVerification, clearMobileVerification } = verificationSlice.actions;
export default verificationSlice.reducer;
