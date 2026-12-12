import type { BusinessEntityType } from "@/features/onboarding/types";

export interface CompanyDirector {
  dinNumber: string | null;
  fullName: string | null;
  designation: string | null;
  appointmentDate: string | null;
  directorStatus: string | null;
  source: string | null;
  retrievedAt?: string | null;
  disqualified1642: string | null;
  dinDeactivated: string | null;
}

export interface CompanyDetails {
  onboardingReference: string;
  entityType: BusinessEntityType;
  cinNumber: string | null;
  legalEntityName: string | null;
  incorporationDate: string | null;
  companyPanMasked: string | null;
  gstin: string | null;
  registryVerificationStatus: "NOT_STARTED" | "PENDING" | "VERIFIED" | "FAILED" | null;
  companyStatus: string | null;
  registryProvider: string | null;
  registryVerifiedAt?: string | null;
  registryVerificationReference?: string | null;
  companyRegistrationNumber: string | null;
  companyCategory: string | null;
  classOfCompany: string | null;
  companySubCategory: string | null;
  companyEmail: string | null;
  lastBalanceSheetDate: string | null;
  lastAgmDate: string | null;
  authorisedCapital: string | null;
  paidUpCapital: string | null;
  industry: string | null;
  providerEntityType: string | null;
  directors: CompanyDirector[];
  completed: boolean;
}

export type CinVerificationResponse = CompanyDetails;

export interface GstinVerificationResponse {
  onboardingReference: string;
  gstin: string;
  gstinVerificationStatus: "VERIFIED" | "FAILED" | "NOT_STARTED";
  gstinVerifiedGstin: string | null;
  gstinVerificationReference: string | null;
  gstinVerifiedAt: string | null;
  gstinStatus: string | null;
  gstinLegalName: string | null;
  gstinTradeName: string | null;
  gstinRegistrationDate: string | null;
  gstinConstitutionOfBusiness: string | null;
  gstinNatureOfBusinessConstitution: string | null;
  gstinTaxpayerType: string | null;
  gstinCancellationDate: string | null;
  gstinBusinessActivities: string[];
  gstinStateJurisdiction: string | null;
  gstinCentralJurisdiction: string | null;
  gstinAadhaarVerificationFlag: string | null;
  gstinAadhaarVerificationDate: string | null;
  gstinEkycVerificationFlag: string | null;
  gstinFieldVisitConducted: string | null;
  gstinEInvoiceStatus: string | null;
  gstinCompositionRegistration: string | null;
  gstinServiceDetails: Array<{ serviceCode: string; description: string }> | null;
  gstinGoodsDetails: unknown[] | null;
}

export interface SaveCompanyDetailsRequest {
  entityType: BusinessEntityType;
  cinNumber: string;
  legalEntityName: string;
  incorporationDate: string;
  companyPan: string;
  gstin: string;
}
