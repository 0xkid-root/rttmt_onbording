# RTTMT – Step 3: Company Details
## Complete Backend API Integration Document

**Module:** Merchant Onboarding – Step 3  
**Feature:** Company Details, CIN Verification, GSTIN Verification  
**Backend:** Spring Boot 4  
**Provider:** CrimeScan  
**Authentication:** ONBOARDING_ACCESS JWT  
**Base URL (local):** `http://localhost:8080`

---

# 1. Overview

Step 3 collects and verifies merchant company information.

The module supports:

1. Business constitution / entity type.
2. CIN or LLPIN, where applicable.
3. CIN verification through CrimeScan.
4. Company information returned by CIN verification.
5. Director information returned by CIN verification.
6. Legal entity name.
7. Date of incorporation.
8. Company PAN (format validation and encrypted storage).
9. GSTIN.
10. GSTIN verification through CrimeScan.
11. Saving and retrieving company details.

### Important business flow

The frontend must follow this sequence:

1. Merchant selects entity type and enters CIN.
2. Merchant clicks Verify CIN.
3. Backend verifies CIN and returns company information.
4. Frontend populates the form using the CIN verification response.
5. Merchant enters Company PAN and GSTIN.
6. Merchant clicks Verify GSTIN directly.
7. Backend verifies GSTIN without requiring a previous PUT.
8. On successful GSTIN verification, show a Sonner success toast.
9. Merchant clicks Save & Continue.
10. Frontend calls PUT to save final Company Details.

**Do not call PUT before GSTIN verification.**

---

# 2. Authentication

All four APIs require the onboarding access token.

Request header:

```http
Authorization: Bearer {{accessToken}}
Content-Type: application/json
Accept: application/json
```

The access token is obtained from the existing Step 1 onboarding authentication flow.

The frontend should use the existing shared Axios instance and authentication interceptor.

Do not create a separate authentication implementation for Step 3.

---

# 3. API Endpoints

| Operation | Method | Endpoint |
|---|---|---|
| Get Company Details | GET | `/api/v1/onboarding/{onboardingReference}/company-details` |
| Verify CIN | POST | `/api/v1/onboarding/{onboardingReference}/company-details/verify-cin` |
| Verify GSTIN | POST | `/api/v1/onboarding/{onboardingReference}/company-details/verify-gstin` |
| Save Company Details | PUT | `/api/v1/onboarding/{onboardingReference}/company-details` |

---

# 4. API 1 – Get Company Details

**Purpose:** Load previously saved Company Details when the merchant opens Step 3 again.

Method: `GET`

Endpoint:

```http
{{baseUrl}}/api/v1/onboarding/{{onboardingReference}}/company-details
```

Headers:

```http
Authorization: Bearer {{accessToken}}
```

### Successful response

```json
{
  "data": {
    "onboardingReference": "RTTMT-ONB-9D4AF229",
    "entityType": "PRIVATE_LIMITED",
    "cinNumber": "U62013MH2021PTC362311",
    "legalEntityName": "Your Test Company Private Limited",
    "incorporationDate": "2021-04-14",
    "companyPanMasked": "XXXXXXXXX",
    "gstin": "09AAVCA3496N1ZM",
    "registryVerificationStatus": "VERIFIED",
    "companyStatus": "Active",
    "registryProvider": "CRIMESCAN",
    "registryVerifiedAt": "2026-12-11T20:51:47.017361Z",
    "registryVerificationReference": "6b1c6262391dd8c59f43aa66",
    "companyRegistrationNumber": "362311",
    "companyCategory": "Company limited by shares",
    "classOfCompany": "Private Company",
    "companySubCategory": "Indian Non-Government Company",
    "companyEmail": "rakeshwarr@gmail.com",
    "lastBalanceSheetDate": null,
    "lastAgmDate": null,
    "authorisedCapital": "₹150,000,000",
    "paidUpCapital": "₹5,100,000",
    "industry": "AIR Transport",
    "providerEntityType": "COMPANY",
    "directors": [
      {
        "dinNumber": "08893835",
        "fullName": "KAPIL SONI",
        "designation": "Director",
        "appointmentDate": "2021-06-17",
        "directorStatus": null,
        "source": "CRIMESCAN",
        "retrievedAt": "2026-12-11T20:51:47.082741Z",
        "disqualified1642": "No",
        "dinDeactivated": "No"
      },
      {
        "dinNumber": "08897326",
        "fullName": "RAKESHWAR JAYPRAKASH SHARMA",
        "designation": "Managing Director",
        "appointmentDate": "2021-06-17",
        "directorStatus": null,
        "source": "CRIMESCAN",
        "retrievedAt": "2026-12-11T20:51:47.059390Z",
        "disqualified1642": "No",
        "dinDeactivated": "No"
      }
    ],
    "completed": true
  },
  "message": "Operation completed successfully",
  "success": true
}
```

### Frontend handling

- Populate saved company fields from the GET response.
- Display `companyPanMasked` as a masked value; never treat it as the original PAN input.
- Populate CIN verification details and directors where available.
- Use `completed` to determine whether the saved Step 3 details are complete.
- Do not assume this GET response contains the complete GST verification result. The current CompanyDetailsResponse contract does not expose all GST verification fields.

---

# 5. API 2 – Verify CIN

**Purpose:** Verify the company's CIN through CrimeScan and retrieve registered company information and directors.

Method: `POST`

Endpoint:

```http
{{baseUrl}}/api/v1/onboarding/{{onboardingReference}}/company-details/verify-cin?entityType=PRIVATE_LIMITED&cinNumber={{cinNumber}}
```

Example:

```http
POST http://localhost:8080/api/v1/onboarding/RTTMT-ONB-E475C4BD/company-details/verify-cin?entityType=PRIVATE_LIMITED&cinNumber=U62013MH2021PTC362311
```

Headers:

```http
Authorization: Bearer {{accessToken}}
```

Request body:

**No JSON body required.**

### Supported entity types

```text
PRIVATE_LIMITED
PUBLIC_LIMITED
LLP
SOLE_PROPRIETORSHIP
PARTNERSHIP
TRUST_NGO
```

Important:
- Private Limited and Public Limited companies use CIN.
- LLP uses LLPIN.
- CrimeScan's current CIN provider implementation supports 21-character corporate CIN verification, not LLPIN verification.
- Do not represent LLPIN or other entity types as provider-verified when the provider does not support them.

### Successful response

```json
{
  "data": {
    "onboardingReference": "RTTMT-ONB-E475C4BD",
    "entityType": "PRIVATE_LIMITED",
    "cinNumber": "U62013MH2021PTC362311",
    "legalEntityName": "AT MOON VENTURES PRIVATE LIMITED",
    "incorporationDate": "2021-06-17",
    "companyPanMasked": null,
    "gstin": null,
    "registryVerificationStatus": "VERIFIED",
    "companyStatus": "Active",
    "registryProvider": "CRIMESCAN",
    "registryVerificationReference": "6b1c70f1bed7acd265aab7cf",
    "companyRegistrationNumber": "362311",
    "companyCategory": "Company limited by shares",
    "classOfCompany": "Private Company",
    "companySubCategory": "Indian Non-Government Company",
    "companyEmail": "rakeshwarr@gmail.com",
    "lastBalanceSheetDate": null,
    "lastAgmDate": null,
    "authorisedCapital": "₹150,000,000",
    "paidUpCapital": "₹5,100,000",
    "industry": "AIR Transport",
    "providerEntityType": "COMPANY",
    "directors": [
      {
        "dinNumber": "08893835",
        "fullName": "KAPIL SONI",
        "designation": "Director",
        "appointmentDate": "2021-06-17",
        "directorStatus": null,
        "source": "CRIMESCAN",
        "disqualified1642": "No",
        "dinDeactivated": "No"
      },
      {
        "dinNumber": "08897326",
        "fullName": "RAKESHWAR JAYPRAKASH SHARMA",
        "designation": "Managing Director",
        "appointmentDate": "2021-06-17",
        "directorStatus": null,
        "source": "CRIMESCAN",
        "disqualified1642": "No",
        "dinDeactivated": "No"
      }
    ],
    "completed": false
  },
  "message": "Operation completed successfully",
  "success": true
}
```

### Frontend field mapping after CIN verification

| API response field | Frontend field |
|---|---|
| entityType | Business Constitution / Entity Type |
| cinNumber | CIN Number |
| legalEntityName | Legal Entity Name |
| incorporationDate | Date of Incorporation |
| companyRegistrationNumber | Registration Number |
| companyCategory | Company Category |
| classOfCompany | Class of Company |
| companySubCategory | Company Subcategory |
| companyEmail | Registered Company Email |
| companyStatus | Company Status |
| authorisedCapital | Authorised Capital |
| paidUpCapital | Paid-up Capital |
| industry | Industry |
| providerEntityType | Provider Entity Type |
| directors | Directors List |

Director mapping:

| API field | Frontend display |
|---|---|
| dinNumber | DIN |
| fullName | Director Name |
| designation | Designation |
| appointmentDate | Appointment Date |
| directorStatus | Director Status |
| disqualified1642 | Disqualification |
| dinDeactivated | DIN Deactivated |

### Important CIN behavior

- Use the successful CIN response to populate the UI immediately.
- Keep populated values in the frontend form state.
- Do not require PUT after CIN verification.
- Allow editing of merchant-editable fields.
- Preserve provider information separately from merchant-entered values where the existing UI/data model supports it.
- Do not invent director status when the API returns null.
- `completed: false` in the CIN verification response does not mean CIN verification failed. It means Step 3 has not yet been saved/completed.

---

# 6. API 3 – Verify GSTIN

**Purpose:** Verify the entered GSTIN through CrimeScan.

Method: `POST`

Endpoint:

```http
{{baseUrl}}/api/v1/onboarding/{{onboardingReference}}/company-details/verify-gstin?gstinNumber={{gstin}}
```

Example:

```http
POST http://localhost:8080/api/v1/onboarding/RTTMT-ONB-E475C4BD/company-details/verify-gstin?gstinNumber=09AAVCA3496N1ZM
```

Headers:

```http
Authorization: Bearer {{accessToken}}
```

Request body:

**No JSON body required.**

### Important new behavior

GSTIN verification can now be performed before the final PUT.

The previous dependency requiring GSTIN to be saved first has been removed.

Correct sequence:

```text
Verify CIN
    ↓
Populate company details
    ↓
Enter GSTIN
    ↓
Verify GSTIN
    ↓
GSTIN VERIFIED
    ↓
Save & Continue
    ↓
PUT Company Details
```

### Successful response

```json
{
  "data": {
    "onboardingReference": "RTTMT-ONB-E475C4BD",
    "gstin": "09AAVCA3496N1ZM",
    "gstinVerificationStatus": "VERIFIED",
    "gstinVerifiedGstin": "09AAVCA3496N1ZM",
    "gstinVerificationReference": "6b1c7108391dd8c59f43ab65",
    "gstinVerifiedAt": "2026-12-11T21:54:17.142564900Z",
    "gstinStatus": "Active",
    "gstinLegalName": "AT MOON VENTURES PRIVATE LIMITED",
    "gstinTradeName": "AT MOON VENTURES PRIVATE LIMITED",
    "gstinRegistrationDate": "2024-03-11",
    "gstinConstitutionOfBusiness": "Private Limited Company",
    "gstinNatureOfBusinessConstitution": "SPO",
    "gstinTaxpayerType": "Regular",
    "gstinCancellationDate": null,
    "gstinBusinessActivities": [
      "Supplier of Services"
    ],
    "gstinStateJurisdiction": "State - Uttar Pradesh,Zone - Lucknow II,Range - Lucknow (C),Sector - Lucknow Sector-21 (Jurisdictional Office)",
    "gstinCentralJurisdiction": "State - CBIC,Zone - LUCKNOW,Commissionerate - LUCKNOW,Division - LUCKNOW-I,Range - RANGE-I",
    "gstinAadhaarVerificationFlag": "Yes",
    "gstinAadhaarVerificationDate": "2026-09-15",
    "gstinEkycVerificationFlag": "Not Applicable",
    "gstinFieldVisitConducted": "No",
    "gstinEInvoiceStatus": "No",
    "gstinCompositionRegistration": "NA",
    "gstinServiceDetails": [
      {
        "serviceCode": "998314",
        "description": "Information technology design and development services"
      },
      {
        "serviceCode": "998313",
        "description": "Information technology consulting and support services"
      },
      {
        "serviceCode": "998319",
        "description": "Other information technology services nowhere else classified"
      }
    ],
    "gstinGoodsDetails": []
  },
  "message": "Operation completed successfully",
  "success": true
}
```

### Frontend handling

On success:

1. Set GSTIN verification state to VERIFIED.
2. Associate the result with the GSTIN currently entered.
3. Show a Sonner success toast, for example:

```typescript
toast.success("GSTIN verified successfully");
```

4. Enable Save & Continue if all other required fields are valid.

**Do not create a separate GST verification result panel.**

The detailed provider response is useful for backend verification and storage. The frontend only needs to show the success/failure notification and verification state.

### GSTIN verification failure

- Show an appropriate Sonner error toast.
- Do not mark the GSTIN as verified.
- Do not overwrite CIN company information.
- Do not overwrite Company PAN.
- Do not allow a failed GSTIN verification to be treated as successful.

### GSTIN change behavior

If the merchant changes GSTIN after successful verification:

- Previous GSTIN verification must no longer be considered valid for the new value.
- Clear the frontend verified state.
- Require the merchant to verify the new GSTIN.
- Backend must invalidate previous verification metadata when a different GSTIN is saved.

---

# 7. API 4 – Save Company Details

**Purpose:** Save the final Company Details form when the merchant clicks Save & Continue.

Method: `PUT`

Endpoint:

```http
{{baseUrl}}/api/v1/onboarding/{{onboardingReference}}/company-details
```

Headers:

```http
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

### Request payload

```json
{
  "entityType": "PRIVATE_LIMITED",
  "cinNumber": "U62013MH2021PTC362311",
  "legalEntityName": "AT MOON VENTURES PRIVATE LIMITED",
  "incorporationDate": "2021-06-17",
  "companyPan": "AAVCA3496N",
  "gstin": "09AAVCA3496N1ZM"
}
```

Important:
- Send the current form values, not hardcoded test values.
- Use the values populated from CIN unless the merchant edits them.
- `companyPan` is sent as the actual PAN entered by the merchant, not the masked GET response.
- Send the same GSTIN that was successfully verified.
- Do not send `companyPanMasked` as `companyPan`.
- PUT does not itself call CrimeScan CIN or GSTIN verification.

### Successful response

The API returns the saved Company Details.

Expected important fields:

```json
{
  "data": {
    "onboardingReference": "RTTMT-ONB-9D4AF229",
    "entityType": "PRIVATE_LIMITED",
    "cinNumber": "U62013MH2021PTC362311",
    "legalEntityName": "Your Test Company Private Limited",
    "incorporationDate": "2021-04-14",
    "companyPanMasked": "XXXXXXXXX",
    "gstin": "09AAVCA3496N1ZM",
    "registryVerificationStatus": "VERIFIED",
    "companyStatus": "Active",
    "registryProvider": "CRIMESCAN",
    "completed": true
  },
  "message": "Operation completed successfully",
  "success": true
}
```

The actual response contains additional CIN details and directors.

### Critical backend persistence behavior

The backend must:

- Preserve successful GSTIN verification metadata if the PUT GSTIN matches the verified GSTIN.
- Invalidate GSTIN verification metadata if the PUT GSTIN differs from the verified GSTIN.
- Preserve CIN verification metadata if CIN has not changed.
- Preserve directors when CIN has not changed.
- Continue encrypting Company PAN.
- Never treat `completed: true` as proof that GSTIN is verified.

---

# 8. Company PAN Behavior

Company PAN is separate from authorized signatory PAN verification.

Current Step 3 behavior:

- Validate PAN format.
- Normalize to uppercase.
- Encrypt and store PAN in the backend.
- Return a masked PAN in the GET/PUT response.

PAN format:

```text
AAAAA9999A
```

Example:

```text
AAVCA3496N
```

**There is currently no Company PAN verification endpoint in Step 3.**

Do not call:
- CrimeScan for Company PAN verification.
- Bharat Information signatory PAN verification for Company PAN.

Bharat Information PAN verification is used separately in Step 5 for the authorized signatory.

---

# 9. Entity Type and Validation Rules

Supported enum values:

| Entity type | CIN / LLPIN requirement |
|---|---|
| PRIVATE_LIMITED | CIN required |
| PUBLIC_LIMITED | CIN required |
| LLP | LLPIN required by applicable validation |
| SOLE_PROPRIETORSHIP | Optional |
| PARTNERSHIP | Optional |
| TRUST_NGO | Optional |

Other field requirements:

| Field | Requirement |
|---|---|
| entityType | Required |
| cinNumber | Conditional based on entity type |
| legalEntityName | Required, maximum 255 characters |
| incorporationDate | Required, valid past date |
| companyPan | Required, valid PAN format |
| gstin | Optional in the save DTO; validate when supplied |

The frontend should apply the same business validation before submission, but the backend remains authoritative.

---

# 10. Recommended Frontend Architecture

Continue using the existing Step 3 feature structure and shared API infrastructure.

Suggested responsibilities:

**Service layer**
- `getCompanyDetails`
- `verifyCin`
- `verifyGstin`
- `saveCompanyDetails`

**React Query**
- Query: load saved Company Details.
- Mutation: verify CIN.
- Mutation: verify GSTIN.
- Mutation: save Company Details.

**Form state**
Maintain:
- Selected entity type.
- CIN.
- Legal entity name.
- Incorporation date.
- Company PAN input.
- GSTIN.
- CIN verification status.
- GSTIN verification status.
- Directors and returned company information.

Do not store provider credentials in frontend code.

### Suggested UI behavior

**CIN section**
- CIN input.
- Verify CIN button.
- Display verification status.
- Populate company information and directors after success.

**Company information section**
- Legal Entity Name.
- Incorporation Date.
- Company Registration Number.
- Company Category.
- Class of Company.
- Company Subcategory.
- Company Email.
- Company Status.
- Authorised Capital.
- Paid-up Capital.
- Industry.

**Company PAN and GSTIN section**
- Company PAN input.
- GSTIN input.
- Verify GSTIN button.
- Success/error toast.

**Footer**
- Save & Continue.

Do not automatically call GSTIN verification from Save & Continue.
Do not automatically call PUT immediately after CIN verification.
Do not call PUT when the merchant clicks Verify GSTIN.

---

# 11. Recommended API Execution Order

| Sequence | Action | API | Expected result |
|---|---|---|---|
| 1 | Open Step 3 | GET Company Details | Load existing data |
| 2 | Enter CIN and entity type | — | Local form state |
| 3 | Verify CIN | POST Verify CIN | CIN VERIFIED |
| 4 | Populate form | — | Company details displayed |
| 5 | Enter Company PAN and GSTIN | — | Local form state |
| 6 | Verify GSTIN | POST Verify GSTIN | GSTIN VERIFIED |
| 7 | Click Save & Continue | PUT Company Details | Details saved |
| 8 | Reopen Step 3 if needed | GET Company Details | Saved details loaded |

The same onboarding reference must be used throughout the entire sequence.

---

# 12. Postman Testing Checklist

Use one fresh onboarding reference and one valid onboarding access token.

```text
baseUrl = http://localhost:8080
onboardingReference = YOUR_SINGLE_ONBOARDING_REFERENCE
accessToken = YOUR_ONBOARDING_ACCESS_TOKEN
cinNumber = U62013MH2021PTC362311
gstin = 09AAVCA3496N1ZM
```

Test in this exact order:

- [ ] GET Company Details.
- [ ] POST Verify CIN.
- [ ] Confirm CIN status is VERIFIED.
- [ ] Confirm legal name and incorporation date are returned.
- [ ] Confirm directors are returned.
- [ ] Do NOT call PUT yet.
- [ ] POST Verify GSTIN directly.
- [ ] Confirm GSTIN status is VERIFIED.
- [ ] Confirm provider returns the correct GSTIN.
- [ ] PUT Company Details with the same GSTIN.
- [ ] Confirm the save succeeds.
- [ ] GET Company Details.
- [ ] Confirm saved CIN and company details.
- [ ] Confirm the completion state.

Additional backend regression tests:

- [ ] Change GSTIN after successful verification and confirm previous verification is invalidated.
- [ ] Change CIN and confirm previous CIN verification is reset according to existing rules.
- [ ] Confirm directors remain intact when CIN is unchanged.
- [ ] Confirm different onboarding references cannot access each other's verification data.

---

# 13. Important Response Interpretation

### CIN response: `completed: false`

This is expected immediately after CIN verification. CIN verification success and Step 3 save completion are separate concepts.

Use:

```text
registryVerificationStatus = VERIFIED
```

to identify successful CIN verification.

### GSTIN response: `gstinVerificationStatus: VERIFIED`

This confirms the GSTIN provider verification succeeded.

### PUT / GET response: `completed: true`

This confirms the saved Company Details step is marked complete. It does not independently prove that CIN and GSTIN were both verified.

### GST verification details and GET

The current common CompanyDetailsResponse does not expose all GST provider fields. Do not expect the standard GET response to reproduce the full GST verification response. Use the verification endpoint response for the immediate result and the backend persistence logic for retaining verification metadata.

---

# 14. Final Integration Rules

1. Never require PUT before Verify CIN.
2. Never require PUT before Verify GSTIN.
3. Populate company information from the CIN verification response.
4. Keep provider response data and editable form values properly synchronized.
5. Verify GSTIN only when the merchant clicks Verify GSTIN.
6. Display GSTIN verification success/failure using Sonner.
7. Call PUT only when the merchant clicks Save & Continue.
8. Preserve successful GSTIN verification when the saved GSTIN matches.
9. Invalidate verification if the GSTIN changes.
10. Keep Company PAN separate from authorized signatory PAN.
11. Do not change the completed Step 1 and Step 2 implementations.
12. Use the same onboarding reference for all Step 3 operations.

**Final expected workflow:**

```text
GET Company Details
       ↓
Enter CIN + Entity Type
       ↓
Verify CIN
       ↓
Populate Company Information + Directors
       ↓
Enter Company PAN + GSTIN
       ↓
Verify GSTIN
       ↓
Show Success Toast
       ↓
Save & Continue
       ↓
PUT Company Details
       ↓
Step 3 Completed
```