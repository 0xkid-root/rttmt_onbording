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
  canRunProtectedOnboardingQuery,
  canRunReferenceOnboardingQuery,
} from "../../services/sessionReadiness";
import * as service from "../services/businessProfileService";
import type { SaveBusinessProfileRequest } from "../types";

export function useBusinessCategories() {
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const sessionRestored = useAppSelector((state) => state.onboarding.sessionRestored);
  const dispatch = useAppDispatch();
  const query = useQuery({
    queryKey: ["business-profile", "master-data", "categories"],
    queryFn: service.getBusinessCategories,
    enabled: canRunProtectedOnboardingQuery(sessionRestored, accessToken),
  });

  useEffect(() => {
    if (query.error instanceof AxiosError && query.error.response?.status === 401) {
      dispatch(clearAuth());
    }
  }, [dispatch, query.error]);

  return query;
}

export function useBusinessSubcategories(categoryCode: string | null | undefined, validCategoryCodes: string[] = []) {
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const sessionRestored = useAppSelector((state) => state.onboarding.sessionRestored);
  const dispatch = useAppDispatch();
  const normalizedCategoryCode =
    typeof categoryCode === "string" ? categoryCode.trim() : "";
  const isValidCategoryCode =
    validCategoryCodes.length > 0 &&
    validCategoryCodes.includes(normalizedCategoryCode);
  const query = useQuery({
    queryKey: ["business-profile", "master-data", "subcategories", isValidCategoryCode ? normalizedCategoryCode : ""],
    queryFn: () => service.getBusinessSubcategories(normalizedCategoryCode),
    enabled:
      canRunProtectedOnboardingQuery(sessionRestored, accessToken) &&
      isValidCategoryCode,
  });

  useEffect(() => {
    if (query.error instanceof AxiosError && query.error.response?.status === 401) {
      dispatch(clearAuth());
    }
  }, [dispatch, query.error]);

  return query;
}

export function useMonthlyTransactionVolumes() {
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const sessionRestored = useAppSelector((state) => state.onboarding.sessionRestored);
  const dispatch = useAppDispatch();
  const query = useQuery({
    queryKey: ["business-profile", "master-data", "monthly-volumes"],
    queryFn: service.getMonthlyTransactionVolumes,
    enabled: canRunProtectedOnboardingQuery(sessionRestored, accessToken),
  });

  useEffect(() => {
    if (query.error instanceof AxiosError && query.error.response?.status === 401) {
      dispatch(clearAuth());
    }
  }, [dispatch, query.error]);

  return query;
}

export function useSavedBusinessProfile() {
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const onboardingReference = useAppSelector((state) => state.onboarding.onboardingReference);
  const sessionRestored = useAppSelector((state) => state.onboarding.sessionRestored);
  const dispatch = useAppDispatch();
  const query = useQuery({
    queryKey: ["business-profile", "saved", onboardingReference],
    queryFn: () => {
      if (!onboardingReference) {
        throw new Error("The onboarding reference is missing. Please retry Step 1.");
      }
      return service.getBusinessProfile(onboardingReference);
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

export function useSaveBusinessProfile() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SaveBusinessProfileRequest) => {
      const onboardingReference = await ensureOnboardingSessionReady();
      if (!store.getState().auth.accessToken) {
        throw new Error("The onboarding token is missing or expired. Please retry Step 1.");
      }
      if (!onboardingReference) {
        throw new Error("The onboarding reference is missing. Please retry Step 1.");
      }
      return service.saveBusinessProfile(onboardingReference, payload);
    },
    onSuccess: async (data) => {
      const onboardingReference =
        store.getState().onboarding.onboardingReference;
      queryClient.setQueryData(["business-profile", "saved", onboardingReference], data);
      await queryClient.invalidateQueries({
        queryKey: ["business-profile", "saved", onboardingReference],
      });
      toast.success(data.completed ? "Business profile saved" : "Business profile saved");
    },
    onError: (error) => {
      if (error instanceof AxiosError && error.response?.status === 401) {
        dispatch(clearAuth());
      }
      toast.error("Unable to save Business Profile", {
        description: getApiErrorMessage(error),
      });
    },
  });
}
