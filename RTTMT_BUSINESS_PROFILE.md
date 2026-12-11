# RTTMT -- Step 2: Business Profile API Documentation

**Project:** Real-Time Transaction Monitoring & Threat Intelligence
Platform (RTTMT)\
**Module:** Merchant Onboarding -- Step 2: Business Profile\
**Base URL (local):** `http://localhost:8080`\
**API prefix:** `/api/v1`\
**Status:** Step 2 Postman testing successful based on the responses
supplied.

------------------------------------------------------------------------

## 1. Overview

Step 2 collects the merchant's business profile information:

-   Brand name
-   Business category
-   Category-specific subcategory
-   Website URL
-   Optional mobile application URL
-   Business description
-   Expected monthly transaction volume
-   Average transaction value

The backend exposes five APIs for this step:

  --------------------------------------------------------------------------------------------------------------------------
  \#                Method            Endpoint                                                          Purpose
  ----------------- ----------------- ----------------------------------------------------------------- --------------------
  1                 GET               `/master-data/business-categories`                                Get business
                                                                                                        categories

  2                 GET               `/master-data/business-categories/{categoryCode}/subcategories`   Get subcategories
                                                                                                        for a selected
                                                                                                        category

  3                 GET               `/master-data/monthly-transaction-volumes`                        Get monthly
                                                                                                        transaction-volume
                                                                                                        tiers

  4                 GET               `/onboarding/{onboardingReference}/business-profile`              Get the saved
                                                                                                        Business Profile

  5                 PUT               `/onboarding/{onboardingReference}/business-profile`              Create or update the
                                                                                                        Business Profile
  --------------------------------------------------------------------------------------------------------------------------

All five APIs require the onboarding access JWT.

------------------------------------------------------------------------

## 2. Authentication

### 2.1 Authentication type

-   Type: Bearer JWT
-   Header:

``` http
Authorization: Bearer <ONBOARDING_ACCESS_JWT>
```

For JSON requests, also send:

``` http
Content-Type: application/json
Accept: application/json
```

Do not include the angle brackets when using the actual token. Do not
hardcode a real token in frontend source code or commit it to Git.

### 2.2 How the frontend obtains the token

The merchant first completes Step 1 account verification. The frontend
then uses the following sequence.

#### A. Send email OTP

``` http
POST http://localhost:8080/api/v1/auth/onboarding/email-otp/send
Content-Type: application/json
```

The request uses the email address collected from the merchant. The
backend response provides the verification session information required
for the flow.

#### B. Verify email OTP

``` http
POST http://localhost:8080/api/v1/auth/onboarding/email-otp/verify
Content-Type: application/json
```

Submit the email address, OTP, and the same `verificationSession`
returned by the send flow. A successful verification returns an email
verification grant.

#### C. Send mobile OTP

``` http
POST http://localhost:8080/api/v1/auth/onboarding/mobile-otp/send
Content-Type: application/json
```

Submit the merchant's mobile number. Continue using the same
verification session created by the first OTP send.

#### D. Verify mobile OTP

``` http
POST http://localhost:8080/api/v1/auth/onboarding/mobile-otp/verify
Content-Type: application/json
```

Submit the mobile number, OTP, and the same `verificationSession`. A
successful verification returns a mobile verification grant.

#### E. Issue onboarding access token

``` http
POST http://localhost:8080/api/v1/auth/onboarding/token
Content-Type: application/json
```

Request structure:

``` json
{
  "email": "merchant@example.com",
  "mobileNumber": "6299349073",
  "verificationSession": "<VERIFICATION_SESSION>",
  "emailVerificationGrant": "<EMAIL_VERIFICATION_GRANT>",
  "mobileVerificationGrant": "<MOBILE_VERIFICATION_GRANT>"
}
```

The values in angle brackets are placeholders. Use the actual values
returned by the OTP APIs.

The token endpoint validates that both grants belong to the same
verification session and matching contacts, are valid and unused, and
that the contact verifications are still fresh.

A successful token response contains an onboarding access JWT. Use that
token as the Bearer token for the Business Profile APIs.

**Important authentication notes:**

-   The onboarding access JWT has a 15-minute expiry by default.
-   Verification grants are single-use and are consumed when the token
    is issued.
-   Do not try to reuse consumed grants to issue another token. Repeat
    the OTP send-and-verify sequence to obtain fresh grants.
-   If the JWT expires, obtain a fresh token through the authentication
    flow. The backend does not currently provide a refresh-token
    endpoint.
-   The frontend should handle an expired session without discarding
    already saved onboarding data.

### 2.3 Create the onboarding application

After obtaining the onboarding access JWT, create the onboarding
application:

``` http
POST http://localhost:8080/api/v1/onboarding/applications
Authorization: Bearer <ONBOARDING_ACCESS_JWT>
Content-Type: application/json
```

Request:

``` json
{
  "email": "merchant@example.com",
  "mobileNumber": "6299349073"
}
```

A successful response provides an `onboardingReference`, for example:

``` json
{
  "data": {
    "onboardingReference": "RTTMT-ONB-C6448260",
    "status": "DRAFT",
    "currentStage": 2,
    "currentStep": 2
  },
  "message": "Operation completed successfully",
  "success": true
}
```

The example above is illustrative of the application response structure.
Use the actual `onboardingReference` returned by your API. The reference
used in the Step 2 tests documented below is `RTTMT-ONB-C6448260`.

------------------------------------------------------------------------

## 3. Common request headers

For all five Step 2 APIs:

``` http
Authorization: Bearer <ONBOARDING_ACCESS_JWT>
Accept: application/json
```

For the PUT request:

``` http
Content-Type: application/json
```

The authenticated merchant must own the onboarding reference. Requests
for an invalid or unowned reference are not expected to return another
merchant's profile.

------------------------------------------------------------------------

## 4. API 1 -- Get Business Categories

**Method:** `GET`

**Endpoint:**

``` http
GET http://localhost:8080/api/v1/master-data/business-categories
```

**Headers:**

``` http
Authorization: Bearer <ONBOARDING_ACCESS_JWT>
Accept: application/json
```

**Successful response observed in Postman:**

``` json
{
  "data": [
    {
      "code": "SOFTWARE_TECHNOLOGY_SAAS",
      "label": "Software & Technology (SaaS)"
    },
    {
      "code": "ECOMMERCE_DIGITAL_RETAIL",
      "label": "E-Commerce & Digital Retail"
    },
    {
      "code": "FINANCIAL_SERVICES_FINTECH",
      "label": "Financial Services & FinTech"
    },
    {
      "code": "EDUCATION_EDTECH",
      "label": "Education & EdTech"
    },
    {
      "code": "HEALTHCARE_PHARMACEUTICALS",
      "label": "Healthcare & Pharmaceuticals"
    },
    {
      "code": "LOGISTICS_SUPPLY_CHAIN_TRANSPORT",
      "label": "Logistics, Supply Chain & Transport"
    },
    {
      "code": "HOSPITALITY_TRAVEL_EVENTS",
      "label": "Hospitality, Travel & Events"
    }
  ],
  "message": "Operation completed successfully",
  "success": true,
  "timestamp": "2026-12-11T12:01:24.300170500Z",
  "traceId": "c0cb7733-4ba2-4b33-9013-d28a68033331"
}
```

**Frontend usage:**

-   Display `label` to the merchant.
-   Submit/store `code` as the `businessCategory` value.
-   Do not submit the display label in place of the category code.

------------------------------------------------------------------------

## 5. API 2 -- Get Subcategories

**Method:** `GET`

**Endpoint pattern:**

``` http
GET http://localhost:8080/api/v1/master-data/business-categories/{categoryCode}/subcategories
```

Replace `{categoryCode}` with the selected category's `code`.

### 5.1 Example: Financial Services & FinTech

``` http
GET http://localhost:8080/api/v1/master-data/business-categories/FINANCIAL_SERVICES_FINTECH/subcategories
```

**Successful response observed in Postman:**

``` json
{
  "data": [
    {
      "value": "Payment Intermediaries & Gateways",
      "label": "Payment Intermediaries & Gateways"
    },
    {
      "value": "Lending & Credit Platforms",
      "label": "Lending & Credit Platforms"
    },
    {
      "value": "InsurTech Solutions",
      "label": "InsurTech Solutions"
    },
    {
      "value": "WealthTech & Investment Advisors",
      "label": "WealthTech & Investment Advisors"
    },
    {
      "value": "Financial Analytics & Accounting",
      "label": "Financial Analytics & Accounting"
    }
  ],
  "message": "Operation completed successfully",
  "success": true,
  "timestamp": "2026-12-11T12:10:02.615238Z",
  "traceId": "db428ce5-cd77-424e-9b14-b667f8193cb0"
}
```

### 5.2 Example: Software & Technology (SaaS)

``` http
GET http://localhost:8080/api/v1/master-data/business-categories/SOFTWARE_TECHNOLOGY_SAAS/subcategories
```

**Successful response observed in Postman:**

``` json
{
  "data": [
    {
      "value": "Enterprise SaaS Solutions",
      "label": "Enterprise SaaS Solutions"
    },
    {
      "value": "Cloud Infrastructure & Hosting",
      "label": "Cloud Infrastructure & Hosting"
    },
    {
      "value": "Developer Tools & APIs",
      "label": "Developer Tools & APIs"
    },
    {
      "value": "Consumer Web & Mobile Apps",
      "label": "Consumer Web & Mobile Apps"
    },
    {
      "value": "IT Consulting & Managed Services",
      "label": "IT Consulting & Managed Services"
    }
  ],
  "message": "Operation completed successfully",
  "success": true,
  "timestamp": "2026-12-11T12:03:28.877642200Z",
  "traceId": "5513d18d-3c33-4029-9b9e-8aff42f1bce1"
}
```

**Frontend usage:**

1.  Fetch categories when the Business Profile screen loads.
2.  When the merchant selects a category, call the subcategory endpoint
    using that category's code.
3.  Populate the subcategory dropdown from the returned `data`.
4.  Display `label` and submit/store `value` as `subCategory`.
5.  If the merchant changes the category, clear the previously selected
    subcategory and fetch the new category's subcategories.
6.  Do not hardcode a subcategory list in the frontend when the API is
    available.

------------------------------------------------------------------------

## 6. API 3 -- Get Monthly Transaction Volumes

**Method:** `GET`

**Endpoint:**

``` http
GET http://localhost:8080/api/v1/master-data/monthly-transaction-volumes
```

**Headers:**

``` http
Authorization: Bearer <ONBOARDING_ACCESS_JWT>
Accept: application/json
```

**Successful response observed in Postman:**

``` json
{
  "data": [
    {
      "code": "TIER_1",
      "label": "Under ₹1 Lakh / month"
    },
    {
      "code": "TIER_2",
      "label": "₹1 Lakh – ₹50 Lakhs / month"
    },
    {
      "code": "TIER_3",
      "label": "₹50 Lakhs – ₹2 Crores / month"
    },
    {
      "code": "TIER_4",
      "label": "₹2 Crores – ₹10 Crores / month"
    },
    {
      "code": "TIER_5",
      "label": "Above ₹10 Crores / month (Enterprise)"
    }
  ],
  "message": "Operation completed successfully",
  "success": true,
  "timestamp": "2026-12-11T12:04:29.362471600Z",
  "traceId": "884f7030-7382-49df-a7c9-5b3a512f0287"
}
```

**Frontend usage:**

-   Display the `label`.
-   Submit/store the selected `code` as `expectedMonthlyVolume`.

------------------------------------------------------------------------

## 7. API 4 -- Get Business Profile

**Method:** `GET`

**Endpoint:**

``` http
GET http://localhost:8080/api/v1/onboarding/RTTMT-ONB-C6448260/business-profile
```

Replace `RTTMT-ONB-C6448260` with the current merchant's actual
onboarding reference.

**Headers:**

``` http
Authorization: Bearer <ONBOARDING_ACCESS_JWT>
Accept: application/json
```

**Successful response observed after saving the profile:**

``` json
{
  "data": {
    "onboardingReference": "RTTMT-ONB-C6448260",
    "brandName": "RTTMT Updated",
    "businessCategory": "FINANCIAL_SERVICES_FINTECH",
    "subCategory": "Payment Intermediaries & Gateways",
    "websiteUrl": "https://rttmt.in",
    "mobileAppUrl": "https://play.google.com/store/apps/details?id=com.rttmt",
    "businessDescription": "Updated business description for testing.",
    "expectedMonthlyVolume": "TIER_3",
    "averageTransactionValue": 5000.00,
    "completed": true
  },
  "message": "Operation completed successfully",
  "success": true,
  "timestamp": "2026-12-11T12:02:09.146953900Z",
  "traceId": "186cbe47-8704-41a4-ad4a-cb81b0531507"
}
```

**Frontend usage:**

-   Call this API when entering or reopening Step 2.
-   Populate the form with the returned values.
-   Use `completed` to understand whether the backend has a saved
    completed Business Profile.
-   Do not replace saved values with empty form defaults after a
    successful GET.

------------------------------------------------------------------------

## 8. API 5 -- Save or Update Business Profile

**Method:** `PUT`

**Endpoint:**

``` http
PUT http://localhost:8080/api/v1/onboarding/RTTMT-ONB-C6448260/business-profile
```

Replace the reference with the current merchant's actual onboarding
reference.

**Headers:**

``` http
Authorization: Bearer <ONBOARDING_ACCESS_JWT>
Content-Type: application/json
Accept: application/json
```

### 8.1 Full request payload

``` json
{
  "brandName": "RTTMT Updated",
  "businessCategory": "FINANCIAL_SERVICES_FINTECH",
  "subCategory": "Payment Intermediaries & Gateways",
  "websiteUrl": "https://rttmt.in",
  "mobileAppUrl": "https://play.google.com/store/apps/details?id=com.rttmt",
  "businessDescription": "Updated business description for testing.",
  "expectedMonthlyVolume": "TIER_3",
  "averageTransactionValue": 5000.00
}
```

This is a full-object PUT request. Send all required fields in the
request body. `mobileAppUrl` is optional; if no app URL is provided,
send `null` or an empty string according to the frontend's API contract.
Do not treat this endpoint as a partial PATCH request.

### 8.2 Successful response observed in Postman

``` json
{
  "data": {
    "onboardingReference": "RTTMT-ONB-C6448260",
    "brandName": "RTTMT Updated",
    "businessCategory": "FINANCIAL_SERVICES_FINTECH",
    "subCategory": "Payment Intermediaries & Gateways",
    "websiteUrl": "https://rttmt.in",
    "mobileAppUrl": "https://play.google.com/store/apps/details?id=com.rttmt",
    "businessDescription": "Updated business description for testing.",
    "expectedMonthlyVolume": "TIER_3",
    "averageTransactionValue": 5000.00,
    "completed": true
  },
  "message": "Operation completed successfully",
  "success": true,
  "timestamp": "2026-12-11T12:02:14.854581700Z",
  "traceId": "86b7a81e-26ec-4d1d-9500-e37b06629802"
}
```

------------------------------------------------------------------------

## 9. Request field reference

  ---------------------------------------------------------------------------------------
  Field                       Type                          Required Description
  --------------------------- ---------------- --------------------- --------------------
  `brandName`                 String                             Yes Merchant's
                                                                     brand/business
                                                                     display name

  `businessCategory`          String                             Yes Category `code` from
                                                                     the categories API

  `subCategory`               String                             Yes Exact selected
                                                                     subcategory `value`
                                                                     for that category

  `websiteUrl`                String                             Yes Valid business
                                                                     website URL

  `mobileAppUrl`              String                              No Mobile application
                                                                     URL, if applicable

  `businessDescription`       String                             Yes Description of the
                                                                     merchant's business

  `expectedMonthlyVolume`     String                             Yes Transaction-volume
                                                                     tier `code`

  `averageTransactionValue`   Number                             Yes Average transaction
                                                                     value
  ---------------------------------------------------------------------------------------

Validation rules from the Step 2 API contract:

-   `brandName`: required, trimmed, maximum 255 characters.
-   `businessCategory`: required; must be a supported category code.
-   `subCategory`: required; must be a valid subcategory for the
    selected category; maximum 150 characters.
-   `websiteUrl`: required valid URL; maximum 500 characters.
-   `mobileAppUrl`: optional valid URL; maximum 500 characters. Blank
    input is normalized to `null`.
-   `businessDescription`: required, trimmed, 1--1000 characters.
-   `expectedMonthlyVolume`: required; must be a supported tier code.
-   `averageTransactionValue`: required decimal value, at least `0.01`,
    maximum two decimal places, with up to 17 integer digits.

------------------------------------------------------------------------

## 10. Frontend integration flow

Recommended Step 2 screen flow:

1.  Confirm the frontend has a valid onboarding access JWT.
2.  Read the current `onboardingReference` from the authenticated
    onboarding state.
3.  Call `GET /master-data/business-categories`.
4.  Call `GET /master-data/monthly-transaction-volumes`.
5.  Call `GET /onboarding/{onboardingReference}/business-profile`.
6.  Populate the form from the saved profile response, if present.
7.  When the category changes, call the matching subcategory endpoint
    and clear any old subcategory selection.
8.  Let the merchant complete or edit the fields.
9.  On Save/Continue, send the complete payload using
    `PUT /onboarding/{onboardingReference}/business-profile`.
10. On success, update the frontend state using the returned `data`.
11. Continue to the next onboarding step only after the save succeeds.

### Important frontend rules

-   Use the API base URL from environment configuration. For local
    development it is `http://localhost:8080/api/v1`.
-   Add the Bearer token to authenticated requests through the shared
    Axios/API client.
-   Do not put the JWT directly into a component or hardcode it.
-   Use the category code for the subcategory URL.
-   Use the returned subcategory `value` in the PUT payload.
-   Use the transaction tier `code`, not its display label.
-   Keep the existing Step 2 UI and styling unless a UI change is
    specifically requested.
-   Show loading, validation, and API error states.
-   Prevent duplicate submissions while a save is in progress.
-   Do not navigate to Step 3 if the PUT request fails.
-   When reopening Step 2, load the saved data using GET rather than
    assuming the form is blank.

------------------------------------------------------------------------

## 11. Postman test checklist and observed results

  -----------------------------------------------------------------------
  Test                                Result
  ----------------------------------- -----------------------------------
  GET business categories             Successful response; 7 categories
                                      returned

  GET SaaS subcategories              Successful response; 5
                                      subcategories returned

  GET FinTech subcategories           Successful response; 5
                                      subcategories returned

  GET monthly transaction volumes     Successful response; 5 tiers
                                      returned

  PUT Business Profile                Successful response; updated
                                      profile returned

  GET Business Profile after save     Successful response; saved values
                                      returned and `completed: true`
  -----------------------------------------------------------------------

### Persistence check

The supplied PUT response and subsequent GET response contain the same
updated profile values:

-   Brand: `RTTMT Updated`
-   Category: `FINANCIAL_SERVICES_FINTECH`
-   Subcategory: `Payment Intermediaries & Gateways`
-   Website: `https://rttmt.in`
-   Mobile app URL:
    `https://play.google.com/store/apps/details?id=com.rttmt`
-   Expected monthly volume: `TIER_3`
-   Average transaction value: `5000.00`
-   Completed: `true`

This confirms that the API returned the saved values after the update.

### Scope of the testing evidence

The successful responses above are the actual Postman results supplied
for this document. They establish successful positive-path testing. They
do not, by themselves, establish that every negative validation case,
missing-token case, expired-token case, or cross-merchant ownership case
has been tested.

------------------------------------------------------------------------

## 12. Step 2 completion

Based on the supplied Postman responses, all five Step 2 APIs have
passed positive-path testing.

**Step 2 backend status:** Postman positive-path testing successful.\
**Next activity:** Integrate the five APIs into the existing Step 2
frontend and test the merchant journey in the browser.

No additional Step 2 endpoint is identified as necessary by the current
API contract.

------------------------------------------------------------------------

## 13. Quick Postman reference

Set these variables in a Postman environment if useful:

  Variable                Example
  ----------------------- --------------------------------
  `baseUrl`               `http://localhost:8080/api/v1`
  `accessToken`           `<ONBOARDING_ACCESS_JWT>`
  `onboardingReference`   `RTTMT-ONB-C6448260`

Use:

``` http
Authorization: Bearer {{accessToken}}
```

Example URLs:

``` http
GET  {{baseUrl}}/master-data/business-categories
GET  {{baseUrl}}/master-data/business-categories/FINANCIAL_SERVICES_FINTECH/subcategories
GET  {{baseUrl}}/master-data/monthly-transaction-volumes
GET  {{baseUrl}}/onboarding/{{onboardingReference}}/business-profile
PUT  {{baseUrl}}/onboarding/{{onboardingReference}}/business-profile
```

For the PUT request, select **Body → raw → JSON** and use the complete
payload from Section 8.1.
