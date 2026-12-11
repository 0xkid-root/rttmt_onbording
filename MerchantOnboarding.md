# RTTMT – Merchant Onboarding
## Step 1: Account Verification API Documentation

**Product:** Real-Time Transaction Monitoring & Threat Intelligence Platform (RTTMT)  
**Module:** Merchant Onboarding – Account Verification  
**Backend:** Spring Boot  
**API Version:** v1  
**Environment:** Local Development  
**Base URL:** `http://localhost:8080`  
**Status:** Implemented and tested through Postman

---

# 1. Overview

The Account Verification module verifies a merchant's email address and mobile number before allowing the merchant to proceed with onboarding.

The merchant completes the following activities:

1. Enters their work email address.
2. Receives an email OTP.
3. Verifies the email OTP.
4. Enters their mobile number.
5. Receives a mobile OTP.
6. Verifies the mobile OTP.
7. Enters their password and confirms it.
8. Accepts the Merchant Agreement, Terms of Service and Privacy Policy.
9. Clicks **Save & Continue**.

The frontend automatically requests an onboarding access token after the merchant clicks Save & Continue.

The merchant does not need to manually request a token.

## 1.1 Authentication flow

```text
Merchant
   |
   v
Enter Work Email
   |
   v
Email OTP Send
   |
   v
Email OTP Verify
   |
   v
Enter Mobile Number
   |
   v
Mobile OTP Send
   |
   v
Mobile OTP Verify
   |
   v
Enter Password + Accept Agreements
   |
   v
Click Save & Continue
   |
   v
Request Onboarding Access Token
   |
   v
Receive JWT
   |
   v
Create Merchant Onboarding Application
```

# 2. API Summary

| No. | API | HTTP Method | Authentication |
|---|---|---|---|
| 1 | `/api/v1/auth/onboarding/email-otp/send` | POST | Public |
| 2 | `/api/v1/auth/onboarding/email-otp/verify` | POST | Public |
| 3 | `/api/v1/auth/onboarding/mobile-otp/send` | POST | Public |
| 4 | `/api/v1/auth/onboarding/mobile-otp/verify` | POST | Public |
| 5 | `/api/v1/auth/onboarding/token` | POST | Public |
| 6 | `/api/v1/onboarding/applications` | POST | Required |

All six endpoints use JSON request and response bodies.

# 3. Email OTP Send API

## Endpoint

**POST**

`http://localhost:8080/api/v1/auth/onboarding/email-otp/send`

### Purpose

- Accepts the merchant's email address.
- Sends an email verification OTP through MSG91.
- Automatically creates a verification session when the request starts a new flow.
- Returns the verification session to the frontend.

### Request Headers

```http
Content-Type: application/json
```

### Request Payload

```json
{
  "email": "merchant@example.com"
}
```

### Successful Response

```json
{
  "data": {
    "message": "If the email address is valid, a verification code has been sent.",
    "expiresInSeconds": 300,
    "resendCooldownSeconds": 60,
    "verificationSession": "<VERIFICATION_SESSION>",
    "sessionExpiresAt": "<SESSION_EXPIRY_TIMESTAMP>",
    "sessionExpiresInSeconds": 1800
  },
  "message": "Operation completed successfully",
  "success": true,
  "timestamp": "<TIMESTAMP>",
  "traceId": "<TRACE_ID>"
}
```

### Response Field Explanation

| Field | Description |
|---|---|
| `message` | OTP dispatch response message |
| `expiresInSeconds` | OTP validity: 300 seconds (5 minutes) |
| `resendCooldownSeconds` | Resend waiting period: 60 seconds |
| `verificationSession` | Session token connecting email and mobile verification |
| `sessionExpiresAt` | Session expiry timestamp |
| `sessionExpiresInSeconds` | Remaining session lifetime |
| `success` | Indicates successful API execution |
| `traceId` | Unique request identifier for troubleshooting |

**Important:** Save `verificationSession` from this response. The same session must be used throughout the email and mobile verification flow.

# 4. Email OTP Verify API

## Endpoint

**POST**

`http://localhost:8080/api/v1/auth/onboarding/email-otp/verify`

### Purpose

- Verifies the OTP entered by the merchant.
- Checks the email address and verification session.
- Returns a verification grant after successful verification.

### Request Headers

```http
Content-Type: application/json
```

### Request Payload

```json
{
  "email": "merchant@example.com",
  "otp": "<EMAIL_OTP>",
  "verificationSession": "<VERIFICATION_SESSION>"
}
```

### Successful Response

```json
{
  "data": {
    "verified": true,
    "message": "Email verified successfully.",
    "verificationGrant": "<EMAIL_VERIFICATION_GRANT>"
  },
  "message": "Operation completed successfully",
  "success": true,
  "timestamp": "<TIMESTAMP>",
  "traceId": "<TRACE_ID>"
}
```

### Response Field Explanation

| Field | Description |
|---|---|
| `verified` | Indicates successful email verification |
| `message` | Verification result |
| `verificationGrant` | Proof of successful email verification |
| `success` | Indicates successful API execution |
| `traceId` | Unique request identifier |

**Important:** Save `verificationGrant`. It will be required when requesting the onboarding access token.

# 5. Mobile OTP Send API

## Endpoint

**POST**

`http://localhost:8080/api/v1/auth/onboarding/mobile-otp/send`

### Purpose

- Accepts the merchant's mobile number.
- Sends a mobile verification OTP through MSG91.
- Reuses the existing email verification session.
- Returns the same session information.

### Request Headers

```http
Content-Type: application/json
```

### Request Payload

```json
{
  "mobileNumber": "6299349073",
  "verificationSession": "<VERIFICATION_SESSION>"
}
```

### Successful Response

```json
{
  "data": {
    "message": "A verification code has been sent to your mobile number.",
    "expiresInSeconds": 300,
    "resendCooldownSeconds": 60,
    "verificationSession": "<VERIFICATION_SESSION>",
    "sessionExpiresAt": "<SESSION_EXPIRY_TIMESTAMP>",
    "sessionExpiresInSeconds": 1669
  },
  "message": "Operation completed successfully",
  "success": true,
  "timestamp": "<TIMESTAMP>",
  "traceId": "<TRACE_ID>"
}
```

### Response Field Explanation

| Field | Description |
|---|---|
| `message` | Mobile OTP dispatch message |
| `expiresInSeconds` | OTP validity: 300 seconds |
| `resendCooldownSeconds` | Resend waiting period: 60 seconds |
| `verificationSession` | Existing verification session |
| `sessionExpiresAt` | Session expiry timestamp |
| `sessionExpiresInSeconds` | Remaining session lifetime |

**Important:** The mobile OTP request must use the same verification session created during the email OTP send request.

The session countdown decreases as time passes. This is expected.

# 6. Mobile OTP Verify API

## Endpoint

**POST**

`http://localhost:8080/api/v1/auth/onboarding/mobile-otp/verify`

### Purpose

- Verifies the merchant's mobile OTP.
- Checks the mobile number and verification session.
- Returns a mobile verification grant.

### Request Headers

```http
Content-Type: application/json
```

### Request Payload

```json
{
  "mobileNumber": "6299349073",
  "otp": "<MOBILE_OTP>",
  "verificationSession": "<VERIFICATION_SESSION>"
}
```

### Successful Response

```json
{
  "data": {
    "verified": true,
    "message": "Mobile verified successfully.",
    "verificationGrant": "<MOBILE_VERIFICATION_GRANT>"
  },
  "message": "Operation completed successfully",
  "success": true,
  "timestamp": "<TIMESTAMP>",
  "traceId": "<TRACE_ID>"
}
```

### Response Field Explanation

| Field | Description |
|---|---|
| `verified` | Indicates successful mobile verification |
| `message` | Verification result |
| `verificationGrant` | Proof of successful mobile verification |
| `success` | Indicates successful API execution |
| `traceId` | Unique request identifier |

**Important:** Save the mobile verification grant. Both email and mobile verification grants are required for token issuance.

# 7. Onboarding Access Token API

## Endpoint

**POST**

`http://localhost:8080/api/v1/auth/onboarding/token`

### Purpose

This API issues an onboarding access JWT after successful verification of both email and mobile numbers.

The frontend calls this API automatically when the merchant clicks **Save & Continue**.

The merchant does not need to see or manually interact with this API.

### Request Headers

```http
Content-Type: application/json
```

### Request Payload

```json
{
  "email": "merchant@example.com",
  "mobileNumber": "6299349073",
  "verificationSession": "<VERIFICATION_SESSION>",
  "emailVerificationGrant": "<EMAIL_VERIFICATION_GRANT>",
  "mobileVerificationGrant": "<MOBILE_VERIFICATION_GRANT>"
}
```

### Successful Response

```json
{
  "data": {
    "merchantId": 1,
    "accessToken": "<ONBOARDING_ACCESS_JWT>",
    "tokenType": "Bearer",
    "expiresAt": "<TOKEN_EXPIRY_TIMESTAMP>",
    "expiresInSeconds": 900,
    "authority": "ONBOARDING_ACCESS"
  },
  "message": "Onboarding access token issued.",
  "success": true,
  "timestamp": "<TIMESTAMP>",
  "traceId": "<TRACE_ID>"
}
```

### Response Field Explanation

| Field | Description |
|---|---|
| `merchantId` | Merchant account identifier |
| `accessToken` | JWT issued by the backend |
| `tokenType` | Authentication scheme |
| `expiresAt` | Token expiry timestamp |
| `expiresInSeconds` | Token validity: 900 seconds (15 minutes) |
| `authority` | Token authority: `ONBOARDING_ACCESS` |

### Backend validation

Before issuing the token, the backend validates:

1. Verification session exists and is active.
2. Email verification grant is valid.
3. Mobile verification grant is valid.
4. Both grants belong to the same verification session.
5. Both grants match the supplied contact details.
6. Both grants are unused and unexpired.
7. Both contact verifications are still valid.

After successful validation, the backend consumes the grants and issues the onboarding access JWT.

# 8. JWT Authentication for Protected APIs

After receiving the access token, the frontend must use it to authenticate protected onboarding API requests.

### Required Header

```http
Authorization: Bearer <ONBOARDING_ACCESS_JWT>
Content-Type: application/json
```

### Example

```http
POST http://localhost:8080/api/v1/onboarding/...
```

Headers:

```http
Authorization: Bearer <ONBOARDING_ACCESS_JWT>
Content-Type: application/json
```

**Important:** The token API and onboarding application creation API have different responsibilities.

- Token API: Issues authentication credentials.
- Application creation API: Creates or continues the merchant onboarding application.

The exact application creation route and payload should be taken from the implemented backend controller and its request DTO. They are not assumed or invented in this document.

# 9. Complete Postman Testing Sequence

Test the APIs in the following order.

| Step | API | Required Output |
|---|---|---|
| 1 | Email OTP Send | Verification session |
| 2 | Email OTP Verify | Email verification grant |
| 3 | Mobile OTP Send | Same verification session |
| 4 | Mobile OTP Verify | Mobile verification grant |
| 5 | Onboarding Token | Access JWT |

### Values to save during testing

After Step 1:

```text
verificationSession
```

After Step 2:

```text
emailVerificationGrant
```

After Step 4:

```text
mobileVerificationGrant
```

After Step 5:

```text
accessToken
merchantId
```

Use these values in the next API requests as described above.

# 10. Frontend Integration Flow

The frontend should follow the merchant's actual screen flow.

### A. Email verification

1. Merchant enters email.
2. Frontend calls email OTP send.
3. Frontend stores `verificationSession`.
4. Merchant enters OTP.
5. Frontend calls email OTP verify.
6. Frontend stores `emailVerificationGrant`.
7. Display Email: VERIFIED.

### B. Mobile verification

1. Merchant enters mobile number.
2. Frontend calls mobile OTP send with the stored session.
3. Merchant enters OTP.
4. Frontend calls mobile OTP verify.
5. Frontend stores `mobileVerificationGrant`.
6. Display Mobile: VERIFIED.

### C. Save & Continue

Merchant enters:

- Password
- Confirm Password

Merchant accepts:

- Merchant Agreement
- Terms of Service
- Privacy Policy

When the merchant clicks Save & Continue:

1. Frontend validates password and confirmation.
2. Frontend checks required agreements.
3. Frontend calls the onboarding token API.
4. Frontend receives the JWT.
5. Frontend calls the onboarding application creation API using the JWT.
6. Frontend continues to Step 2 – Business Profile after successful application creation.

### Important frontend implementation notes

- Do not ask the merchant to manually create a verification session.
- Do not create another session between email and mobile verification.
- Preserve the same session for both channels.
- Keep the verification grants available until the token request completes.
- Do not expose OTPs, grants or JWTs in application logs.
- Handle token expiration and verification failures appropriately.
- The password and agreement data must be submitted through the appropriate application/account creation request; the token API payload shown above does not contain them.

# 11. Verification Session and Token Expiry

| Item | Configured/observed duration |
|---|---:|
| Email OTP | 5 minutes |
| Mobile OTP | 5 minutes |
| OTP resend cooldown | 60 seconds |
| Verification session | 30 minutes |
| Onboarding JWT | 15 minutes |

The session and JWT have separate lifetimes.

The verification session connects the two verification channels. The JWT authenticates the merchant for protected onboarding APIs.

# 12. Security and Verification Design

The implementation uses the following design principles:

- OTP values are stored as hashes rather than plaintext.
- Verification grants are opaque, single-use credentials.
- Verification grants are bound to the relevant contact and channel.
- Verification grants are associated with the same verification session.
- Session and grant expiry are checked by the backend.
- The onboarding JWT is signed using HS256.
- Protected onboarding APIs require the onboarding access authority.
- The backend validates the JWT before allowing protected operations.

# 13. Postman Testing Results

The following five API calls were successfully tested in the local environment.

| API | Result |
|---|---|
| Email OTP Send | SUCCESS |
| Email OTP Verify | SUCCESS |
| Mobile OTP Send | SUCCESS |
| Mobile OTP Verify | SUCCESS |
| Onboarding Token | SUCCESS |

**Total: 5 successful API calls out of 5 tested.**

The observed token response returned:

- `merchantId`: 1
- `tokenType`: Bearer
- `authority`: ONBOARDING_ACCESS
- `expiresInSeconds`: 900
- `success`: true

These results confirm that the sequential email/mobile verification and token issuance flow worked in the Postman test.

# 14. Local Development Configuration

### Backend URL

```text
http://localhost:8080
```

### Health Check

```http
GET http://localhost:8080/actuator/health
```

### Run Backend

```powershell
cd C:\Users\techa\Desktop\RTTMT_PROJECT\rttmt-backend
.\mvnw.cmd spring-boot:run
```

### Testing Tools

- Postman – API testing
- MySQL Workbench – Database inspection
- Spring Boot – Backend application
- MSG91 – Email and mobile OTP delivery

# 15. Final Module Status

**Module:** Step 1 – Account Verification

**Current status:** Implemented and Postman-tested.

Completed functionality:

- Email OTP send and verification.
- Mobile OTP send and verification.
- Automatic verification session creation.
- Sequential email and mobile verification.
- Single-use verification grants.
- Onboarding access JWT issuance.
- JWT authentication for protected onboarding APIs.

**Next development activity:** Test the merchant onboarding application creation API using the issued JWT, then integrate the complete Step 1 flow with the frontend.

---

# 16. Application Creation API (Backend-Confirmed)

## Endpoint

**POST** `/api/v1/onboarding/applications`

## Authentication

Required header:

```http
Authorization: Bearer <ONBOARDING_ACCESS_JWT>
Content-Type: application/json
```

The backend also accepts an optional `Idempotency-Key` header for duplicate-request protection.

## Request DTO

```json
{
  "email": "merchant@example.com",
  "mobileNumber": "6299349073"
}
```

Only `email` and `mobileNumber` are accepted by the application creation DTO. Password and agreement fields are not accepted by this endpoint.

## Response DTO

```json
{
  "data": {
    "onboardingReference": "RTTMT-ONB-<PUBLIC_REFERENCE>",
    "status": "DRAFT",
    "currentStage": 2,
    "currentStep": 2,
    "email": "merchant@example.com",
    "mobile": "916299349073",
    "emailVerifiedAt": "<TIMESTAMP>",
    "mobileVerifiedAt": "<TIMESTAMP>",
    "createdAt": "<TIMESTAMP>",
    "businessProfileStep": 2
  },
  "message": "Operation completed successfully",
  "success": true,
  "timestamp": "<TIMESTAMP>",
  "traceId": "<TRACE_ID>"
}
```

The backend creates or returns the application owned by the authenticated merchant, generates `onboardingReference`, marks Step 1 complete, and makes Step 2 the current step. Password and merchant agreement persistence is a backend contract gap and is not invented by the frontend.

**Document:** RTTMT Merchant Onboarding – Step 1 Account Verification API  
**Version:** 1.0  
**Environment:** Local Development  
**API Base URL:** `http://localhost:8080`  
**Status:** Postman testing completed for all five documented APIs.
