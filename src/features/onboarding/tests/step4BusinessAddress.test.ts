import assert from "node:assert/strict";
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { axiosInstance } from "@/api/axiosInstance";
import { DEFAULT_ONBOARDING_FORM_DATA } from "../mocks/initialData";
import { step4BusinessAddressSchema } from "../schemas";
import {
  getBusinessAddress,
  saveBusinessAddress,
} from "../business-address/services/businessAddressService";

const originalAdapter = axiosInstance.defaults.adapter;

async function runTests() {
  assert.equal(DEFAULT_ONBOARDING_FORM_DATA.step4.registeredAddress.line1, "");
  assert.equal(DEFAULT_ONBOARDING_FORM_DATA.step4.registeredAddress.city, "");
  assert.equal(DEFAULT_ONBOARDING_FORM_DATA.step4.registeredAddress.state, "");
  assert.equal(DEFAULT_ONBOARDING_FORM_DATA.step4.registeredAddress.postalCode, "");

  const emptyResult = step4BusinessAddressSchema.safeParse({
    registeredAddress: DEFAULT_ONBOARDING_FORM_DATA.step4.registeredAddress,
    isOperatingAddressSame: true,
    operatingAddress: null,
  });
  assert.equal(emptyResult.success, false, "Required registered address fields must fail validation");

  const invalidPin = step4BusinessAddressSchema.safeParse({
    registeredAddress: {
      line1: "Office Address",
      line2: "",
      landmark: "",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "123",
    },
    isOperatingAddressSame: true,
    operatingAddress: null,
  });
  assert.equal(invalidPin.success, false, "A PIN code must contain exactly six digits");

  const validSameAddress = step4BusinessAddressSchema.safeParse({
    registeredAddress: {
      line1: "Office Address",
      line2: "",
      landmark: "",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400069",
    },
    isOperatingAddressSame: true,
    operatingAddress: null,
  });
  assert.equal(validSameAddress.success, true, "Same-address payload should validate");

  const missingOperatingAddress = step4BusinessAddressSchema.safeParse({
    registeredAddress: {
      line1: "Registered Address",
      line2: "",
      landmark: "",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400069",
    },
    isOperatingAddressSame: false,
    operatingAddress: null,
  });
  assert.equal(missingOperatingAddress.success, false, "Separate address requires operatingAddress");

  try {
    axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => ({
      data: {
        data: {
          onboardingReference: "RTTMT-ONB-TEST",
          registeredAddress: null,
          operatingAddress: null,
          isOperatingAddressSame: true,
          completed: false,
        },
        success: true,
      },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    });

    const emptyAddress = await getBusinessAddress("RTTMT-ONB-TEST");
    assert.equal(emptyAddress.completed, false);
    assert.equal(emptyAddress.registeredAddress, null);
  } finally {
    axiosInstance.defaults.adapter = originalAdapter;
  }

  try {
    axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
      assert.equal(config.url, "/api/v1/onboarding/RTTMT-ONB-TEST/business-address");
      assert.deepEqual(JSON.parse(config.data), {
        registeredAddress: {
          line1: "Office Address",
          line2: "",
          landmark: "",
          city: "Mumbai",
          state: "Maharashtra",
          postalCode: "400069",
        },
        operatingAddress: null,
        isOperatingAddressSame: true,
      });
      return {
        data: {
          data: {
            onboardingReference: "RTTMT-ONB-TEST",
            registeredAddress: {
              line1: "Office Address",
              line2: "",
              landmark: "",
              city: "Mumbai",
              state: "Maharashtra",
              postalCode: "400069",
            },
            operatingAddress: {
              line1: "Office Address",
              line2: "",
              landmark: "",
              city: "Mumbai",
              state: "Maharashtra",
              postalCode: "400069",
            },
            isOperatingAddressSame: true,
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

    const saved = await saveBusinessAddress("RTTMT-ONB-TEST", {
      registeredAddress: {
        line1: "Office Address",
        line2: "",
        landmark: "",
        city: "Mumbai",
        state: "Maharashtra",
        postalCode: "400069",
      },
      operatingAddress: null,
      isOperatingAddressSame: true,
    });
    assert.equal(saved.completed, true);
  } finally {
    axiosInstance.defaults.adapter = originalAdapter;
  }

  try {
    axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
      const response: AxiosResponse = {
        data: { message: "Invalid business address", success: false },
        status: 400,
        statusText: "Bad Request",
        headers: {},
        config,
      };
      throw new AxiosError("Invalid business address", "ERR_BAD_REQUEST", config, undefined, response);
    };

    await assert.rejects(
      saveBusinessAddress("RTTMT-ONB-TEST", {
        registeredAddress: {
          line1: "",
          line2: "",
          landmark: "",
          city: "",
          state: "",
          postalCode: "",
        },
        operatingAddress: null,
        isOperatingAddressSame: true,
      }),
      (error: unknown) => error instanceof AxiosError && error.response?.status === 400
    );
  } finally {
    axiosInstance.defaults.adapter = originalAdapter;
  }

  console.log("RTTMT Step 4 Business Address API tests passed.");
}

runTests().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
