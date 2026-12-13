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
import * as service from "../services/companyDetailsService";
import type { SaveCompanyDetailsRequest } from "../types";

export function useSavedCompanyDetails() {
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const onboardingReference = useAppSelector((state) => state.onboarding.onboardingReference);
  const sessionRestored = useAppSelector((state) => state.onboarding.sessionRestored);
  const dispatch = useAppDispatch();
  const query = useQuery({
    queryKey: ["company-details", "saved", onboardingReference],
    queryFn: () => {
      if (!onboardingReference) throw new Error("The onboarding reference is missing.");
      return service.getCompanyDetails(onboardingReference);
    },
    enabled:
      canRunReferenceOnboardingQuery(
        sessionRestored,
        accessToken,
        onboardingReference
      ),
  });

  useEffect(() => {
    if (query.error instanceof AxiosError && query.error.response?.status === 401) dispatch(clearAuth());
  }, [dispatch, query.error]);

  return query;
}

export function useVerifyCin() {
  const dispatch = useAppDispatch();

  return useMutation({
    mutationFn: async ({ entityType, cinNumber }: { entityType: string; cinNumber: string }) => {
      const onboardingReference = await ensureOnboardingSessionReady();
      if (!onboardingReference) throw new Error("The onboarding reference is missing.");
      return service.verifyCin(onboardingReference, entityType, cinNumber);
    },
    onSuccess: (data) => {
      if (data.registryVerificationStatus === "VERIFIED") {
        toast.success("CIN verified successfully");
      } else {
        toast.error("CIN verification did not complete");
      }
    },
    onError: (error) => {
      if (error instanceof AxiosError && error.response?.status === 401) dispatch(clearAuth());
      toast.error("Unable to verify CIN", { description: getApiErrorMessage(error) });
    },
  });
}

export function useVerifyGstin() {
  const dispatch = useAppDispatch();

  return useMutation({
    mutationFn: async (gstinNumber: string) => {
      const onboardingReference = await ensureOnboardingSessionReady();
      if (!onboardingReference) throw new Error("The onboarding reference is missing.");
      return service.verifyGstin(onboardingReference, gstinNumber);
    },
    onSuccess: (data) => {
      if (data.gstinVerificationStatus === "VERIFIED") {
        toast.success("GSTIN verified successfully");
      } else {
        toast.error("GSTIN verification failed");
      }
    },
    onError: (error) => {
      if (error instanceof AxiosError && error.response?.status === 401) dispatch(clearAuth());
      toast.error("GSTIN verification failed", { description: getApiErrorMessage(error) });
    },
  });
}

export function useSaveCompanyDetails() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SaveCompanyDetailsRequest) => {
      const onboardingReference = await ensureOnboardingSessionReady();
      if (!onboardingReference) throw new Error("The onboarding reference is missing.");
      return service.saveCompanyDetails(onboardingReference, payload);
    },
    onSuccess: async (data) => {
      const onboardingReference =
        store.getState().onboarding.onboardingReference;
      queryClient.setQueryData(["company-details", "saved", onboardingReference], data);
      await queryClient.invalidateQueries({ queryKey: ["company-details", "saved", onboardingReference] });
      toast.success("Company details saved successfully");
    },
    onError: (error) => {
      if (error instanceof AxiosError && error.response?.status === 401) dispatch(clearAuth());
      toast.error("Unable to save Company Details", { description: getApiErrorMessage(error) });
    },
  });
}
