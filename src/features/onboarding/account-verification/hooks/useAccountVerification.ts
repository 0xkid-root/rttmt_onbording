"use client";

import { useMutation } from "@tanstack/react-query";
import { useAppDispatch } from "@/store/hooks";
import { setEmailSession, setEmailVerified, setMobileSession, setMobileVerified } from "@/store/slices/verificationSlice";
import { clearAuth, setOnboardingToken } from "@/store/slices/authSlice";
import {
  clearOnboardingSession,
  markOnboardingSessionResolved,
  setIdempotencyKey,
  setOnboardingReference,
  setApplicationProgress,
} from "@/store/slices/onboardingSlice";
import { clearVerification } from "@/store/slices/verificationSlice";
import {
  clearOnboardingSessionFromStorage,
  loadOnboardingSessionFromStorage,
  persistCreatedOnboardingApplication,
} from "../../services/sessionStorage";
import * as service from "../services/accountVerificationService";
import { store } from "@/store";
import { AxiosError } from "axios";
import { toast } from "sonner";

export function useSendEmailOtp() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: (email: string) => service.sendEmailOtp(email),
    onSuccess: (data, email) => {
      dispatch(setEmailSession({
        email,
        verificationSession: data.verificationSession,
        sessionExpiresAt: data.sessionExpiresAt,
      }));
      toast.success(data.message || "Email OTP sent successfully.");
    },
  });
}

export function useVerifyEmailOtp() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: (otp: string) => {
      const verification = store.getState().verification;
      if (!verification.verificationSession) throw new Error("Verification session is missing.");
      return service.verifyEmailOtp(verification.email, otp, verification.verificationSession);
    },
    onSuccess: (data) => {
      if (data.verified) {
        dispatch(setEmailVerified({ grant: data.verificationGrant }));
        toast.success(data.message || "Email verified successfully.");
      }
    },
  });
}

export function useSendMobileOtp() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: (mobileNumber: string) => {
      const verification = store.getState().verification;
      if (!verification.verificationSession) throw new Error("Verify email first. A verification session is required.");
      return service.sendMobileOtp(mobileNumber, verification.verificationSession);
    },
    onSuccess: (data, mobileNumber) => {
      dispatch(setMobileSession({ mobileNumber }));
      toast.success(data.message || "Mobile OTP sent successfully.");
    },
  });
}

export function useVerifyMobileOtp() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: (otp: string) => {
      const verification = store.getState().verification;
      if (!verification.verificationSession) throw new Error("Verification session is missing.");
      if (!verification.mobileNumber) throw new Error("Mobile number is missing.");
      return service.verifyMobileOtp(verification.mobileNumber, otp, verification.verificationSession);
    },
    onSuccess: (data) => {
      if (data.verified) {
        dispatch(setMobileVerified({ grant: data.verificationGrant }));
        toast.success(data.message || "Mobile verified successfully.");
      }
    },
  });
}

export function useIssueOnboardingToken() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: () => {
      const verification = store.getState().verification;
      if (!verification.verificationSession || !verification.emailVerificationGrant || !verification.mobileVerificationGrant) {
        throw new Error("Both email and mobile verification must be completed.");
      }
      return service.issueOnboardingToken({
        email: verification.email,
        mobileNumber: verification.mobileNumber,
        verificationSession: verification.verificationSession,
        emailVerificationGrant: verification.emailVerificationGrant,
        mobileVerificationGrant: verification.mobileVerificationGrant,
      });
    },
    onSuccess: (data) => {
      // The token endpoint only issues the JWT. Application progress comes from API 6.
      dispatch(setOnboardingToken({
        merchantId: data.merchantId,
        accessToken: data.accessToken,
        tokenType: data.tokenType,
        expiresAt: data.expiresAt,
        authority: data.authority,
      }));

      // If a different merchant was previously stored in this browser, discard
      // its onboarding identity before this merchant creates a new application.
      const stored = loadOnboardingSessionFromStorage();
      if (stored && stored.merchantId !== data.merchantId) {
        clearOnboardingSessionFromStorage();
        dispatch(clearOnboardingSession());
      }
    },
    onError: (error) => {
      if (error instanceof AxiosError && error.response?.status === 401) dispatch(clearAuth());
    },
  });
}

export function useCreateOnboardingApplication() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: async (payload: { email: string; mobileNumber: string }) => {
      const auth = store.getState().auth;
      if (!auth.accessToken) throw new Error("The onboarding token is missing or expired. Please retry Step 1.");

      let idempotencyKey = store.getState().onboarding.idempotencyKey;
      if (!idempotencyKey) {
        idempotencyKey = globalThis.crypto?.randomUUID
          ? globalThis.crypto.randomUUID()
          : `rttmt-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        dispatch(setIdempotencyKey(idempotencyKey));
      }

      return service.createOnboardingApplication(payload, idempotencyKey, auth.accessToken);
    },
    onSuccess: (data) => {
      dispatch(setOnboardingReference(data.onboardingReference));
      dispatch(setApplicationProgress({
        currentStage: data.currentStage,
        currentStep: data.currentStep,
      }));
      dispatch(markOnboardingSessionResolved());
      dispatch(clearVerification());

      // Persist the session identity only after the application was created,
      // so a reload can restore the reference without repeating OTP.
      const merchantId = store.getState().auth.merchantId;
      if (merchantId != null) {
        persistCreatedOnboardingApplication({
          merchantId,
          onboardingReference: data.onboardingReference,
          idempotencyKey: store.getState().onboarding.idempotencyKey,
          currentStage: data.currentStage,
          currentStep: data.currentStep,
        });
      }
    },
    onError: (error) => {
      if (error instanceof AxiosError && error.response?.status === 401) dispatch(clearAuth());
    },
  });
}
