import type { Step3CompanyDetailsData } from "../../types";
import type { CompanyDetails } from "../types";

export const UNKNOWN_COMPANY_STATUS = "Status unavailable";

/** Identifies the exact backend response applied to Step 3 form state. */
export function companyDetailsHydrationKey(
  onboardingReference: string,
  dataUpdatedAt: number
): string {
  return `${onboardingReference}:${dataUpdatedAt}`;
}

export type Step3BackendHydrationData = Step3CompanyDetailsData &
  Pick<
    CompanyDetails,
    | "registryProvider"
    | "registryVerifiedAt"
    | "registryVerificationReference"
    | "lastBalanceSheetDate"
    | "lastAgmDate"
  >;

function hasText(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Shared mapping for backend-owned Step 3 company/registry fields.
 * - Merchant-editable identity fields: use backend value when present; if the
 *   backend returns null/blank, keep local user-entered data but DO NOT keep
 *   stale demo values (demo provenance is cleared by authoritative backend data).
 * - Registry metadata/directors/status: backend-authoritative, so stale demo or
 *   previous-CIN values do not survive a real backend response.
 * - Frontend-only GSTIN/PAN fields are intentionally left untouched here.
 */
function mapBackendCompanyDetails(
  details: CompanyDetails,
  previous: Step3CompanyDetailsData
): Step3BackendHydrationData {
  const registryStatus = details.registryVerificationStatus;
  const directors = details.directors || [];
  const previousIsDemo = previous.companyDataSource === "DEMO";

  return {
    ...previous,
    entityType: details.entityType || (previousIsDemo ? "PRIVATE_LIMITED" : previous.entityType),
    registrationNumber: hasText(details.cinNumber)
      ? details.cinNumber
      : previousIsDemo
        ? ""
        : previous.registrationNumber,
    legalEntityName: hasText(details.legalEntityName)
      ? details.legalEntityName
      : previousIsDemo
        ? ""
        : previous.legalEntityName,
    incorporationDate: hasText(details.incorporationDate)
      ? details.incorporationDate
      : previousIsDemo
        ? ""
        : previous.incorporationDate,
    isRegistryVerified: registryStatus === "VERIFIED",
    registryVerificationStatus: registryStatus || "NOT_STARTED",
    companyStatus: details.companyStatus || undefined,
    registryProvider: details.registryProvider ?? null,
    registryVerifiedAt: details.registryVerifiedAt || undefined,
    registryVerificationReference: details.registryVerificationReference || undefined,
    lastBalanceSheetDate: details.lastBalanceSheetDate ?? null,
    lastAgmDate: details.lastAgmDate ?? null,
    retrievedDirectors: directors.map((director) => ({
      din: director.dinNumber || "",
      dinNumber: director.dinNumber || "",
      name: director.fullName || "",
      fullName: director.fullName || "",
      designation: director.designation || "",
      appointedDate: director.appointmentDate || undefined,
      directorStatus: director.directorStatus,
      source: director.source,
      retrievedAt: director.retrievedAt,
      disqualified1642: director.disqualified1642,
      dinDeactivated: director.dinDeactivated,
    })),
    companyRegistrationNumber: details.companyRegistrationNumber || undefined,
    companyCategory: details.companyCategory || undefined,
    classOfCompany: details.classOfCompany || undefined,
    companySubCategory: details.companySubCategory || undefined,
    companyEmail: details.companyEmail || undefined,
    authorisedCapital: details.authorisedCapital || undefined,
    paidUpCapital: details.paidUpCapital || undefined,
    industry: details.industry || undefined,
    providerEntityType: details.providerEntityType || undefined,
  };
}

/** Applies saved backend company details during Step 3 GET hydration. */
export function toStep3CompanyDetailsFromBackend(
  details: CompanyDetails,
  previous: Step3CompanyDetailsData
): Step3BackendHydrationData {
  return {
    ...mapBackendCompanyDetails(details, previous),
    // Preserve the existing GSTIN hydration behavior (GSTIN handling is out of scope).
    gstin: details.gstin || previous.gstin,
    gstinVerificationStatus: "NOT_STARTED",
    verifiedGstin: undefined,
    companyDataSource: "BACKEND_SAVED",
  };
}

/** Applies any CIN verification response (VERIFIED/FAILED/etc.) during Step 3. */
export function toStep3CompanyDetailsFromCinVerification(
  result: CompanyDetails,
  previous: Step3CompanyDetailsData
): Step3BackendHydrationData {
  const isVerified = result.registryVerificationStatus === "VERIFIED";
  return {
    ...mapBackendCompanyDetails(result, previous),
    isRegistryVerified: isVerified,
    registryVerificationStatus: result.registryVerificationStatus || "UNAVAILABLE",
    // Never present a failed/unavailable provider response as demo data.
    companyDataSource: isVerified ? "BACKEND_VERIFIED" : "BACKEND_SAVED",
  };
}
