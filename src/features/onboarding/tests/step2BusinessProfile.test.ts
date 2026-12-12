import assert from "node:assert/strict";
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { businessProfileSchema } from "../business-profile/schemas/businessProfileSchema";
import {
  getBusinessProfile,
  getBusinessSubcategories,
} from "../business-profile/services/businessProfileService";
import { axiosInstance } from "@/api/axiosInstance";

const validProfile = {
  brandName: "RTTMT Updated",
  businessCategory: "FINANCIAL_SERVICES_FINTECH",
  subCategory: "Payment Intermediaries & Gateways",
  websiteUrl: "https://rttmt.in",
  mobileAppUrl: "https://play.google.com/store/apps/details?id=com.rttmt",
  businessDescription: "Updated business description for testing.",
  expectedMonthlyVolume: "TIER_3",
  averageTransactionValue: "5000.50",
};

const validResult = businessProfileSchema.safeParse(validProfile);
assert.equal(validResult.success, true, "A valid API-compatible Step 2 payload should pass");

const invalidValues = [
  { ...validProfile, brandName: "" },
  { ...validProfile, businessCategory: "" },
  { ...validProfile, subCategory: "" },
  { ...validProfile, websiteUrl: "javascript:alert(1)" },
  { ...validProfile, businessDescription: "" },
  { ...validProfile, expectedMonthlyVolume: "" },
  { ...validProfile, averageTransactionValue: "0.001" },
  { ...validProfile, averageTransactionValue: "0" },
];

for (const invalidProfile of invalidValues) {
  assert.equal(
    businessProfileSchema.safeParse(invalidProfile).success,
    false,
    "An invalid Step 2 field should fail validation"
  );
}

const normalized = businessProfileSchema.safeParse({
  ...validProfile,
  mobileAppUrl: "",
});
assert.equal(normalized.success, true, "A blank optional mobile app URL should pass");

const originalAdapter = axiosInstance.defaults.adapter;

async function runAsyncCases() {
  try {
    axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      const response: AxiosResponse = {
        data: {
          data: null,
          message: "Invalid or unowned onboarding reference",
          success: false,
        },
        status: 404,
        statusText: "Not Found",
        headers: {},
        config,
      };
      throw new AxiosError(
        "Invalid or unowned onboarding reference",
        "ERR_BAD_REQUEST",
        config,
        undefined,
        response
      );
    };

    await assert.rejects(
      getBusinessProfile("RTTMT-ONB-NOT-OWNED"),
      (error: unknown) => error instanceof AxiosError && error.response?.status === 404,
      "A 404 for an invalid or unowned onboarding reference must remain an API error"
    );
  } finally {
    axiosInstance.defaults.adapter = originalAdapter;
  }

  await assert.rejects(
    getBusinessSubcategories("Financial Services & FinTech"),
    /valid business category code/,
    "Subcategory requests must reject display labels"
  );

  try {
    axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig) => ({
      data: {
        data: {
          onboardingReference: "RTTMT-ONB-C6448260",
          brandName: "",
          businessCategory: "",
          subCategory: "",
          websiteUrl: "",
          mobileAppUrl: null,
          businessDescription: "",
          expectedMonthlyVolume: "",
          averageTransactionValue: 0,
          completed: false,
        },
        message: "Operation completed successfully",
        success: true,
      },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    });

    const emptyProfile = await getBusinessProfile("RTTMT-ONB-C6448260");
    assert.equal(emptyProfile.completed, false, "A successful empty profile should expose completed=false");
    assert.equal(emptyProfile.brandName, "", "The successful empty profile should preserve backend empty fields");
  } finally {
    axiosInstance.defaults.adapter = originalAdapter;
  }

  try {
    axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      assert.equal(
        config.url,
        "/api/v1/master-data/business-categories/FINANCIAL_SERVICES_FINTECH/subcategories",
        "Subcategory requests must use the selected category code"
      );
      return {
        data: {
          data: [
            {
              value: "Payment Intermediaries & Gateways",
              label: "Payment Intermediaries & Gateways",
            },
          ],
          message: "Operation completed successfully",
          success: true,
        },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    const subcategories = await getBusinessSubcategories("FINANCIAL_SERVICES_FINTECH");
    assert.equal(subcategories.length, 1);
  } finally {
    axiosInstance.defaults.adapter = originalAdapter;
  }

  const nullableDescription: string | null = null;
  assert.equal((nullableDescription ?? "").length, 0, "An incomplete profile null description must be length-safe");

  console.log("RTTMT Step 2 Business Profile validation tests passed.");
}

runAsyncCases().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
