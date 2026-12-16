"use client";

import { useCallback, useEffect, useState } from "react";
import { AxiosError } from "axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ensureOnboardingSessionReady } from "@/store/authBridge";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearAuth } from "@/store/slices/authSlice";
import { canRunReferenceOnboardingQuery } from "../../services/sessionReadiness";
import {
  buildComplianceRequest,
  createCompliance,
  getCompliance,
  safeComplianceErrorMessage,
  toStep8FormData,
  updateCompliance,
} from "../services/complianceService";
import { reviewQueryKey } from "../../review/services/reviewService";
import { complianceKeys } from "../queryKeys";
import type { ComplianceResponse } from "../types";
import type { Step8ComplianceData } from "../../types";

function createSingleFlightGuard() {
  let inFlight: Promise<unknown> | null = null;
  return function runOnce<T>(operation: () => Promise<T>): Promise<T | undefined> {
    if (inFlight) return Promise.resolve(undefined);
    const promise = operation();
    inFlight = promise;
    return promise.finally(() => {
      if (inFlight === promise) inFlight = null;
    });
  };
}

export function useCompliance() {
  const reference = useAppSelector((state) => state.onboarding.onboardingReference);
  const token = useAppSelector((state) => state.auth.accessToken);
  const restored = useAppSelector((state) => state.onboarding.sessionRestored);
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const [guard] = useState(createSingleFlightGuard);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: complianceKeys.data(reference),
    enabled: canRunReferenceOnboardingQuery(restored, token, reference),
    queryFn: () => {
      if (!reference) throw new Error("The onboarding reference is missing.");
      return getCompliance(reference);
    },
  });

  useEffect(() => {
    if (query.error instanceof AxiosError && query.error.response?.status === 401) {
      dispatch(clearAuth());
    }
  }, [dispatch, query.error]);

  const refetch = query.refetch;
  const cached = query.data;

  const save = useCallback(
    (data: Step8ComplianceData) =>
      guard(async () => {
        setIsSaving(true);
        setSaveError(null);
        let requestReference = reference;
        try {
          const readyReference = await ensureOnboardingSessionReady();
          if (!readyReference) throw new Error("The onboarding reference is missing.");
          requestReference = readyReference;

          let current: ComplianceResponse | null | undefined =
            queryClient.getQueryData<ComplianceResponse | null>(
              complianceKeys.data(readyReference)
            );
          if (current === undefined) {
            current = readyReference === reference ? cached : undefined;
          }
          // GET is read-only and safe to call even when nothing is saved yet.
          if (current === undefined) {
            current = await getCompliance(readyReference);
          }

          const payload = buildComplianceRequest(data);
          const response =
            current === null || current?.step8Status === "NOT_STARTED"
              ? await createCompliance(readyReference, payload)
              : await updateCompliance(readyReference, payload);

          queryClient.setQueryData(complianceKeys.data(readyReference), response);
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: complianceKeys.data(readyReference),
            }),
            queryClient.invalidateQueries({
              queryKey: reviewQueryKey(readyReference),
            }),
          ]);
          return response;
        } catch (error) {
          const sensitive = [
            data.foreignTaxIdNumber,
            data.fatcaCrsGiinOrTin,
          ];
          setSaveError(safeComplianceErrorMessage(error, sensitive));
          if (requestReference) {
            await Promise.all([
              queryClient.invalidateQueries({
                queryKey: complianceKeys.data(requestReference),
              }),
              queryClient.invalidateQueries({
                queryKey: reviewQueryKey(requestReference),
              }),
            ]);
          }
          throw error;
        } finally {
          setIsSaving(false);
        }
      }),
    [cached, guard, queryClient, reference]
  );

  return {
    reference,
    query,
    isSaving,
    saveError,
    save,
    refetch,
    toFormData: toStep8FormData,
  };
}
