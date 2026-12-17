import {
  ApplicationSubmissionRecord,
  OnboardingFormData,
  Step8ComplianceData,
  PepStatus,
  TaxResidencyStatus,
  FatcaCrsClassification,
} from "../types";
import type { SubmitOnboardingResponse } from "../compliance/types";
import { DEFAULT_ONBOARDING_FORM_DATA } from "../mocks/initialData";
import { sanitizeDocumentForStorage } from "../utils/documentHelpers";

const DRAFT_STORAGE_KEY = "rttmt_onboarding_draft_v1";
const LEGACY_DRAFT_STORAGE_KEY = "rtmt_onboarding_draft_v1";
const SUBMISSION_STORAGE_KEY = "rttmt_onboarding_submission_v1";
const LEGACY_SUBMISSION_STORAGE_KEY = "rtmt_onboarding_submission_v1";

interface StoredDraftPayload {
  formData: OnboardingFormData;
  currentStep: number;
  lastUpdated: string;
}

/**
 * Sanitizes sensitive fields before persisting to browser local storage.
 * Passwords, unmasked identity numbers, and raw credentials are NEVER saved to local storage.
 * In-memory temporary blob URLs from documents are cleared since they expire across session reloads.
 */
function sanitizeForStorage(data: OnboardingFormData): OnboardingFormData {
  const cloned: OnboardingFormData = JSON.parse(JSON.stringify(data));

  // Purge passwords
  cloned.step1.password = "";
  cloned.step1.confirmPassword = "";

  // Strip temporary in-memory blob URLs from documents
  if (cloned.step5) {
    if (cloned.step5.panCardDocument) {
      cloned.step5.panCardDocument = sanitizeDocumentForStorage(cloned.step5.panCardDocument);
    }
    if (cloned.step5.identityProofDocument) {
      cloned.step5.identityProofDocument = sanitizeDocumentForStorage(cloned.step5.identityProofDocument);
    }
    if (cloned.step5.addressProofDocument) {
      cloned.step5.addressProofDocument = sanitizeDocumentForStorage(cloned.step5.addressProofDocument);
    }
    if (cloned.step5.identityProofFiles) {
      cloned.step5.identityProofFiles = {
        front: sanitizeDocumentForStorage(cloned.step5.identityProofFiles.front),
        back: sanitizeDocumentForStorage(cloned.step5.identityProofFiles.back),
      };
    }
    if (cloned.step5.addressProofFiles) {
      cloned.step5.addressProofFiles = {
        front: sanitizeDocumentForStorage(cloned.step5.addressProofFiles.front),
        back: sanitizeDocumentForStorage(cloned.step5.addressProofFiles.back),
      };
    }
  }

  if (cloned.step6) {
    // Personal PAN is required only while the user is editing Step 6 and must
    // never be persisted in browser storage or an offline submission draft.
    cloned.step6.beneficialOwners = cloned.step6.beneficialOwners.map((owner) => ({
      ...owner,
      pan: "",
    }));
    if (cloned.step6.businessRegistrationDoc) {
      cloned.step6.businessRegistrationDoc = sanitizeDocumentForStorage(cloned.step6.businessRegistrationDoc);
    }
    if (cloned.step6.constitutionalDoc) {
      cloned.step6.constitutionalDoc = sanitizeDocumentForStorage(cloned.step6.constitutionalDoc);
    }
    if (cloned.step6.boardResolutionDoc) {
      cloned.step6.boardResolutionDoc = sanitizeDocumentForStorage(cloned.step6.boardResolutionDoc);
    }
    if (cloned.step6.companyPanDoc) {
      cloned.step6.companyPanDoc = sanitizeDocumentForStorage(cloned.step6.companyPanDoc);
    }
    if (cloned.step6.gstCertificateDoc) {
      cloned.step6.gstCertificateDoc = sanitizeDocumentForStorage(cloned.step6.gstCertificateDoc);
    }
  }

  if (cloned.step7) {
    // The full account and confirmation values remain in local component state only.
    cloned.step7.accountNumber = "";
    cloned.step7.confirmAccountNumber = "";
    cloned.step7.isBankVerified = false;
    cloned.step7.accountNumberMasked =
      cloned.step7.accountNumberMasked && /^(?:\*{4}|•{4,}|x{4,})\d{4}$/i.test(cloned.step7.accountNumberMasked)
        ? cloned.step7.accountNumberMasked
        : undefined;
  }

  if (cloned.step8) {
    // Foreign tax identifiers and FATCA/CRS GIIN/TIN are write-only secrets.
    // The backend returns only a presence flag and "****"; never persist the
    // plaintext value in browser storage or an offline draft.
    cloned.step8.foreignTaxIdNumber = "";
    cloned.step8.fatcaCrsGiinOrTin = "";
  }

  return cloned;
}

export function saveDraftToStorage(
  data: OnboardingFormData,
  currentStep: number
): void {
  if (typeof window === "undefined") return;

  try {
    const payload: StoredDraftPayload = {
      formData: sanitizeForStorage(data),
      currentStep,
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn("Failed to save draft to localStorage:", err);
  }
}

export function loadDraftFromStorage(): {
  formData: OnboardingFormData;
  currentStep: number;
} | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY) || localStorage.getItem(LEGACY_DRAFT_STORAGE_KEY);
    if (!raw) return null;

    const parsed: StoredDraftPayload = JSON.parse(raw);
    if (!parsed || !parsed.formData) return null;

    const step3Draft = parsed.formData.step3 as OnboardingFormData["step3"] | undefined;
    const savedDemoCompanyData = Boolean(
      step3Draft?.companyDataSource === "DEMO" ||
        (step3Draft?.registrationNumber === "U72900MH2021PTC358912" &&
          step3Draft?.legalEntityName === "RTTMT Technologies Private Limited")
    );
    if (step3Draft && savedDemoCompanyData) {
      step3Draft.companyDataSource = "DEMO";
      step3Draft.isRegistryVerified = false;
      step3Draft.registryVerificationStatus = "NOT_STARTED";
      step3Draft.retrievedDirectors = [];
      step3Draft.companyStatus = undefined;
      step3Draft.companyRegistrationNumber = undefined;
      step3Draft.companyCategory = undefined;
      step3Draft.classOfCompany = undefined;
      step3Draft.companySubCategory = undefined;
      step3Draft.companyEmail = undefined;
      step3Draft.authorisedCapital = undefined;
      step3Draft.paidUpCapital = undefined;
      step3Draft.industry = undefined;
      step3Draft.providerEntityType = undefined;
    }

    // Merge with default data and safely migrate legacy step8 draft keys
    const rawStep8 = (parsed.formData.step8 || {}) as unknown as Record<string, unknown>;
    const migratedStep8: Step8ComplianceData = {
      ...DEFAULT_ONBOARDING_FORM_DATA.step8,
      ...(rawStep8 as unknown as Partial<Step8ComplianceData>),
      transactionMonitoringConsent:
        typeof rawStep8.transactionMonitoringConsent === "boolean"
          ? (rawStep8.transactionMonitoringConsent as boolean)
          : typeof rawStep8.creditCheckConsent === "boolean"
          ? (rawStep8.creditCheckConsent as boolean)
          : DEFAULT_ONBOARDING_FORM_DATA.step8.transactionMonitoringConsent,
      pepStatus:
        typeof rawStep8.pepStatus === "string" && rawStep8.pepStatus
          ? (rawStep8.pepStatus as PepStatus)
          : rawStep8.pepDeclaration === true
          ? ("NO" as const)
          : DEFAULT_ONBOARDING_FORM_DATA.step8.pepStatus,
      fatcaSelfCertificationConfirmed:
        typeof rawStep8.fatcaSelfCertificationConfirmed === "boolean"
          ? (rawStep8.fatcaSelfCertificationConfirmed as boolean)
          : typeof rawStep8.fatcaConsent === "boolean"
          ? (rawStep8.fatcaConsent as boolean)
          : DEFAULT_ONBOARDING_FORM_DATA.step8.fatcaSelfCertificationConfirmed,
      taxResidency:
        typeof rawStep8.taxResidency === "string" && rawStep8.taxResidency
          ? (rawStep8.taxResidency as TaxResidencyStatus)
          : rawStep8.fatcaConsent === true
          ? ("INDIA_ONLY" as const)
          : DEFAULT_ONBOARDING_FORM_DATA.step8.taxResidency,
      fatcaCrsClassification:
        typeof rawStep8.fatcaCrsClassification === "string" && rawStep8.fatcaCrsClassification
          ? (rawStep8.fatcaCrsClassification as FatcaCrsClassification)
          : rawStep8.fatcaConsent === true
          ? ("NON_REPORTABLE" as const)
          : DEFAULT_ONBOARDING_FORM_DATA.step8.fatcaCrsClassification,
    };

    const merged: OnboardingFormData = {
      ...DEFAULT_ONBOARDING_FORM_DATA,
      ...parsed.formData,
      step1: {
        ...DEFAULT_ONBOARDING_FORM_DATA.step1,
        ...parsed.formData.step1,
        password: "",
        confirmPassword: "",
      },
      step2: {
        ...DEFAULT_ONBOARDING_FORM_DATA.step2,
        ...(parsed.formData.step2 || {}),
        brandName: parsed.formData.step2?.brandName ?? "",
        businessCategory: parsed.formData.step2?.businessCategory ?? "",
        subCategory: parsed.formData.step2?.subCategory ?? "",
        websiteUrl: parsed.formData.step2?.websiteUrl ?? "",
        mobileAppUrl: parsed.formData.step2?.mobileAppUrl ?? "",
        businessDescription: parsed.formData.step2?.businessDescription ?? "",
        expectedMonthlyVolume: parsed.formData.step2?.expectedMonthlyVolume ?? "",
        averageTransactionValue: parsed.formData.step2?.averageTransactionValue ?? "",
      },
      step8: migratedStep8,
    };

    const sanitizedFormData = sanitizeForStorage(merged);
    const currentStep = parsed.currentStep || 1;
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
      formData: sanitizedFormData,
      currentStep,
      lastUpdated: parsed.lastUpdated || new Date().toISOString(),
    } satisfies StoredDraftPayload));
    localStorage.removeItem(LEGACY_DRAFT_STORAGE_KEY);
    return { formData: sanitizedFormData, currentStep };
  } catch (err) {
    console.warn("Failed to parse stored draft from localStorage:", err);
    return null;
  }
}

export function clearDraftFromStorage(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    localStorage.removeItem(LEGACY_DRAFT_STORAGE_KEY);
  } catch (err) {
    console.warn("Failed to clear draft from localStorage:", err);
  }
}

/**
 * Persists the real submission response so the status screen can display the
 * backend-owned onboarding reference. No synthetic reference is ever created.
 */
export function saveSubmittedApplicationRecord(
  formData: OnboardingFormData,
  submission: SubmitOnboardingResponse
): ApplicationSubmissionRecord {
  const submittedAt = submission.submittedAt || new Date().toISOString();
  const declarationRecordedAt =
    submission.declarationAcceptedAt || submittedAt;

  const record: ApplicationSubmissionRecord = {
    referenceId: submission.onboardingReference,
    // POST /submit is the only endpoint that sets SUBMITTED. There is no
    // public admin endpoint to move the application to UNDER_REVIEW yet.
    applicationStatus: "SUBMITTED",
    submittedAt,
    merchantName: formData.step2.brandName || "Merchant Onboarding Applicant",
    legalEntityName:
      formData.step3.legalEntityName || formData.step2.brandName || "Registered Entity",
    entityType: formData.step3.entityType,
    contactEmail: formData.step1.email,
    contactPhone: formData.step1.phone,
    formData: sanitizeForStorage(formData),
    timeline: [
      {
        id: "submission-received",
        event: "Application Submitted to RTTMT",
        description: `Onboarding packet accepted and locked under reference ${submission.onboardingReference}.`,
        timestamp: submittedAt,
        status: "COMPLETED",
      },
      {
        id: "compliance-recorded",
        event: "Statutory Declarations Recorded",
        description:
          "Final merchant declarations and compliance consent were accepted and server-timestamped.",
        timestamp: declarationRecordedAt,
        status: "COMPLETED",
      },
      {
        id: "underwriting",
        event: "Underwriting & Risk Review",
        description:
          "RTTMT review of the submitted merchant profile, documents, and compliance declarations is pending.",
        timestamp: "Pending",
        status: "CURRENT",
      },
      {
        id: "activation",
        event: "Settlement Account Activation & Live MID",
        description:
          "Production credentials and merchant portal activation are issued after approval.",
        timestamp: "Pending",
        status: "PENDING",
      },
    ],
  };

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(SUBMISSION_STORAGE_KEY, JSON.stringify(record));
      clearDraftFromStorage();
    } catch (err) {
      console.warn("Failed to save submission record:", err);
    }
  }

  return record;
}

export function getSubmittedApplication(): ApplicationSubmissionRecord | null {
  if (typeof window === "undefined") return null;

  try {
    const raw =
      localStorage.getItem(SUBMISSION_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_SUBMISSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.referenceId !== "string" ||
      !parsed.referenceId.trim() ||
      typeof parsed.submittedAt !== "string" ||
      !parsed.formData ||
      typeof parsed.formData !== "object"
    ) {
      return null;
    }
    const sanitized: ApplicationSubmissionRecord = {
      ...parsed,
      formData: sanitizeForStorage(parsed.formData as OnboardingFormData),
    } as ApplicationSubmissionRecord;
    localStorage.setItem(SUBMISSION_STORAGE_KEY, JSON.stringify(sanitized));
    localStorage.removeItem(LEGACY_SUBMISSION_STORAGE_KEY);
    return sanitized;
  } catch (err) {
    console.warn("Failed to load submitted application:", err);
    return null;
  }
}
