import type {
  ComplianceFatcaCrsClassification,
  CompliancePepStatus,
  ComplianceStepStatus,
  ComplianceTaxResidencyStatus,
  OnboardingLifecycleStatus,
} from "../../compliance/types";

export interface ReviewStepProgress {
  stepNumber: number;
  stepStatus: ComplianceStepStatus;
  completedAt: string | null;
}

export interface ReviewMissingItem {
  step: number;
  label: string;
  message: string;
}

export interface ReviewCompletion {
  completedSteps: number;
  totalSteps: number;
  canSubmit: boolean;
  missingItems: ReviewMissingItem[];
}

export interface ReviewDocument {
  id: number;
  onboardingId: number;
  signatoryId?: number | null;
  documentType: string;
  documentCategory: string;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  uploadStatus: string;
  verificationStatus: string;
  uploadedAt: string;
}

export interface AccountVerificationReview {
  email: string | null;
  mobile: string | null;
  emailVerified: boolean;
  mobileVerified: boolean;
  emailVerifiedAt: string | null;
  mobileVerifiedAt: string | null;
  agreementConsentStatus: null;
}

export interface BusinessProfileReview {
  brandName: string | null;
  businessCategory: string | null;
  industrySubcategory: string | null;
  websiteUrl: string | null;
  mobileAppUrl: string | null;
  businessDescription: string | null;
  expectedMonthlyVolume: string | null;
  averageTransactionValue: number | null;
}

export interface CompanyDetailsReview {
  legalEntityName: string | null;
  entityType: string | null;
  cinOrLlpin: string | null;
  entityPanMasked: string | null;
  gstin: string | null;
  incorporationDate: string | null;
  registryVerificationStatus: string | null;
  registryProvider: string | null;
  registryVerifiedAt: string | null;
  companyStatus: string | null;
}

export interface ReviewAddress {
  addressLine: string | null;
  addressLine2: string | null;
  landmark: string | null;
  city: string | null;
  state: string | null;
  pinCode: string | null;
}

export interface BusinessAddressReview {
  registeredAddress: ReviewAddress | null;
  operatingAddress: ReviewAddress | null;
  operatingAddressSame: boolean;
}

export interface SignatoryKycReview {
  signatoryName: string | null;
  designation: string | null;
  kycStatus: string | null;
  panVerificationStatus: string | null;
  aadhaarVerificationStatus: string | null;
  panMasked: string | null;
  aadhaarMasked: string | null;
  signatoryPanDocumentName: string | null;
  requiredKycDocumentsPresent: boolean;
  documents: ReviewDocument[];
}

export interface ReviewDocumentRequirement {
  documentType: string;
  label: string;
  required: boolean;
  uploaded: boolean;
}

export interface ReviewUbo {
  id: number;
  fullName: string;
  panMasked: string;
  ownershipPercentage: number;
  pep: boolean;
  directorId: number | null;
}

export interface KybDocumentsReview {
  corporateKybStatus: string | null;
  certificateOfIncorporation?: boolean;
  moaAoa?: boolean;
  boardResolution?: boolean;
  companyPan?: boolean;
  gstRegistrationCertificate?: boolean;
  kybDocuments?: ReviewDocument[];
  beneficialOwnerSummary?: {
    numberOfDeclaredUbos: number;
    totalHolding: number;
    noSingleIndividualHoldsThreshold: boolean;
  };
  numberOfDeclaredUbos?: number;
  totalUboHolding?: number;
  noSingleIndividualHoldsThreshold?: boolean;
  ubos?: ReviewUbo[];
  entityType?: string | null;
  companySpecificDocumentFlagsApplicable?: boolean;
  documentRequirements?: ReviewDocumentRequirement[];
}

/**
 * Review bank section uses `bankVerificationStatus` (not the save response's
 * `verificationStatus`). Keep both optional so older payloads remain readable.
 */
export interface SettlementBankReview {
  bankName: string | null;
  accountType: string | null;
  accountNumberMasked: string | null;
  ifsc: string | null;
  branchName: string | null;
  bankVerificationStatus: string | null;
  bankVerificationProvider: string | null;
  bankVerificationReference: string | null;
  verifiedAt: string | null;
}

export interface CompliancePoliciesReview {
  pepStatus: CompliancePepStatus | null;
  pepDetails: string | null;
  pepEnhancedReviewRequired: boolean;
  pepDeclarationAt: string | null;
  taxResidency: ComplianceTaxResidencyStatus | null;
  taxResidencyCountry: string | null;
  hasForeignTaxId: boolean;
  foreignTaxIdNumberMasked: string | null;
  refundPolicyUrl: string | null;
  termsOfServiceUrl: string | null;
  privacyPolicyUrl: string | null;
  grievanceEmail: string | null;
  grievancePhone: string | null;
  fatcaCrsClassification: ComplianceFatcaCrsClassification | null;
  hasFatcaCrsGiinOrTin: boolean;
  fatcaCrsGiinOrTinMasked: string | null;
  fatcaSelfCertificationConfirmed: boolean;
  fatcaCertificationAt: string | null;
  fatcaPolicyVersion: string | null;
  restrictedBusinessDeclaration: boolean;
  restrictedBusinessDeclarationAt: string | null;
  restrictedBusinessPolicyVersion: string | null;
  transactionMonitoringConsent: boolean;
  transactionMonitoringConsentAt: string | null;
  transactionMonitoringPolicyVersion: string | null;
  complianceVersion: string | null;
  consentTimestamp: string | null;
  externallyVerified: boolean;
}

export interface FinalDeclarationsReview {
  declarationAccepted: boolean;
  authorizedSignatoryConfirmation: boolean;
  declarationAcceptedAt: string | null;
  authorizedSignatoryConfirmedAt: string | null;
  declarationPolicyVersion: string | null;
}

export interface OnboardingReviewResponse {
  onboardingReference: string;
  currentStep?: number;
  currentStage?: number;
  lifecycleStatus: OnboardingLifecycleStatus;
  completion: ReviewCompletion;
  sections: {
    accountVerification: AccountVerificationReview | null;
    businessProfile: BusinessProfileReview | null;
    companyDetails: CompanyDetailsReview | null;
    businessAddress: BusinessAddressReview | null;
    signatoryKyc: SignatoryKycReview | null;
    kybDocuments: KybDocumentsReview | null;
    settlementBank: SettlementBankReview | null;
    compliancePolicies: CompliancePoliciesReview | null;
  };
  finalDeclarations: FinalDeclarationsReview;
  stepProgress: ReviewStepProgress[];
}
