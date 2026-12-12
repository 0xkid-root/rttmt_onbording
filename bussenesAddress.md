# RTTMT – Merchant Onboarding
## Step 4: Business Address Integration & API Testing Documentation

**Project:** Real-Time Transaction Monitoring & Threat Intelligence Platform (RTTMT)  
**Module:** Merchant Onboarding  
**Step:** 4 – Business Address  
**Backend:** Java 21, Spring Boot, MySQL 8  
**API Base URL:** `http://localhost:8080`  
**Onboarding Reference:** `RTTMT-ONB-205D696B`  
**Testing Tool:** Postman  
**Testing Date:** 12 December 2026

---

# 1. Overview

Step 4 collects the merchant's registered business address and operating business address.

The merchant can choose between:

- Using the same address for registered and operating addresses.
- Providing a separate operating address.

The backend saves the address information in the merchant onboarding details and returns the saved information through the GET API.

**Step 4 testing status: PASSED.**

# 2. Authentication Architecture

The Business Address APIs are protected and require a valid onboarding access token.

RTTMT uses two different tokens.

| Token | Purpose | Validity |
|---|---|---|
| Access Token | Authorization for protected onboarding APIs | 15 minutes |
| Refresh Token | Obtaining a new access token | 7 days |

### Access Token

Send the access token through the Authorization header.

`Authorization: Bearer YOUR_ACCESS_TOKEN`

The access token must belong to the merchant's onboarding session.

### Refresh Token

The refresh token is stored in an HttpOnly cookie:

`RTTMT_ONBOARDING_REFRESH`

When the access token expires, the refresh endpoint can issue a new access token and rotate the refresh cookie.

**Refresh API**

`POST /api/v1/auth/onboarding/refresh`

Required header:

`Origin: http://localhost:3000`

The refresh cookie must also be sent with the request.

A successful refresh response includes:

- merchantId
- accessToken
- tokenType
- expiresAt
- expiresInSeconds
- authority

The new access token must be used for subsequent protected API requests.

Note: Postman does not automatically execute the frontend Axios refresh interceptor. Refresh must be called separately during manual Postman testing.

# 3. Business Address API Endpoints

Both APIs use the same endpoint with different HTTP methods.

| Operation | Method | Endpoint |
|---|---|---|
| Retrieve Business Address | GET | `/api/v1/onboarding/{onboardingReference}/business-address` |
| Save Business Address | PUT | `/api/v1/onboarding/{onboardingReference}/business-address` |

### Complete GET URL

`http://localhost:8080/api/v1/onboarding/RTTMT-ONB-205D696B/business-address`

### Complete PUT URL

`http://localhost:8080/api/v1/onboarding/RTTMT-ONB-205D696B/business-address`

# 4. API 1 – Retrieve Existing Business Address

**HTTP Method:** GET

**URL:**

`http://localhost:8080/api/v1/onboarding/RTTMT-ONB-205D696B/business-address`

### Headers

| Key | Value |
|---|---|
| Authorization | Bearer YOUR_ACCESS_TOKEN |
| Accept | application/json |

### Expected behavior before saving

When the merchant has not saved an address, the address fields can be null and completed should be false.

### Expected behavior after saving

The API returns the previously saved registered and operating addresses.

# 5. API 2 – Save Business Address

**HTTP Method:** PUT

**URL:**

`http://localhost:8080/api/v1/onboarding/RTTMT-ONB-205D696B/business-address`

### Headers

| Key | Value |
|---|---|
| Authorization | Bearer YOUR_ACCESS_TOKEN |
| Content-Type | application/json |
| Accept | application/json |

### Request Body

The following is the sample payload used in testing.

```json
{
  "registeredAddress": {
    "line1": "Office No. 101, Example Business Park",
    "line2": "Andheri East",
    "landmark": "Near Metro Station",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postalCode": "400069"
  },
  "operatingAddress": null,
  "isOperatingAddressSame": true
}
```

### Field descriptions

| Field | Required | Description |
|---|---|---|
| registeredAddress | Yes | Merchant registered address |
| line1 | Yes | Address line 1 |
| line2 | No | Address line 2 |
| landmark | No | Nearby landmark |
| city | Yes | City |
| state | Yes | Indian state or union territory |
| postalCode | Yes | Six-digit PIN code |
| operatingAddress | Conditional | Separate operating address |
| isOperatingAddressSame | Yes | Indicates whether both addresses are the same |

### Same Address Scenario

When `isOperatingAddressSame` is true:

- Send the registered address.
- Set operatingAddress to null.
- Backend mirrors the registered address into the operating address in the response.

### Different Address Scenario

When `isOperatingAddressSame` is false:

- Send the registered address.
- Provide a complete operatingAddress object.
- Backend requires the separate operating address.

If the operating address is missing, the API returns `OPERATING_ADDRESS_REQUIRED`.

# 6. Successful PUT API Response

**HTTP Status:** 200 OK

**Testing Result:** SUCCESS

```json
{
  "data": {
    "onboardingReference": "RTTMT-ONB-205D696B",
    "registeredAddress": {
      "line1": "Office No. 101, Example Business Park",
      "line2": "Andheri East",
      "landmark": "Near Metro Station",
      "city": "Mumbai",
      "state": "Maharashtra",
      "postalCode": "400069"
    },
    "operatingAddress": {
      "line1": "Office No. 101, Example Business Park",
      "line2": "Andheri East",
      "landmark": "Near Metro Station",
      "city": "Mumbai",
      "state": "Maharashtra",
      "postalCode": "400069"
    },
    "isOperatingAddressSame": true,
    "completed": true
  },
  "message": "Operation completed successfully",
  "success": true,
  "timestamp": "2026-12-12T10:41:00.220557400Z",
  "traceId": "217c08d2-40b9-4b63-a6c3-9baeafe9b402"
}
```

### PUT Response Verification

- Registered address saved successfully.
- Operating address returned successfully.
- Operating address matches registered address.
- isOperatingAddressSame is true.
- completed is true.
- API returned success true.

**Result: PASS**

# 7. GET API – Verify Saved Business Address

After saving the address, the GET API was called again.

**HTTP Method:** GET

**HTTP Status:** 200 OK

**Testing Result:** SUCCESS

The GET response returned the saved address:

```json
{
  "data": {
    "onboardingReference": "RTTMT-ONB-205D696B",
    "registeredAddress": {
      "line1": "Office No. 101, Example Business Park",
      "line2": "Andheri East",
      "landmark": "Near Metro Station",
      "city": "Mumbai",
      "state": "Maharashtra",
      "postalCode": "400069"
    },
    "operatingAddress": {
      "line1": "Office No. 101, Example Business Park",
      "line2": "Andheri East",
      "landmark": "Near Metro Station",
      "city": "Mumbai",
      "state": "Maharashtra",
      "postalCode": "400069"
    },
    "isOperatingAddressSame": true,
    "completed": true
  },
  "message": "Operation completed successfully",
  "success": true
}
```

### GET Response Verification

- Previously saved registered address retrieved.
- Previously saved operating address retrieved.
- Both addresses match.
- Completion status remains true.

**Result: PASS**

# 8. Address Validation Rules

The backend validation rules identified during the Step 4 inspection are:

| Field | Validation |
|---|---|
| registeredAddress | Required |
| line1 | Required, maximum 255 characters |
| line2 | Optional, maximum 255 characters |
| landmark | Optional, maximum 255 characters |
| city | Required, maximum 150 characters |
| state | Required, maximum 100 characters; valid Indian state/UT name |
| postalCode | Required, exactly six digits |
| operatingAddress | Required when addresses are different |

The backend trims address input before saving.

# 9. Database Verification

Business address details are stored in:

- `merchant_onboarding`
- `merchant_onboarding_details`

The registered address uses the `reg_*` columns.

The operating address uses the `opr_*` columns.

The same-address flag is stored in `is_operating_address_same`.

### MySQL Verification Query

```sql
SELECT
    o.onboarding_reference,
    d.reg_address_line,
    d.reg_address_line2,
    d.reg_landmark,
    d.reg_city,
    d.reg_state,
    d.reg_pin_code,
    d.opr_address_line,
    d.opr_address_line2,
    d.opr_landmark,
    d.opr_city,
    d.opr_state,
    d.opr_pin_code,
    d.is_operating_address_same
FROM merchant_onboarding o
JOIN merchant_onboarding_details d
    ON d.onboarding_id = o.id
WHERE o.onboarding_reference =
    'RTTMT-ONB-205D696B';
```

Expected database values:

- Registered address: populated.
- Operating address: populated.
- Same-address flag: true.

# 10. Onboarding Progress Verification

According to the backend inspection, a successful Step 4 save advances the onboarding progress when the current step is 4 or earlier.

The reported behavior is:

- currentStep advances to 5.
- currentStage advances to 4.
- Step 4 progress is marked completed.

### SQL Verification

```sql
SELECT
    o.onboarding_reference,
    o.current_step,
    o.current_stage,
    p.step_number,
    p.step_status,
    p.completed_at
FROM merchant_onboarding o
LEFT JOIN merchant_onboarding_step_progress p
    ON p.onboarding_id = o.id
   AND p.step_number = 4
WHERE o.onboarding_reference =
    'RTTMT-ONB-205D696B';
```

Run this query to confirm the actual database progress state.

# 11. CIN and GSTIN Integration Relationship

Step 4 address handling is separate from GSTIN verification.

### CIN Verification

A successful CIN verification can provide a registered address.

The current backend behavior identified during inspection is:

- Provider registered address is retained separately.
- Only registered address line 1 can be prefilled.
- Prefill occurs only when the merchant's registered address line is blank.
- The backend does not automatically parse the provider's complete address into city, state and postal code.
- A manually entered registered address is preserved when CIN verification happens later.

### GSTIN Verification

The GSTIN verification response tested for this merchant did not contain a business address.

Therefore, GSTIN verification does not automatically populate the Step 4 address.

### Current Testing Situation

CIN verification is currently pending because the CrimeScan provider returned a request-limit error during earlier testing.

Step 4 has nevertheless been saved successfully using the manual address payload.

This does not mean CIN verification has been completed.

# 12. Final Postman Test Checklist

| Test Case | Expected Result | Actual Result |
|---|---|---|
| GET before saving | Empty/null address | Previously observed |
| PUT with same address | Save successfully | PASS |
| Registered address | Saved | PASS |
| Operating address | Mirrors registered address | PASS |
| Same-address flag | true | PASS |
| completed | true | PASS |
| GET after saving | Returns saved address | PASS |
| Refresh token API | New access token issued | PASS |
| Access token authorization | Protected API accepts valid token | Retest using latest token |
| Different operating address | Separate address saved | Not tested yet |
| Invalid PIN code | Validation error | Not tested yet |
| Missing registered address | Validation error | Not tested yet |
| Database persistence | Verify with SQL | Pending SQL execution |
| Onboarding progress | Verify with SQL | Pending SQL execution |

# 13. Final Conclusion

Step 4 – Business Address API integration has successfully passed the primary same-address Postman scenario.

The following operations are confirmed by the supplied API responses:

1. Business Address PUT API.
2. Registered address persistence as reflected by the subsequent GET response.
3. Operating address mirroring.
4. Same-address flag handling.
5. Completion status.
6. Business Address GET API.

The refresh endpoint has also returned a successful new onboarding access token.

**Step 4 primary API testing: PASSED.**

Remaining tests include separate operating address, invalid-input validation, and independent MySQL/onboarding-progress verification.

**Next onboarding activity:** Proceed to Step 5 after completing the remaining Step 4 checks.

---

**Important testing note:** The Mumbai address used in this test is sample data. Replace it with the actual merchant's business address in production testing.