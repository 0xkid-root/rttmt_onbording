"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { clearOnboardingSessionState } from "@/store/authBridge";
import { clearAuth } from "@/store/slices/authSlice";
import { clearVerification } from "@/store/slices/verificationSlice";
import * as service from "../services/accountVerificationService";

/**
 * Logs the merchant out of the current onboarding session.
 * The backend revokes the refresh session and clears the HttpOnly cookie;
 * local auth state is cleared even if the network call fails.
 */
export function useLogoutOnboardingSession() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: service.logoutOnboardingSession,
    onSettled: () => {
      dispatch(clearAuth());
      dispatch(clearVerification());
      clearOnboardingSessionState();
      queryClient.clear();
      router.replace("/");
    },
  });

  return {
    logout: () => {
      if (mutation.isPending) return;
      mutation.mutate();
    },
    isLoggingOut: mutation.isPending,
  };
}
