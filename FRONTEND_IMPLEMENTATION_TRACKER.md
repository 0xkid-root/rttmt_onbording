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
  - The non-secret onboarding identity (`onboardingReference`, `merchantId`, idempotency key, progress) is persisted under `rttmt_onboarding_session_v1`, separately from the form draft, and restored after the app-start refresh only when the merchant id matches. No access/refresh tokens are stored in browser storage.

## B. Architecture Status

| Area | Status | Notes |
|---|---|---|
| Axios setup | IMPLEMENTED | Central instance, base URL env, bearer token support, JSON headers, credentialed token/refresh/logout requests, single-flight 401 refresh with one retry, centralized error helper |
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
| `/api/v1/auth/onboarding/refresh` | POST | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/auth/onboarding/logout` | POST | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/onboarding/applications` | POST | YES | BACKEND TESTED | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/master-data/business-categories` | GET | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/master-data/business-categories/{categoryCode}/subcategories` | GET | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/master-data/monthly-transaction-volumes` | GET | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/onboarding/{onboardingReference}/business-profile` | GET | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/onboarding/{onboardingReference}/business-profile` | PUT | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/onboarding/{onboardingReference}/company-details` | GET | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/onboarding/{onboardingReference}/company-details/verify-cin` | POST | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/onboarding/{onboardingReference}/company-details/verify-gstin` | POST | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/onboarding/{onboardingReference}/company-details` | PUT | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/onboarding/{onboardingReference}/business-address` | GET | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |
| `/api/v1/onboarding/{onboardingReference}/business-address` | PUT | YES | YES | IMPLEMENTED | PENDING | IN PROGRESS |

Frontend live testing remains pending a complete browser flow and real OTP/provider delivery. Backend health endpoint returned HTTP 200 locally.

## D. Nine-Step Onboarding Progress

| Step | UI | API Documentation | Backend API | Frontend Integration | Validation | Testing | Pending |
|---|---|---|---|---|---|---|---|
| 1. Account Verification | IMPLEMENTED | IMPLEMENTED | YES (5 APIs) | IMPLEMENTED | IMPLEMENTED | PENDING | Live browser OTP and token issuance; application creation contract |
| 2. Business Profile | IMPLEMENTED | IMPLEMENTED | YES (5 APIs) | IMPLEMENTED | IMPLEMENTED | PENDING | Live browser/API flow and local backend response verification |
| 3. Company Details | IMPLEMENTED | IMPLEMENTED | YES (4 APIs) | IMPLEMENTED | IMPLEMENTED | PENDING | Live browser/API flow and provider verification |
| 4. Business Address | IMPLEMENTED | IMPLEMENTED | YES (2 APIs) | IMPLEMENTED | IMPLEMENTED | PENDING | Live browser/API and separate operating-address flow |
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
| Step 2 live dropdown data | Mock business categories, subcategories, and monthly-volume tiers removed from live dropdown rendering | REPLACED |
| Step 2 saved-profile loading | Existing profile is loaded from the backend and mapped into wizard state; mock initial values no longer overwrite saved data | IMPLEMENTED |
| Step 2 save handler | Save & Continue now performs the complete live PUT and advances only after success | IMPLEMENTED |
| Step 2 GET 404 handling | HTTP 404 remains an API error; successful `completed: false` profiles are treated as valid empty profiles | CORRECTED |
| Step 2 nullable business description | API null values are mapped to empty strings; the textarea value and character counter are null-safe | CORRECTED |
| Step 2 category code selection | Category dropdown stores API `code`, while subcategory requests and saved profile values use resolved category codes | CORRECTED |
| Step 2 premature subcategory request | Subcategory query is gated on a live category code and does not execute while category data or the saved profile is initializing | CORRECTED |
| Step 7 bank verification | Explicit demo/penny-drop simulation preserved; no backend contract supplied | PRESERVED |
| PAN/KYC/KYB identity providers | Explicit demo providers preserved; no backend contracts supplied | PRESERVED |
| Final application submission | Existing fake reference submission remains outside real Step 1 integration; must not be represented as live submission | BLOCKED |
| Test fixtures/mocks | Preserved for test coverage and demo UI where clearly labeled | PRESERVED |

## F. Bugs and Pending Tasks

| Bug / Task | Affected File | Priority | Status | Resolution |
|---|---|---|---|---|
| Application creation route and request DTO | `MerchantOnboarding.md` / Step 1 | HIGH | COMPLETED | Integrated against the implemented controller and `Idempotency-Key` contract. |
| Step 2 live API browser flow | Business Profile UI | HIGH | PENDING | Execute against the local backend with a valid JWT and onboarding reference. |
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
- 2026-12-11: Implemented all five Step 2 Business Profile APIs using the shared Axios instance, existing Redux auth/onboarding state, and TanStack Query.
- 2026-12-11: Replaced live Step 2 category, subcategory, and monthly-volume dropdown mock data with API options.
- 2026-12-11: Added saved-profile loading, dynamic subcategory fetching, complete PUT save, duplicate-submit protection, and success-only navigation to Step 3.
- 2026-12-11: Added backend-contract Step 2 Zod validation and focused Step 2 validation tests.
- 2026-12-11: Typecheck and lint passed; Step 2, Step 6, Step 7, Step 8, status, wizard, and document test suites passed.
- 2026-12-11: Full `npm test` remains blocked in the existing Step 1 personal-email assertion. Step 1 was not modified.
- 2026-12-11: Production build passed on retry and emitted a known-security-vulnerability upgrade reminder for Next.js 16.4.2.
- 2026-12-12: Added HttpOnly refresh-cookie session flow: single-flight 401 refresh with one retry, app-start session restoration, and logout with local auth cleanup. Credentialed CORS stays limited to token/refresh/logout because the backend's general API policy does not allow credentials.
- 2026-12-12: Auth refresh test suite added. Typecheck, lint, full test suite, and production build passed (build required a retry after the Next.js security reminder).
- 2026-12-12: Added `rttmt_onboarding_session_v1` persistence for the onboarding reference, merchant id, idempotency key, and progress. It is written only after a successful Step 1 application creation, restored after the app-start refresh only when `merchantId` matches, and cleared on logout. Steps 2+ queries wait for `sessionRestored`; mutations await the same restoration before reading the reference.
- 2026-12-12: Added the onboarding session persistence test suite (10 checks, including reload restoration, merchant mismatch, token rotation, Step 3/Step 4 saves, query gating, logout, and OTP regression). Typecheck, lint, full `npm test`, and production build pass (build required the known Next.js 16.4.2 security reminder retry). Also restored the pre-existing `gmail.com`/`googlemail.com` disallowed-domain entries required by the Step 1 suite (removed in commit `c520717`).
