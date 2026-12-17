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
    mutationFn: async ({ cinNumber }: { cinNumber: string }) => {
      const onboardingReference = await ensureOnboardingSessionReady();
      if (!onboardingReference) throw new Error("The onboarding reference is missing.");

      return service.verifyCin(onboardingReference, cinNumber);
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
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (gstinNumber: string) => {
      const onboardingReference = await ensureOnboardingSessionReady();
      if (!onboardingReference) throw new Error("The onboarding reference is missing.");
      return {
        onboardingReference,
        data: await service.verifyGstin(onboardingReference, gstinNumber),
      };
    },
    onSuccess: async ({ data, onboardingReference }, gstinNumber) => {
      const queryKey = ["company-details", "saved", onboardingReference];
      const verifiedGstin =
        data.gstinVerifiedGstin || data.gstin || gstinNumber;
      const isVerified = data.gstinVerificationStatus === "VERIFIED";

      queryClient.setQueryData(queryKey, (current: import("../types").CompanyDetails | undefined) => {
        if (!current || current.onboardingReference !== onboardingReference) return current;
        if (isVerified) {
          return {
            ...current,
            gstin: verifiedGstin,
            gstinDetails: {
              gstin: data.gstin,
              gstinVerifiedGstin: data.gstinVerifiedGstin,
              gstinVerificationStatus: data.gstinVerificationStatus,
              gstinVerificationReference: data.gstinVerificationReference,
              gstinVerifiedAt: data.gstinVerifiedAt,
              gstinStatus: data.gstinStatus,
              gstinLegalName: data.gstinLegalName,
              gstinTradeName: data.gstinTradeName,
              gstinRegistrationDate: data.gstinRegistrationDate,
              gstinConstitutionOfBusiness: data.gstinConstitutionOfBusiness,
              gstinNatureOfBusinessConstitution: data.gstinNatureOfBusinessConstitution,
              gstinTaxpayerType: data.gstinTaxpayerType,
              gstinCancellationDate: data.gstinCancellationDate,
              gstinBusinessActivities: data.gstinBusinessActivities,
              gstinStateJurisdiction: data.gstinStateJurisdiction,
              gstinCentralJurisdiction: data.gstinCentralJurisdiction,
              gstinAadhaarVerificationFlag: data.gstinAadhaarVerificationFlag,
              gstinAadhaarVerificationDate: data.gstinAadhaarVerificationDate,
              gstinEkycVerificationFlag: data.gstinEkycVerificationFlag,
              gstinFieldVisitConducted: data.gstinFieldVisitConducted,
              gstinEInvoiceStatus: data.gstinEInvoiceStatus,
              gstinCompositionRegistration: data.gstinCompositionRegistration,
              gstinServiceDetails: data.gstinServiceDetails,
              gstinGoodsDetails: data.gstinGoodsDetails,
            },
          };
        }
        return {
          ...current,
          gstinDetails: {
            gstin: gstinNumber,
            gstinVerifiedGstin: null,
            gstinVerificationStatus: data.gstinVerificationStatus,
          },
        };
      });

      await queryClient.invalidateQueries({ queryKey, exact: true });
      await queryClient.refetchQueries({ queryKey, exact: true, type: "active" });

      if (isVerified) {
        queryClient.setQueryData(queryKey, (current: import("../types").CompanyDetails | undefined) => {
          if (!current || current.onboardingReference !== onboardingReference) return current;
          const nested = current.gstinDetails;
          const fetchedGstin =
            nested?.gstinVerifiedGstin ||
            nested?.verifiedGstin ||
            nested?.gstin ||
            null;
          if (fetchedGstin === verifiedGstin) return current;
          return {
            ...current,
            gstin: verifiedGstin,
            gstinDetails: {
              gstin: data.gstin,
              gstinVerifiedGstin: data.gstinVerifiedGstin,
              gstinVerificationStatus: data.gstinVerificationStatus,
              gstinVerificationReference: data.gstinVerificationReference,
              gstinVerifiedAt: data.gstinVerifiedAt,
              gstinStatus: data.gstinStatus,
              gstinLegalName: data.gstinLegalName,
              gstinTradeName: data.gstinTradeName,
              gstinRegistrationDate: data.gstinRegistrationDate,
              gstinConstitutionOfBusiness: data.gstinConstitutionOfBusiness,
              gstinNatureOfBusinessConstitution: data.gstinNatureOfBusinessConstitution,
              gstinTaxpayerType: data.gstinTaxpayerType,
              gstinCancellationDate: data.gstinCancellationDate,
              gstinBusinessActivities: data.gstinBusinessActivities,
              gstinStateJurisdiction: data.gstinStateJurisdiction,
              gstinCentralJurisdiction: data.gstinCentralJurisdiction,
              gstinAadhaarVerificationFlag: data.gstinAadhaarVerificationFlag,
              gstinAadhaarVerificationDate: data.gstinAadhaarVerificationDate,
              gstinEkycVerificationFlag: data.gstinEkycVerificationFlag,
              gstinFieldVisitConducted: data.gstinFieldVisitConducted,
              gstinEInvoiceStatus: data.gstinEInvoiceStatus,
              gstinCompositionRegistration: data.gstinCompositionRegistration,
              gstinServiceDetails: data.gstinServiceDetails,
              gstinGoodsDetails: data.gstinGoodsDetails,
            },
          };
        });
      }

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
