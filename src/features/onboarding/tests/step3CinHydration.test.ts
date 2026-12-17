import assert from "node:assert/strict";
import { DEFAULT_ONBOARDING_FORM_DATA, SAMPLE_DEMO_FORM_DATA } from "../mocks/initialData";
import { loadDraftFromStorage, saveDraftToStorage } from "../services/storageService";
import {
  companyDetailsHydrationKey,
  toStep3CompanyDetailsFromBackend,
  toStep3CompanyDetailsFromCinVerification,
} from "../company-details/utils/companyDetailsHydration";
import type { CompanyDetails } from "../company-details/types";
import type { OnboardingFormData } from "../types";

function backendDetails(overrides: Partial<CompanyDetails> = {}): CompanyDetails {
  return {
    onboardingReference: "RTTMT-CIN-TEST",
    entityType: "PRIVATE_LIMITED",
    cinNumber: "U62013MH2021PTC362311",
    legalEntityName: "AT MOON VENTURES PRIVATE LIMITED",
    incorporationDate: "2021-06-17",
    companyPanMasked: null,
    gstin: null,
    registryVerificationStatus: "VERIFIED",
    companyStatus: null,
    registryProvider: null,
    registryVerifiedAt: null,
    registryVerificationReference: null,
    companyRegistrationNumber: "362311",
    companyCategory: "Company limited by shares",
    classOfCompany: "Private Company",
    companySubCategory: "Indian Non-Government Company",
    companyEmail: "rakeshwarr@gmail.com",
    lastBalanceSheetDate: null,
    lastAgmDate: null,
    authorisedCapital: "₹1,150,000,000",
    paidUpCapital: "₹15,100,000",
    industry: "AIR Transport",
    providerEntityType: null,
    directors: [
      {
        dinNumber: "08893835",
        fullName: "KAPIL SONI",
        designation: "Director",
        appointmentDate: "2021-06-17",
        directorStatus: null,
        source: "MCA",
        retrievedAt: null,
        disqualified1642: "No",
        dinDeactivated: "No",
      },
    ],
    completed: true,
    ...overrides,
  };
}

async function runTests() {
  const demoData = structuredClone(SAMPLE_DEMO_FORM_DATA);
  assert.equal(demoData.step3.companyDataSource, "DEMO", "Demo sample must be labelled as demo");

  const hydratedFromBackend = toStep3CompanyDetailsFromBackend(
    backendDetails({ companyStatus: null, legalEntityName: "" }),
    demoData.step3
  );
  assert.equal(hydratedFromBackend.legalEntityName, "", "Empty backend legal name must not retain demo company name");
  assert.equal(hydratedFromBackend.companyStatus, undefined, "Missing company status must not default to ACTIVE");
  assert.equal(hydratedFromBackend.registrationNumber, "U62013MH2021PTC362311", "Backend CIN must replace demo CIN");
  assert.deepEqual(hydratedFromBackend.retrievedDirectors?.map((director) => director.name), ["KAPIL SONI"], "Backend directors must replace demo directors");
  assert.equal(hydratedFromBackend.companyDataSource, "BACKEND_SAVED", "Saved backend data must be distinguished from demo data");

  const emptyBackendCin = toStep3CompanyDetailsFromBackend(
    backendDetails({ cinNumber: null }),
    demoData.step3
  );
  assert.equal(emptyBackendCin.registrationNumber, "", "Empty backend CIN must not retain the demo CIN");

  const demoVerificationFlags = structuredClone(DEFAULT_ONBOARDING_FORM_DATA.step3);
  demoVerificationFlags.companyDataSource = "DEMO";
  demoVerificationFlags.isRegistryVerified = true;
  demoVerificationFlags.registryVerificationStatus = "VERIFIED";
  const unverifiedBackend = toStep3CompanyDetailsFromBackend(
    backendDetails({ registryVerificationStatus: null }),
    demoVerificationFlags
  );
  assert.equal(unverifiedBackend.isRegistryVerified, false, "Demo verification flag must not survive a backend response without VERIFIED status");
  assert.equal(unverifiedBackend.registryVerificationStatus, "NOT_STARTED");

  assert.notEqual(
    companyDetailsHydrationKey("RTTMT-REF-A", 100),
    companyDetailsHydrationKey("RTTMT-REF-B", 100),
    "A changed onboardingReference must produce a new hydration key"
  );
  assert.notEqual(
    companyDetailsHydrationKey("RTTMT-REF-A", 100),
    companyDetailsHydrationKey("RTTMT-REF-A", 200),
    "Updated backend query data must produce a new hydration key"
  );

  const verified = toStep3CompanyDetailsFromCinVerification(
    backendDetails(),
    DEFAULT_ONBOARDING_FORM_DATA.step3
  );
  assert.equal(verified.companyDataSource, "BACKEND_VERIFIED", "CIN verification must be distinguished from demo data");
  assert.equal(verified.isRegistryVerified, true);
  assert.equal(verified.registryVerificationStatus, "VERIFIED");
  assert.equal(verified.companyRegistrationNumber, "362311");
  assert.equal(verified.companyCategory, "Company limited by shares");
  assert.equal(verified.classOfCompany, "Private Company");
  assert.equal(verified.companySubCategory, "Indian Non-Government Company");
  assert.equal(verified.companyEmail, "rakeshwarr@gmail.com");
  assert.equal(verified.authorisedCapital, "₹1,150,000,000");
  assert.equal(verified.paidUpCapital, "₹15,100,000");
  assert.equal(verified.industry, "AIR Transport");
  assert.equal(verified.retrievedDirectors?.[0]?.din, "08893835");

  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const storage = new Map<string, string>();
  Object.defineProperty(globalThis, "window", { configurable: true, value: {} });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
  });
  try {
    saveDraftToStorage(demoData, 3);
    const restored = loadDraftFromStorage();
    assert.equal(restored?.formData.step3.companyDataSource, "DEMO", "Demo drafts must remain labelled as demo");
    assert.equal(restored?.formData.step3.isRegistryVerified, false, "Demo registry flag must not be treated as genuine verification after restore");
    assert.equal(restored?.formData.step3.registryVerificationStatus, "NOT_STARTED", "Demo verification status must not survive restore as VERIFIED");
    assert.deepEqual(restored?.formData.step3.retrievedDirectors, [], "Demo directors must not be presented as retrieved from MCA after restore");
    assert.equal(restored?.formData.step3.legalEntityName, "RTTMT Technologies Private Limited", "Demo data remains available for development");

    const changedReference = toStep3CompanyDetailsFromBackend(
      backendDetails({ onboardingReference: "RTTMT-CIN-TEST-2" }),
      restored?.formData.step3 ?? DEFAULT_ONBOARDING_FORM_DATA.step3
    );
    assert.equal(changedReference.companyDataSource, "BACKEND_SAVED", "Hydration for a new onboardingReference must replace demo source");

    const otherStepsUnchanged = structuredClone(restored?.formData ?? DEFAULT_ONBOARDING_FORM_DATA);
    assert.equal(otherStepsUnchanged.step7.accountType, "CURRENT", "Non-Step-3 data must remain untouched");
  } finally {
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (previousStorage) Object.defineProperty(globalThis, "localStorage", previousStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }

  const unchangedFormData: OnboardingFormData = structuredClone(DEFAULT_ONBOARDING_FORM_DATA);
  assert.equal(unchangedFormData.step3.panNumber, "", "Company PAN behavior is unchanged");

  console.log("RTTMT Step 3 CIN hydration and demo-source tests passed.");
}

runTests().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
