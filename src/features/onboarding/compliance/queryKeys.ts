export const complianceKeys = {
  data: (reference: string | null) =>
    ["onboarding", reference, "compliance"] as const,
};
