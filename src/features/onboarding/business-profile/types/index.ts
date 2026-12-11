export interface BusinessCategory {
  code: string;
  label: string;
}

export interface BusinessSubcategory {
  value: string;
  label: string;
}

export interface MonthlyTransactionVolume {
  code: string;
  label: string;
}

export interface BusinessProfile {
  onboardingReference: string;
  brandName: string | null;
  businessCategory: string | null;
  subCategory: string | null;
  websiteUrl: string | null;
  mobileAppUrl: string | null;
  businessDescription: string | null;
  expectedMonthlyVolume: string | null;
  averageTransactionValue: number | null;
  completed: boolean;
}

export interface SaveBusinessProfileRequest {
  brandName: string;
  businessCategory: string;
  subCategory: string;
  websiteUrl: string;
  mobileAppUrl: string | null;
  businessDescription: string;
  expectedMonthlyVolume: string;
  averageTransactionValue: number;
}
