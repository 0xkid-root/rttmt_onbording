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

export interface GstinVerificationDetails {
  gstin?: string | null;
  verificationStatus?: string | null;
  gstinVerificationStatus?: string | null;
  verifiedGstin?: string | null;
  gstinVerifiedGstin?: string | null;
  verificationReference?: string | null;
  gstinVerificationReference?: string | null;
  verifiedAt?: string | null;
  gstinVerifiedAt?: string | null;
  gstinStatus?: string | null;
  status?: string | null;
  legalName?: string | null;
  gstinLegalName?: string | null;
  tradeName?: string | null;
  gstinTradeName?: string | null;
  registrationDate?: string | null;
  gstinRegistrationDate?: string | null;
  constitutionOfBusiness?: string | null;
  gstinConstitutionOfBusiness?: string | null;
  natureOfBusinessConstitution?: string | null;
  gstinNatureOfBusinessConstitution?: string | null;
  taxpayerType?: string | null;
  gstinTaxpayerType?: string | null;
  cancellationDate?: string | null;
  gstinCancellationDate?: string | null;
  businessActivities?: string[] | null;
  gstinBusinessActivities?: string[] | null;
  stateJurisdiction?: string | null;
  gstinStateJurisdiction?: string | null;
  centralJurisdiction?: string | null;
  gstinCentralJurisdiction?: string | null;
  aadhaarVerificationFlag?: string | null;
  gstinAadhaarVerificationFlag?: string | null;
  aadhaarVerificationDate?: string | null;
  gstinAadhaarVerificationDate?: string | null;
  ekycVerificationFlag?: string | null;
  gstinEkycVerificationFlag?: string | null;
  fieldVisitConducted?: string | null;
  gstinFieldVisitConducted?: string | null;
  eInvoiceStatus?: string | null;
  gstinEInvoiceStatus?: string | null;
  compositionRegistration?: string | null;
  gstinCompositionRegistration?: string | null;
  serviceDetails?: Array<{ serviceCode?: string; code?: string; description?: string }> | null;
  gstinServiceDetails?: Array<{ serviceCode?: string; code?: string; description?: string }> | null;
  goodsDetails?: unknown[] | null;
  gstinGoodsDetails?: unknown[] | null;
  [key: string]: unknown;
}

export interface CompanyDetails {
  onboardingReference: string;
  entityType: BusinessEntityType;
  cinNumber: string | null;
  legalEntityName: string | null;
  incorporationDate: string | null;
  companyPanMasked: string | null;
  gstin: string | null;
  registryVerificationStatus: "NOT_STARTED" | "PENDING" | "VERIFIED" | "FAILED" | "UNAVAILABLE" | null;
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
  gstinDetails?: GstinVerificationDetails | null;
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
