export type CompliancePepStatus = "NO" | "YES" | "UNKNOWN";
export type ComplianceTaxResidencyStatus = "INDIA_ONLY" | "OTHER";
export type ComplianceFatcaCrsClassification =
  | "NON_REPORTABLE"
  | "REPORTABLE_US"
  | "REPORTABLE_OTHER"
  | "EXEMPT";
export type ComplianceStepStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

/**
 * Exact request contract for
 * `POST|PUT /api/v1/onboarding/{reference}/compliance`.
 * `complianceVersion` is legacy and ignored by the backend.
 */
export interface ComplianceRequest {
  refundPolicyUrl: string;
  termsOfServiceUrl: string;
  privacyPolicyUrl: string;
  grievanceEmail: string;
  grievancePhone: string;
  restrictedBusinessDeclaration: true;
  pepStatus: CompliancePepStatus;
  pepDetails?: string | null;
  taxResidency: ComplianceTaxResidencyStatus;
  taxResidencyCountry?: string | null;
  foreignTaxIdNumber?: string | null;
  fatcaCrsClassification: ComplianceFatcaCrsClassification;
  fatcaCrsGiinOrTin?: string | null;
  fatcaSelfCertificationConfirmed: true;
  transactionMonitoringConsent: true;
  complianceVersion?: string | null;
}

/**
 * Step 8 response. Sensitive identifiers are never returned in full; only the
 * presence booleans and `"****"` masks are available.
 */
export interface ComplianceResponse {
  refundPolicyUrl: string | null;
  termsOfServiceUrl: string | null;
  privacyPolicyUrl: string | null;
  grievanceEmail: string | null;
  grievancePhone: string | null;
  restrictedBusinessDeclaration: boolean;
  restrictedBusinessDeclarationAt: string | null;
  restrictedBusinessPolicyVersion: string | null;
  pepStatus: CompliancePepStatus | null;
  pepDetails: string | null;
  pepEnhancedReviewRequired: boolean;
  pepDeclarationAt: string | null;
  taxResidency: ComplianceTaxResidencyStatus | null;
  taxResidencyCountry: string | null;
  hasForeignTaxId: boolean;
  foreignTaxIdNumberMasked: string | null;
  fatcaCrsClassification: ComplianceFatcaCrsClassification | null;
  hasFatcaCrsGiinOrTin: boolean;
  fatcaCrsGiinOrTinMasked: string | null;
  fatcaSelfCertificationConfirmed: boolean;
  fatcaCertificationAt: string | null;
  fatcaPolicyVersion: string | null;
  externallyVerified: boolean;
  transactionMonitoringConsent: boolean;
  transactionMonitoringConsentAt: string | null;
  transactionMonitoringPolicyVersion: string | null;
  complianceVersion: string | null;
  consentTimestamp: string | null;
  step8Status: ComplianceStepStatus;
}

/** Response returned by `POST /api/v1/onboarding/{reference}/submit`. */
export type OnboardingLifecycleStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "NEEDS_CORRECTION"
  | "APPROVED"
  | "REJECTED";

export interface SubmitOnboardingRequest {
  declarationAccepted: true;
  authorizedSignatoryConfirmation: true;
}

export interface SubmitOnboardingResponse {
  onboardingReference: string;
  lifecycleStatus: OnboardingLifecycleStatus;
  step9Status: ComplianceStepStatus;
  currentStep: number;
  currentStage: number;
  submittedAt: string | null;
  declarationAccepted: boolean;
  authorizedSignatoryConfirmation: boolean;
  declarationAcceptedAt: string | null;
  authorizedSignatoryConfirmedAt: string | null;
  declarationPolicyVersion: string | null;
  alreadySubmitted: boolean;
}
