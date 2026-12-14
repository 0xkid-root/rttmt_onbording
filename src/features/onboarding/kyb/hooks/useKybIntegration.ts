"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ensureOnboardingSessionReady } from "@/store/authBridge";
import { store } from "@/store";
import { useAppSelector } from "@/store/hooks";
import { canRunReferenceOnboardingQuery } from "../../services/sessionReadiness";
import { kybService, UboRequest } from "../services/kybService";

export const kybKeys = {
  documents: (reference: string | null) => ["onboarding", reference, "kyb-documents"] as const,
  ubos: (reference: string | null) => ["onboarding", reference, "kyb-ubos"] as const,
  ubo: (reference: string | null, id: number | null) => ["onboarding", reference, "kyb-ubos", id] as const,
  holding: (reference: string | null) => ["onboarding", reference, "kyb-total-holding"] as const,
  review: (reference: string | null) => ["onboarding", reference, "review"] as const,
};

export function useStep6Review() {
  const reference = useAppSelector((state) => state.onboarding.onboardingReference);
  const token = useAppSelector((state) => state.auth.accessToken);
  const restored = useAppSelector((state) => state.onboarding.sessionRestored);
  return useQuery({
    queryKey: kybKeys.review(reference),
    enabled: canRunReferenceOnboardingQuery(restored, token, reference),
    queryFn: () => reference ? kybService.review(reference) : Promise.reject(new Error("Missing onboarding reference")),
  });
}

export function useKybDocumentMetadata(documentId: number | null) {
  const reference = useAppSelector((state) => state.onboarding.onboardingReference);
  const token = useAppSelector((state) => state.auth.accessToken);
  const restored = useAppSelector((state) => state.onboarding.sessionRestored);
  return useQuery({
    queryKey: ["onboarding", reference, "kyb-document", documentId],
    enabled: canRunReferenceOnboardingQuery(restored, token, reference) && Boolean(documentId),
    queryFn: () => reference && documentId ? kybService.getDocument(reference, documentId) : Promise.reject(new Error("Missing document reference")),
  });
}

export function useKybUboDetails(uboId: number | null) {
  const reference = useAppSelector((state) => state.onboarding.onboardingReference);
  const token = useAppSelector((state) => state.auth.accessToken);
  const restored = useAppSelector((state) => state.onboarding.sessionRestored);
  return useQuery({
    queryKey: kybKeys.ubo(reference, uboId),
    enabled: canRunReferenceOnboardingQuery(restored, token, reference) && Boolean(uboId),
    queryFn: () => reference && uboId ? kybService.getUbo(reference, uboId) : Promise.reject(new Error("Missing UBO reference")),
  });
}

export function useKybIntegration() {
  const reference = useAppSelector((state) => state.onboarding.onboardingReference);
  const token = useAppSelector((state) => state.auth.accessToken);
  const restored = useAppSelector((state) => state.onboarding.sessionRestored);
  const ready = canRunReferenceOnboardingQuery(restored, token, reference);
  const client = useQueryClient();
  const referenceForMutation = async () => {
    const restoredReference = await ensureOnboardingSessionReady();
    if (!restoredReference) throw new Error("The onboarding reference is missing.");
    return restoredReference;
  };
  const refreshDocuments = async () => {
    const current = store.getState().onboarding.onboardingReference;
    await Promise.all([
      client.invalidateQueries({ queryKey: kybKeys.documents(current) }),
      client.invalidateQueries({ queryKey: kybKeys.review(current) }),
    ]);
  };
  const refreshUbos = async () => {
    const current = store.getState().onboarding.onboardingReference;
    await Promise.all([
      client.invalidateQueries({ queryKey: kybKeys.ubos(current) }),
      client.invalidateQueries({ queryKey: kybKeys.holding(current) }),
      client.invalidateQueries({ queryKey: kybKeys.review(current) }),
    ]);
  };

  const documents = useQuery({
    queryKey: kybKeys.documents(reference),
    enabled: ready,
    queryFn: () => reference ? kybService.listDocuments(reference) : Promise.reject(new Error("Missing onboarding reference")),
  });
  const ubos = useQuery({
    queryKey: kybKeys.ubos(reference),
    enabled: ready,
    queryFn: () => reference ? kybService.listUbos(reference) : Promise.reject(new Error("Missing onboarding reference")),
  });
  const totalHolding = useQuery({
    queryKey: kybKeys.holding(reference),
    enabled: ready,
    queryFn: () => reference ? kybService.totalHolding(reference) : Promise.reject(new Error("Missing onboarding reference")),
  });
  const review = useStep6Review();

  const uploadDocument = useMutation({
    mutationFn: async ({ documentType, file, onProgress }: { documentType: string; file: File; onProgress?: (progress: number) => void }) =>
      kybService.uploadDocument(await referenceForMutation(), documentType, file, onProgress),
    onSuccess: refreshDocuments,
  });
  const deleteDocument = useMutation({
    mutationFn: async (id: number) => kybService.deleteDocument(await referenceForMutation(), id),
    onSuccess: refreshDocuments,
  });
  const createUbo = useMutation({
    mutationFn: async (payload: UboRequest) => kybService.createUbo(await referenceForMutation(), payload),
    onSuccess: refreshUbos,
  });
  const updateUbo = useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: UboRequest }) => kybService.updateUbo(await referenceForMutation(), id, payload),
    onSuccess: refreshUbos,
  });
  const deleteUbo = useMutation({
    mutationFn: async (id: number) => kybService.deleteUbo(await referenceForMutation(), id),
    onSuccess: refreshUbos,
  });
  const updateDeclaration = useMutation({
    mutationFn: async (value: boolean) => kybService.updateNoSingleIndividual(await referenceForMutation(), value),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: kybKeys.ubos(reference) }),
        client.invalidateQueries({ queryKey: kybKeys.review(reference) }),
      ]);
    },
  });

  const getDocument = (id: number) => reference ? kybService.getDocument(reference, id) : Promise.reject(new Error("Missing onboarding reference"));
  const downloadDocument = (id: number) => reference ? kybService.downloadDocument(reference, id) : Promise.reject(new Error("Missing onboarding reference"));
  const getUbo = (id: number) => reference ? kybService.getUbo(reference, id) : Promise.reject(new Error("Missing onboarding reference"));

  return { reference, documents, ubos, totalHolding, review, uploadDocument, deleteDocument, createUbo, updateUbo, deleteUbo, updateDeclaration, getDocument, downloadDocument, getUbo };
}
