"use client";

import { useEffect } from "react";
import { AxiosError } from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ensureOnboardingSessionReady } from "@/store/authBridge";
import { store } from "@/store";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearAuth } from "@/store/slices/authSlice";
import { canRunReferenceOnboardingQuery } from "../../services/sessionReadiness";
import type { SubmitOnboardingRequest } from "../../compliance/types";
import {
  getOnboardingReview,
  reviewQueryKey,
  submitOnboardingApplication,
} from "../services/reviewService";

/**
 * Canonical GET /review hook. Shares `["onboarding", ref, "review"]` with the
 * Step 6/7 readers; the backend response is a superset of their narrow types.
 */
export function useOnboardingReview() {
  const reference = useAppSelector((state) => state.onboarding.onboardingReference);
  const token = useAppSelector((state) => state.auth.accessToken);
  const restored = useAppSelector((state) => state.onboarding.sessionRestored);
  const dispatch = useAppDispatch();

  const query = useQuery({
    queryKey: reviewQueryKey(reference),
    enabled: canRunReferenceOnboardingQuery(restored, token, reference),
    queryFn: () => {
      if (!reference) throw new Error("The onboarding reference is missing.");
      return getOnboardingReview(reference);
    },
  });

  useEffect(() => {
    if (query.error instanceof AxiosError && query.error.response?.status === 401) {
      dispatch(clearAuth());
    }
  }, [dispatch, query.error]);

  return query;
}

export function useSubmitOnboarding() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SubmitOnboardingRequest) => {
      const reference = await ensureOnboardingSessionReady();
      if (!store.getState().auth.accessToken) {
        throw new Error("The onboarding token is missing or expired. Please retry Step 1.");
      }
      if (!reference) {
        throw new Error("The onboarding reference is missing. Please retry Step 1.");
      }
      return submitOnboardingApplication(reference, payload);
    },
    onSuccess: async () => {
      const reference = store.getState().onboarding.onboardingReference;
      await queryClient.invalidateQueries({ queryKey: reviewQueryKey(reference) });
    },
    onError: (error) => {
      if (error instanceof AxiosError && error.response?.status === 401) {
        dispatch(clearAuth());
      }
      const reference = store.getState().onboarding.onboardingReference;
      if (reference) {
        void queryClient.invalidateQueries({ queryKey: reviewQueryKey(reference) });
      }
    },
  });
}
