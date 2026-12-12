import assert from "node:assert/strict";
import type { InternalAxiosRequestConfig, AxiosResponse } from "axios";
import { axiosInstance } from "@/api/axiosInstance";
import { DEFAULT_ONBOARDING_FORM_DATA } from "../mocks/initialData";
import {
  getCompanyDetails,
  saveCompanyDetails,
  verifyCin,
  verifyGstin,
} from "../company-details/services/companyDetailsService";

const originalAdapter = axiosInstance.defaults.adapter;

async function runTests() {
  assert.equal(DEFAULT_ONBOARDING_FORM_DATA.step3.registrationNumber, "", "New onboarding CIN/LLPIN must start empty");
  assert.equal(DEFAULT_ONBOARDING_FORM_DATA.step3.legalEntityName, "", "New onboarding legal name must start empty");
  assert.equal(DEFAULT_ONBOARDING_FORM_DATA.step3.incorporationDate, "", "New onboarding incorporation date must start empty");
  assert.equal(DEFAULT_ONBOARDING_FORM_DATA.step3.panNumber, "", "New onboarding Company PAN must start empty");
  assert.equal(DEFAULT_ONBOARDING_FORM_DATA.step3.gstin, "", "New onboarding GSTIN must start empty");

  try {
    axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
      if (config.url?.endsWith("/company-details")) {
        return {
          data: {
            data: {
              onboardingReference: "RTTMT-ONB-TEST",
              entityType: "PRIVATE_LIMITED",
              cinNumber: "U62013MH2021PTC362311",
              legalEntityName: "AT MOON VENTURES PRIVATE LIMITED",
              incorporationDate: "2021-06-17",
              companyPanMasked: "XXXXXXXXX",
              gstin: "09AAVCA3496N1ZM",
              registryVerificationStatus: "VERIFIED",
              companyStatus: "Active",
              directors: [],
              completed: true,
            },
            success: true,
          },
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }
      throw new Error(`Unexpected GET URL: ${config.url}`);
    };

    const details = await getCompanyDetails("RTTMT-ONB-TEST");
    assert.equal(details.cinNumber, "U62013MH2021PTC362311");
    assert.equal(details.completed, true);
    assert.equal(details.companyPanMasked, "XXXXXXXXX");
  } finally {
    axiosInstance.defaults.adapter = originalAdapter;
  }

  try {
    axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
      assert.equal(config.params.entityType, "PRIVATE_LIMITED");
      assert.equal(config.params.cinNumber, "U62013MH2021PTC362311");
      assert.equal(config.url, "/api/v1/onboarding/RTTMT-ONB-TEST/company-details/verify-cin");
      return {
        data: {
          data: {
            onboardingReference: "RTTMT-ONB-TEST",
            entityType: "PRIVATE_LIMITED",
            cinNumber: "U62013MH2021PTC362311",
            legalEntityName: "AT MOON VENTURES PRIVATE LIMITED",
            incorporationDate: "2021-06-17",
            companyPanMasked: null,
            gstin: null,
            registryVerificationStatus: "VERIFIED",
            companyStatus: "Active",
            companyRegistrationNumber: "362311",
            companyCategory: "Company limited by shares",
            classOfCompany: "Private Company",
            companySubCategory: "Indian Non-Government Company",
            companyEmail: "rakeshwarr@gmail.com",
            authorisedCapital: "₹150,000,000",
            paidUpCapital: "₹5,100,000",
            industry: "AIR Transport",
            directors: [
              {
                dinNumber: "08893835",
                fullName: "KAPIL SONI",
                designation: "Director",
                appointmentDate: "2021-06-17",
                directorStatus: null,
                disqualified1642: "No",
                dinDeactivated: "No",
              },
            ],
            completed: false,
          },
          success: true,
        },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    const cin = await verifyCin(
      "RTTMT-ONB-TEST",
      "PRIVATE_LIMITED",
      "U62013MH2021PTC362311"
    );
    assert.equal(cin.completed, false);
    assert.equal(cin.registryVerificationStatus, "VERIFIED");
    assert.equal(cin.directors[0].directorStatus, null);
  } finally {
    axiosInstance.defaults.adapter = originalAdapter;
  }

  try {
    axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
      assert.equal(config.params.gstinNumber, "09AAVCA3496N1ZM");
      assert.equal(config.url, "/api/v1/onboarding/RTTMT-ONB-TEST/company-details/verify-gstin");
      return {
        data: {
          data: {
            onboardingReference: "RTTMT-ONB-TEST",
            gstin: "09AAVCA3496N1ZM",
            gstinVerificationStatus: "VERIFIED",
            gstinVerifiedGstin: "09AAVCA3496N1ZM",
            gstinVerificationReference: "test-reference",
            gstinVerifiedAt: "2026-12-12T00:00:00Z",
          },
          success: true,
        },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    const gstin = await verifyGstin("RTTMT-ONB-TEST", "09AAVCA3496N1ZM");
    assert.equal(gstin.gstinVerifiedGstin, "09AAVCA3496N1ZM");
  } finally {
    axiosInstance.defaults.adapter = originalAdapter;
  }

  try {
    axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
      assert.equal(config.url, "/api/v1/onboarding/RTTMT-ONB-TEST/company-details");
      assert.deepEqual(config.data, JSON.stringify({
        entityType: "PRIVATE_LIMITED",
        cinNumber: "U62013MH2021PTC362311",
        legalEntityName: "AT MOON VENTURES PRIVATE LIMITED",
        incorporationDate: "2021-06-17",
        companyPan: "AAVCA3496N",
        gstin: "09AAVCA3496N1ZM",
      }));
      return {
        data: {
          data: {
            onboardingReference: "RTTMT-ONB-TEST",
            entityType: "PRIVATE_LIMITED",
            cinNumber: "U62013MH2021PTC362311",
            completed: true,
          },
          success: true,
        },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    await saveCompanyDetails("RTTMT-ONB-TEST", {
      entityType: "PRIVATE_LIMITED",
      cinNumber: "U62013MH2021PTC362311",
      legalEntityName: "AT MOON VENTURES PRIVATE LIMITED",
      incorporationDate: "2021-06-17",
      companyPan: "AAVCA3496N",
      gstin: "09AAVCA3496N1ZM",
    });
  } finally {
    axiosInstance.defaults.adapter = originalAdapter;
  }

  console.log("RTTMT Step 3 Company Details API tests passed.");
}

runTests().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
