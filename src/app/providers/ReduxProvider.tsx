"use client";

import { useEffect } from "react";
import { Provider } from "react-redux";
import { store } from "@/store";
import { bootstrapAuthSession, initializeAuthBridge } from "@/store/authBridge";

// Register the Axios <-> Redux auth wiring before any request can be issued.
initializeAuthBridge();

export function ReduxProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Restore a previous onboarding session from the HttpOnly refresh cookie.
    void bootstrapAuthSession();
  }, []);

  return <Provider store={store}>{children}</Provider>;
}
