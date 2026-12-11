import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface UiState {
  otpDialogOpen: boolean;
  otpDialogType: "EMAIL" | "PHONE";
}

const initialState: UiState = {
  otpDialogOpen: false,
  otpDialogType: "EMAIL",
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setOtpDialog(state, action: PayloadAction<{ open: boolean; type?: "EMAIL" | "PHONE" }>) {
      state.otpDialogOpen = action.payload.open;
      if (action.payload.type) state.otpDialogType = action.payload.type;
    },
  },
});

export const { setOtpDialog } = uiSlice.actions;
export default uiSlice.reducer;
