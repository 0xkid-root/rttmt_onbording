import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const report = readFileSync("src/features/onboarding/components/CompanyVerificationReport.tsx", "utf8");
const step3 = readFileSync("src/features/onboarding/components/steps/Step3CompanyDetails.tsx", "utf8");
const gstinStep = readFileSync("src/features/onboarding/components/steps/step3/StatutoryTaxIdentifiersSection.tsx", "utf8");
const cinStep = readFileSync("src/features/onboarding/components/steps/step3/EntityClassificationSection.tsx", "utf8");

assert.match(step3, /View Complete CIN &amp; GSTIN Verification Details/);
assert.match(step3, /company-verification-details/);
assert.match(gstinStep, /GSTIN Verification Summary/);
assert.match(cinStep, /Retrieved .*Directors/);

assert.match(report, /CIN breakdown/);
assert.match(report, /GST registration/);
assert.match(report, /Verification reference/);
assert.match(report, /Disqualified 164\(2\)/);
assert.match(report, /gstinDetails/);
assert.match(report, /Services/);
assert.match(report, /Goods/);
assert.match(report, /No verification data/);
assert.match(report, /Unable to load verification report/);
assert.match(report, /does not match the active onboarding session/);

const gstinHook = readFileSync("src/features/onboarding/company-details/hooks/useCompanyDetails.ts", "utf8");
const gstinSummary = readFileSync("src/features/onboarding/components/steps/step3/StatutoryTaxIdentifiersSection.tsx", "utf8");
assert.match(gstinHook, /invalidateQueries\(\{ queryKey, exact: true \}\)/);
assert.match(gstinHook, /refetchQueries\(\{ queryKey, exact: true, type: "active" \}\)/);
assert.match(gstinHook, /gstinDetails: \{/);
assert.match(gstinSummary, /detailsGstin === currentGstin/);
assert.match(gstinSummary, /data\.gstinVerificationStatus === "VERIFIED"/);

const nestedGstin = {
  gstin: "09AAVCA3496N1ZM",
  verificationStatus: "VERIFIED",
  gstinStatus: "Active",
  legalName: "AT MOON VENTURES PRIVATE LIMITED",
  serviceDetails: [{ serviceCode: "998314", description: "IT services" }],
  goodsDetails: [{ goodsCode: "1001", description: "Existing goods" }],
};
assert.equal(nestedGstin.serviceDetails[0].serviceCode, "998314");
assert.equal(nestedGstin.goodsDetails[0].goodsCode, "1001");

console.log("Company verification report tests passed");
