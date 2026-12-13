"use client";

import { useEffect } from "react";
import { AxiosError } from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/api/axiosInstance";
import { ensureOnboardingSessionReady } from "@/store/authBridge";
import { store } from "@/store";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearAuth } from "@/store/slices/authSlice";
import {
  canRunReferenceOnboardingQuery,
} from "../../services/sessionReadiness";
import * as service from "../services/businessAddressService";
import type { SaveBusinessAddressRequest } from "../types";

export function useSavedBusinessAddress() {
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const onboardingReference = useAppSelector((state) => state.onboarding.onboardingReference);
  const sessionRestored = useAppSelector((state) => state.onboarding.sessionRestored);
  const dispatch = useAppDispatch();

  const query = useQuery({
    queryKey: ["business-address", "saved", onboardingReference],
    queryFn: () => {
      if (!onboardingReference) {
        throw new Error("The onboarding reference is missing.");
      }
      return service.getBusinessAddress(onboardingReference);
    },
    enabled:
      canRunReferenceOnboardingQuery(
        sessionRestored,
        accessToken,
        onboardingReference
      ),
  });

  useEffect(() => {
    if (query.error instanceof AxiosError && query.error.response?.status === 401) {
      dispatch(clearAuth());
    }
  }, [dispatch, query.error]);

  return query;
}

export function useSaveBusinessAddress() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SaveBusinessAddressRequest) => {
      const onboardingReference = await ensureOnboardingSessionReady();
      if (!onboardingReference) {
        throw new Error("The onboarding reference is missing.");
      }
      return service.saveBusinessAddress(onboardingReference, payload);
    },
    onSuccess: async (data) => {
      const onboardingReference =
        store.getState().onboarding.onboardingReference;
      queryClient.setQueryData(["business-address", "saved", onboardingReference], data);
      await queryClient.invalidateQueries({
        queryKey: ["business-address", "saved", onboardingReference],
      });
      toast.success("Business address saved successfully");
    },
    onError: (error) => {
      if (error instanceof AxiosError && error.response?.status === 401) {
        dispatch(clearAuth());
      }
      toast.error("Unable to save Business Address", {
        description: getApiErrorMessage(error),
      });
    },
  });
}
