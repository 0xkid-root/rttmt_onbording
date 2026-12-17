import { Suspense } from "react";
import type { Metadata } from "next";
import { CompanyVerificationReport } from "@/features/onboarding/components/CompanyVerificationReport";

export const metadata: Metadata = {
  title: "Company Verification Report — RTTMT",
  description: "Complete CIN and GSTIN verification report.",
};

export default function CompanyVerificationDetailsPage() {
  return (
    <Suspense fallback={<main className="mx-auto min-h-screen max-w-3xl px-4 py-12 text-sm text-muted-foreground">Loading verification report...</main>}>
      <CompanyVerificationReport />
    </Suspense>
  );
}
