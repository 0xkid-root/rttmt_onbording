# RTTMT Frontend Implementation Tracker

## A. Project Information

- Project: RTTMT Merchant Onboarding
- Framework: Next.js 16.4.2, App Router
- UI: React 19.3.0, TypeScript 5, Tailwind CSS 4
- Backend: Spring Boot 4.1.2, Java 21, MySQL 8
- Backend base URL: `http://localhost:8080`
- Frontend API environment: `NEXT_PUBLIC_API_BASE_URL`
- Installed packages: Axios, TanStack Query, Redux Toolkit, React Redux, React Hook Form, Zod, Hook Form Resolvers
- Architecture decisions:
  - Axios owns HTTP transport and authorization headers.
  - TanStack Query owns API mutation/loading/error state.
  - Redux owns auth, verification, onboarding, and UI state.
  - React Hook Form/Zod remain the validation direction for form work; existing cross-step wizard state remains in React Context to avoid unnecessary restructuring.
  - Verification grants and sessions are Redux memory state only and are cleared after token issuance or contact changes.

## B. Architecture Status

| Area | Status | Notes |
|---|---|---|
| Axios setup | IMPLEMENTED | Central instance, base URL env, bearer token support, JSON headers, centralized error helper |
| TanStack Query provider | IMPLEMENTED | Root provider with retries disabled for mutations |
| Redux store | IMPLEMENTED | Root store with auth, verification, onboarding, and UI slices |
| Redux slices | IMPLEMENTED | Memory-only verification credentials and auth token |
| React Hook Form | IN PROGRESS | Dependency present; existing step forms retain their working state implementation |
| Zod validation | IMPLEMENTED | Existing step schemas preserved and Step 1 mock wording removed |
| Routing | IMPLEMENTED | App Router routes `/` and `/onboarding` and `/onboarding/status` |
| Environment configuration | IMPLEMENTED | `.env.local` contains public local backend URL |

## C. API Integration Tracker

| API / Route | HTTP | Backend API | Postman | Frontend integrated | Frontend tested | Status |
|---|---|---|---|---|---|---|
| `/api/v1/auth/onboarding/email-otp/send` | POST | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/auth/onboarding/email-otp/verify` | POST | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/auth/onboarding/mobile-otp/send` | POST | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/auth/onboarding/mobile-otp/verify` | POST | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/auth/onboarding/token` | POST | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/onboarding/applications` | POST | YES | BACKEND TESTED | IMPLEMENTED | PENDING | IN PROGRESS |

Frontend live testing remains pending a complete browser flow and real OTP/provider delivery. Backend health endpoint returned HTTP 200 locally.

## D. Nine-Step Onboarding Progress

| Step | UI | API Documentation | Backend API | Frontend Integration | Validation | Testing | Pending |
|---|---|---|---|---|---|---|---|
| 1. Account Verification | IMPLEMENTED | IMPLEMENTED | YES (5 APIs) | IMPLEMENTED | IMPLEMENTED | PENDING | Live browser OTP and token issuance; application creation contract |
| 2. Business Profile | IMPLEMENTED | NOT STARTED | UNKNOWN | NOT STARTED | IMPLEMENTED | PENDING | Backend contract |
| 3. Company Details | IMPLEMENTED | NOT STARTED | UNKNOWN | NOT STARTED | IMPLEMENTED | PENDING | Backend contract |
| 4. Business Address | IMPLEMENTED | NOT STARTED | UNKNOWN | NOT STARTED | IMPLEMENTED | PENDING | Backend contract |
| 5. KYC / Authorized Signatory | IMPLEMENTED | NOT STARTED | UNKNOWN | NOT STARTED | IMPLEMENTED | PENDING | Live provider and backend contracts |
| 6. KYB / UBO | IMPLEMENTED | NOT STARTED | UNKNOWN | NOT STARTED | IMPLEMENTED | PENDING | Live provider and backend contracts |
| 7. Settlement Bank | IMPLEMENTED | NOT STARTED | UNKNOWN | NOT STARTED | IMPLEMENTED | PENDING | Live provider and backend contracts |
| 8. Compliance | IMPLEMENTED | NOT STARTED | UNKNOWN | NOT STARTED | IMPLEMENTED | PENDING | Backend contract |
| 9. Review & Submit | IMPLEMENTED | NOT STARTED | UNKNOWN | NOT STARTED | IMPLEMENTED | PENDING | Real application submission contract |

## E. Dummy Data Removal Tracker

| File / Area | Removed / Preserved | Status |
|---|---|---|
| `otpService.ts` | Mock OTP code, fake verification, and `setTimeout` success behavior removed; module now contains no simulated API behavior | REPLACED |
| `OtpVerificationDialog.tsx` | Demo code banner and demo auto-fill removed; real send/verify mutations added | REPLACED |
| `DemoAlert.tsx` | Demo OTP claim replaced with live-Step-1/development preview wording | UPDATED |
| Step 1 Zod schema | Mock OTP validation wording replaced with real verification wording | UPDATED |
| Step 7 bank verification | Explicit demo/penny-drop simulation preserved; no backend contract supplied | PRESERVED |
| PAN/KYC/KYB identity providers | Explicit demo providers preserved; no backend contracts supplied | PRESERVED |
| Final application submission | Existing fake reference submission remains outside real Step 1 integration; must not be represented as live submission | BLOCKED |
| Test fixtures/mocks | Preserved for test coverage and demo UI where clearly labeled | PRESERVED |

## F. Bugs and Pending Tasks

| Bug / Task | Affected File | Priority | Status | Resolution |
|---|---|---|---|---|
| Application creation route and request DTO are not documented | `MerchantOnboarding.md` / Step 1 | HIGH | BLOCKED | Do not invent. Wait for implemented backend controller/DTO. |
| Save & Continue stops after token issuance | `useOnboardingWizard.ts` | HIGH | BLOCKED | Correct behavior until application creation route and payload are available. |
| Live browser OTP/provider test | Account Verification UI | HIGH | PENDING | Execute against local backend with a valid test contact. |
| Next.js security vulnerability nudge | `package.json` | HIGH | PENDING | Upgrade after selecting worktree strategy. |
| Final submission remains simulated | `storageService.ts` | MEDIUM | BLOCKED | Replace only after backend submission contract is documented. |

## G. Development History

- 2026-12-11: Completed project audit and Next.js 16 App Router documentation review.
- 2026-12-11: Added centralized Axios, Redux store/slices, TanStack Query provider, `.env.local`, API endpoints, and account-verification hooks/service/types.
- 2026-12-11: Replaced mock Step 1 OTP UI behavior with backend mutation flow for send/verify and onboarding token issuance.
- 2026-12-11: Removed demo OTP code exposure and mock OTP service behavior.
- 2026-12-11: Recorded application creation as blocked because no route or payload contract exists.
- 2026-12-11: Inspected backend `OnboardingApplicationController`, `CreateOnboardingRequest`, `OnboardingApplicationResponse`, and `OnboardingApplicationService`.
- 2026-12-11: Integrated `POST /api/v1/onboarding/applications` with Bearer JWT and optional `Idempotency-Key`.
- 2026-12-11: Confirmed application payload contains only `email` and `mobileNumber`; password and agreement fields are not supported by the backend contract.
- 2026-12-11: Step 1 now issues/reuses the onboarding JWT, creates or returns the existing idempotent application, stores the onboarding reference, and advances to Step 2.
- 2026-12-11: TypeScript typecheck passed. Existing test suite passed. Backend health returned HTTP 200.
- 2026-12-11: ESLint passed after removing synchronous OTP dialog effect state updates.
- 2026-12-11: Production build compiled, type-checked, and generated all App Router routes; Next.js emitted a known-security-vulnerability upgrade reminder for 16.4.2.
- 2026-12-11: Final typecheck, test suite, and lint passed. Production build passed; live browser end-to-end testing remains pending real OTP delivery.
