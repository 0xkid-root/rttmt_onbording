import { AxiosError } from "axios";
import {
  ApiResponse,
  axiosInstance,
  getApiErrorMessage,
  getApiFieldErrors,
} from "@/api/axiosInstance";
import { API_ENDPOINTS } from "@/api/endpoints";
import type { Step8ComplianceData } from "../../types";
import { formatPhoneNumber, validateAndNormalizeWebUrl } from "../../utils/formatters";
import type {
  ComplianceFatcaCrsClassification,
  CompliancePepStatus,
  ComplianceRequest,
  ComplianceResponse,
  ComplianceTaxResidencyStatus,
} from "../types";

const PEP_STATUSES: CompliancePepStatus[] = ["NO", "YES", "UNKNOWN"];
const TAX_RESIDENCY_STATUSES: ComplianceTaxResidencyStatus[] = ["INDIA_ONLY", "OTHER"];
const FATCA_CLASSIFICATIONS: ComplianceFatcaCrsClassification[] = [
  "NON_REPORTABLE",
  "REPORTABLE_US",
  "REPORTABLE_OTHER",
  "EXEMPT",
];

function normalizedHttpsUrl(value: string): string {
  const normalized = validateAndNormalizeWebUrl(value);
  return normalized.isValid ? normalized.normalizedUrl : value.trim();
}

function nullable(value: string | undefined | null): string | null {
  const trimmed = (value ?? "").trim();
  return trimmed ? trimmed : null;
}

/**
 * Builds the single aggregate ComplianceRequest. Affirmative declarations are
 * sent as explicit `true`; the caller must validate the form first.
 */
export function buildComplianceRequest(data: Step8ComplianceData): ComplianceRequest {
  if (
    data.restrictedBusinessDeclaration !== true ||
    data.fatcaSelfCertificationConfirmed !== true ||
    data.transactionMonitoringConsent !== true ||
    !PEP_STATUSES.includes(data.pepStatus as CompliancePepStatus) ||
    !TAX_RESIDENCY_STATUSES.includes(data.taxResidency as ComplianceTaxResidencyStatus) ||
    !FATCA_CLASSIFICATIONS.includes(
      data.fatcaCrsClassification as ComplianceFatcaCrsClassification
    )
  ) {
    throw new Error("Complete all mandatory compliance declarations before saving.");
  }

  const pepStatus = data.pepStatus as CompliancePepStatus;
  const taxResidency = data.taxResidency as ComplianceTaxResidencyStatus;
  const fatcaCrsClassification =
    data.fatcaCrsClassification as ComplianceFatcaCrsClassification;
  const usesForeignResidency = taxResidency === "OTHER";
  const isReportable =
    fatcaCrsClassification === "REPORTABLE_US" ||
    fatcaCrsClassification === "REPORTABLE_OTHER";
  const normalizedPhone = formatPhoneNumber(data.grievancePhone);

  return {
    refundPolicyUrl: normalizedHttpsUrl(data.refundPolicyUrl),
    termsOfServiceUrl: normalizedHttpsUrl(data.termsOfServiceUrl),
    privacyPolicyUrl: normalizedHttpsUrl(data.privacyPolicyUrl),
    grievanceEmail: (data.grievanceEmail ?? "").trim().toLowerCase(),
    grievancePhone: normalizedPhone || (data.grievancePhone ?? "").trim(),
    restrictedBusinessDeclaration: true,
    pepStatus,
    pepDetails: pepStatus === "NO" ? null : nullable(data.pepDetails),
    taxResidency,
    taxResidencyCountry: usesForeignResidency
      ? nullable(data.taxResidencyCountry)
      : null,
    // Sensitive values are only sent when the merchant (re-)enters them. The
    // backend never returns the stored value, so the form starts blank.
    foreignTaxIdNumber: usesForeignResidency ? nullable(data.foreignTaxIdNumber) : null,
    fatcaCrsClassification,
    fatcaCrsGiinOrTin: isReportable ? nullable(data.fatcaCrsGiinOrTin) : null,
    fatcaSelfCertificationConfirmed: true,
    transactionMonitoringConsent: true,
    // compatibility: the backend ignores this and writes its own policy version
    complianceVersion: null,
  };
}

/**
 * Maps the response to editable form state. Full tax IDs are never available;
 * only presence/masked metadata is retained for display.
 */
export function toStep8FormData(
  response: ComplianceResponse | null | undefined
): Partial<Step8ComplianceData> {
  if (!response) return {};
  const pepStatus = PEP_STATUSES.includes(response.pepStatus as CompliancePepStatus)
    ? (response.pepStatus as CompliancePepStatus)
    : "";
  const taxResidency = TAX_RESIDENCY_STATUSES.includes(
    response.taxResidency as ComplianceTaxResidencyStatus
  )
    ? (response.taxResidency as ComplianceTaxResidencyStatus)
    : "";
  const fatcaCrsClassification = FATCA_CLASSIFICATIONS.includes(
    response.fatcaCrsClassification as ComplianceFatcaCrsClassification
  )
    ? (response.fatcaCrsClassification as ComplianceFatcaCrsClassification)
    : "";

  return {
    refundPolicyUrl: response.refundPolicyUrl ?? "",
    termsOfServiceUrl: response.termsOfServiceUrl ?? "",
    privacyPolicyUrl: response.privacyPolicyUrl ?? "",
    grievanceEmail: response.grievanceEmail ?? "",
    grievancePhone: response.grievancePhone ?? "",
    restrictedBusinessDeclaration: response.restrictedBusinessDeclaration === true,
    pepStatus,
    pepDetails: response.pepDetails ?? "",
    taxResidency,
    taxResidencyCountry: response.taxResidencyCountry ?? "",
    // Never hydrate a full/masked identifier into an editable input.
    foreignTaxIdNumber: "",
    fatcaCrsClassification,
    fatcaCrsGiinOrTin: "",
    fatcaSelfCertificationConfirmed:
      response.fatcaSelfCertificationConfirmed === true,
    transactionMonitoringConsent: response.transactionMonitoringConsent === true,
    complianceVersion: response.complianceVersion ?? undefined,
    consentTimestamp: response.consentTimestamp ?? undefined,
    hasForeignTaxId: response.hasForeignTaxId === true,
    foreignTaxIdNumberMasked: response.foreignTaxIdNumberMasked ?? null,
    hasFatcaCrsGiinOrTin: response.hasFatcaCrsGiinOrTin === true,
    fatcaCrsGiinOrTinMasked: response.fatcaCrsGiinOrTinMasked ?? null,
    pepEnhancedReviewRequired: response.pepEnhancedReviewRequired === true,
    restrictedBusinessDeclarationAt:
      response.restrictedBusinessDeclarationAt ?? undefined,
    pepDeclarationAt: response.pepDeclarationAt ?? undefined,
    fatcaCertificationAt: response.fatcaCertificationAt ?? undefined,
    transactionMonitoringConsentAt:
      response.transactionMonitoringConsentAt ?? undefined,
    step8Status: response.step8Status,
  };
}

export function getCompliance(reference: string): Promise<ComplianceResponse | null> {
  return axiosInstance
    .get<ApiResponse<ComplianceResponse>>(API_ENDPOINTS.compliance(reference))
    .then((response) => response.data.data)
    .catch((error) => {
      // A missing details row is a 404; treat it as "nothing saved yet" so the
      // form still renders. Ownership failures are also 404 by design and are
      // handled by the query error path when the save is attempted.
      if (error instanceof AxiosError && error.response?.status === 404) return null;
      throw error;
    });
}

export function createCompliance(
  reference: string,
  payload: ComplianceRequest
): Promise<ComplianceResponse> {
  return axiosInstance
    .post<ApiResponse<ComplianceResponse>>(API_ENDPOINTS.compliance(reference), payload)
    .then((response) => response.data.data);
}

export function updateCompliance(
  reference: string,
  payload: ComplianceRequest
): Promise<ComplianceResponse> {
  return axiosInstance
    .put<ApiResponse<ComplianceResponse>>(API_ENDPOINTS.compliance(reference), payload)
    .then((response) => response.data.data);
}

export function isComplianceCompleted(
  response: ComplianceResponse | null | undefined
): boolean {
  return response?.step8Status === "COMPLETED";
}

export function complianceFieldErrors(error: unknown): Record<string, string> {
  return getApiFieldErrors(error);
}

/** Redacts any sensitive value that a proxy or unexpected error might echo. */
export function safeComplianceErrorMessage(
  error: unknown,
  sensitiveValues: Array<string | undefined>
): string {
  let message = getApiErrorMessage(error);
  for (const value of sensitiveValues) {
    const trimmed = (value ?? "").trim();
    if (trimmed.length < 3) continue;
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    message = message.replace(new RegExp(escaped, "g"), "[sensitive value]");
  }
  return message;
}
