"use client";

import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ensureOnboardingSessionReady } from "@/store/authBridge";
import { useAppSelector } from "@/store/hooks";
import { canRunReferenceOnboardingQuery } from "../../services/sessionReadiness";
import {
  createSettlementAccount,
  createSingleSubmissionGuard,
  getSettlementAccount,
  getSettlementReview,
  safeSettlementErrorMessage,
  updateSettlementAccount,
} from "../services/settlementAccountService";
import type { SettlementBankRequest } from "../types";

export const settlementAccountKeys = {
  account: (reference: string | null) => ["onboarding", reference, "settlement-bank"] as const,
  review: (reference: string | null) => ["onboarding", reference, "review"] as const,
};

export function useSettlementAccountReview() {
  const reference = useAppSelector((state) => state.onboarding.onboardingReference);
  const token = useAppSelector((state) => state.auth.accessToken);
  const restored = useAppSelector((state) => state.onboarding.sessionRestored);

  return useQuery({
    queryKey: settlementAccountKeys.review(reference),
    enabled: canRunReferenceOnboardingQuery(restored, token, reference),
    queryFn: () => {
      if (!reference) throw new Error("The onboarding reference is missing.");
      return getSettlementReview(reference);
    },
  });
}

export function useSettlementAccount() {
  const reference = useAppSelector((state) => state.onboarding.onboardingReference);
  const token = useAppSelector((state) => state.auth.accessToken);
  const restored = useAppSelector((state) => state.onboarding.sessionRestored);
  const queryClient = useQueryClient();
  const [submissionGuard] = useState(() => createSingleSubmissionGuard());
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const ready = canRunReferenceOnboardingQuery(restored, token, reference);
  const account = useQuery({
    queryKey: settlementAccountKeys.account(reference),
    enabled: ready,
    queryFn: () => {
      if (!reference) throw new Error("The onboarding reference is missing.");
      return getSettlementAccount(reference);
    },
  });
  const review = useSettlementAccountReview();
  const refetchAccount = account.refetch;
  const refetchReview = review.refetch;

  const refetch = useCallback(async () => {
    await Promise.all([refetchAccount(), refetchReview()]);
  }, [refetchAccount, refetchReview]);
  const accountData = account.data;

  const saveAccount = useCallback((payload: SettlementBankRequest) => {
    return submissionGuard(async () => {
      setIsSaving(true);
      setSaveError(null);
      let requestReference = reference;
      try {
        const readyReference = await ensureOnboardingSessionReady();
        if (!readyReference) throw new Error("The onboarding reference is missing.");
        requestReference = readyReference;
        const current = queryClient.getQueryData<Awaited<ReturnType<typeof getSettlementAccount>>>(
          settlementAccountKeys.account(readyReference)
        );
        const saved = current !== undefined
          ? current
          : readyReference === reference
            ? accountData
            : undefined;
        const response = saved
          ? await updateSettlementAccount(readyReference, payload)
          : await createSettlementAccount(readyReference, payload);
        queryClient.setQueryData(settlementAccountKeys.account(readyReference), response);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: settlementAccountKeys.account(readyReference) }),
          queryClient.invalidateQueries({ queryKey: settlementAccountKeys.review(readyReference) }),
        ]);
        return response;
      } catch (error) {
        setSaveError(safeSettlementErrorMessage(error, payload.accountNumber));
        if (requestReference) {
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: settlementAccountKeys.account(requestReference) }),
            queryClient.invalidateQueries({ queryKey: settlementAccountKeys.review(requestReference) }),
          ]);
        }
        throw error;
      } finally {
        setIsSaving(false);
      }
    });
  }, [accountData, queryClient, reference, submissionGuard]);

  return { reference, account, review, isSaving, saveError, saveAccount, refetch };
}
