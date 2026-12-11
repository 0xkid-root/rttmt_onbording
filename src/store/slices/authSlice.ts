import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { setApiAccessToken } from "@/api/axiosInstance";

interface AuthState {
  merchantId: number | null;
  accessToken: string | null;
  tokenType: string | null;
  expiresAt: string | null;
  authority: string | null;
  isAuthenticated: boolean;
}

const initialState: AuthState = {
  merchantId: null,
  accessToken: null,
  tokenType: null,
  expiresAt: null,
  authority: null,
  isAuthenticated: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setOnboardingToken(state, action: PayloadAction<{ merchantId: number; accessToken: string; tokenType: string; expiresAt: string; authority: string }>) {
      Object.assign(state, action.payload, { isAuthenticated: true });
      setApiAccessToken(action.payload.accessToken);
    },
    clearAuth(state) {
      Object.assign(state, initialState);
      setApiAccessToken(null);
    },
  },
});

export const { setOnboardingToken, clearAuth } = authSlice.actions;
export default authSlice.reducer;
