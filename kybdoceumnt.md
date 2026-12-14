# RTTMT – Step 6 Frontend Integration Document
## KYB Documents & Beneficial Ownership (UBO)

**Project:** Real-Time Transaction Monitoring & Threat Intelligence Platform (RTTMT)  
**Module:** Merchant Onboarding – Step 6  
**Frontend:** Next.js 16, React 19, TypeScript  
**Backend:** Java 21, Spring Boot  
**API Base Path:** `/api/v1/onboarding`

---

# 1. Step 6 Overview

Step 6 contains two main sections:

### Section A – KYB Documents

The merchant uploads the required company documents:

1. Certificate of Incorporation (COI)
2. Memorandum of Association / Articles of Association (MOA/AOA)
3. Board Resolution for Authorized Signatory
4. Company PAN Card
5. GST Registration Certificate (REG-06), when GSTIN is registered in Step 3.

### Section B – Beneficial Ownership Declaration

The merchant declares the individuals who own or control the company.

The frontend must support:

- Add a Beneficial Owner manually.
- Add a Beneficial Owner using an existing MCA Registry Verified Director.
- Enter full legal name.
- Enter personal PAN.
- Enter ownership percentage.
- Select PEP status.
- Edit an existing Beneficial Owner.
- Delete a Beneficial Owner.
- Display total ownership percentage.
- Declare that no single individual holds the applicable ownership threshold, when appropriate.

**Important:** A manually entered Beneficial Owner must not be presented as an MCA-verified director. Only use the verified-director option when an actual director record is available from the backend.

---

# 2. API Configuration

Use the existing frontend API configuration and Axios instance.

### Environment variable

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1
```

Do not create a second Axios instance if the project already has a centralized API client.

### Required headers

All 12 APIs require authentication:

```http
Authorization: Bearer <accessToken>
Accept: application/json
```

For JSON requests:

```http
Content-Type: application/json
```

For multipart uploads, let Axios/browser generate the multipart Content-Type and boundary automatically.

### Dynamic URL variables

```ts
const onboardingReference = "...";
const documentId = "...";
const uboId = "...";
```

Use the actual onboarding reference and IDs returned by the backend. Never hardcode them.

---

# 3. Complete Backend API Reference

## A. KYB Document APIs

### API 1 – Upload a KYB document

**Method:** POST

**URL:**

```http
/api/v1/onboarding/{onboardingReference}/documents
```

**Request type:** `multipart/form-data`

**Form-data fields:**

| Key | Type | Value |
|---|---|---|
| documentType | Text | COMPANY_CERTIFICATE_OF_INCORPORATION |
| file | File | Selected document |

**Supported document types:**

| Frontend document | Backend documentType |
|---|---|
| Certificate of Incorporation | COMPANY_CERTIFICATE_OF_INCORPORATION |
| MOA/AOA | COMPANY_MOA_AOA |
| Board Resolution | BOARD_RESOLUTION_AUTHORIZED_SIGNATORY |
| Company PAN | COMPANY_PAN |
| GST Registration Certificate | COMPANY_GST_REGISTRATION |

**Example Axios request:**

```ts
const formData = new FormData();

formData.append("documentType", documentType);
formData.append("file", file);

const response = await api.post(
  `/onboarding/${onboardingReference}/documents`,
  formData
);
```

Use this same API for uploading and replacing a document. The backend audit reports that the existing document is replaced for the same onboarding and document type.

### API 2 – List uploaded documents

**Method:** GET

```http
/api/v1/onboarding/{onboardingReference}/documents
```

**Request body:** None.

Use this API when the Step 6 page loads.

Frontend responsibilities:

- Fetch all uploaded documents.
- Match returned document types to the five document slots.
- Show uploaded/pending status.
- Display document metadata returned by the backend.
- Provide replace and delete actions where applicable.

### API 3 – Get individual document metadata

**Method:** GET

```http
/api/v1/onboarding/{onboardingReference}/documents/{documentId}
```

**Request body:** None.

Use this when the frontend needs to retrieve the metadata of a particular document.

### API 4 – Download document content

**Method:** GET

```http
/api/v1/onboarding/{onboardingReference}/documents/{documentId}/content
```

**Request body:** None.

**Response:** Binary file content.

Example:

```ts
const response = await api.get(
  `/onboarding/${onboardingReference}/documents/${documentId}/content`,
  {
    responseType: "blob",
  }
);

const blobUrl = URL.createObjectURL(response.data);

const link = document.createElement("a");
link.href = blobUrl;
link.download = "document";
link.click();

URL.revokeObjectURL(blobUrl);
```

Use the filename and MIME type from the actual backend response when available.

### API 5 – Delete a document

**Method:** DELETE

```http
/api/v1/onboarding/{onboardingReference}/documents/{documentId}
```

**Request body:** None.

Frontend responsibilities:

1. Show a confirmation dialog.
2. Call the DELETE API.
3. Refresh the document list after successful deletion.
4. Update the document slot to pending.

---

## B. Beneficial Ownership / UBO APIs

### API 6 – Create a Beneficial Owner

**Method:** POST

```http
/api/v1/onboarding/{onboardingReference}/kyb/ubos
```

**Request body:**

```json
{
  "directorId": null,
  "fullName": "Example Beneficial Owner",
  "personalPan": "ABCDE1234F",
  "ownershipPercentage": 25.5,
  "pep": false
}
```

Field descriptions:

| Field | Type | Description |
|---|---|---|
| directorId | String or null | Existing director ID, or null for manual entry |
| fullName | String | Full legal name |
| personalPan | String | Individual's PAN |
| ownershipPercentage | Number | Ownership percentage |
| pep | Boolean | Whether the person is a Politically Exposed Person |

For a manually added UBO, use `directorId: null`.

For an existing director, pass the actual director ID belonging to the same onboarding.

### API 7 – List Beneficial Owners

**Method:** GET

```http
/api/v1/onboarding/{onboardingReference}/kyb/ubos
```

**Request body:** None.

Use this API to populate the Beneficial Owners list.

### API 8 – Get one Beneficial Owner

**Method:** GET

```http
/api/v1/onboarding/{onboardingReference}/kyb/ubos/{uboId}
```

**Request body:** None.

Use this when opening an individual Beneficial Owner's details or edit form.

### API 9 – Update a Beneficial Owner

**Method:** PUT

```http
/api/v1/onboarding/{onboardingReference}/kyb/ubos/{uboId}
```

**Request body:**

```json
{
  "directorId": null,
  "fullName": "Example Beneficial Owner Updated",
  "personalPan": "ABCDE1234F",
  "ownershipPercentage": 30,
  "pep": true
}
```

Use the same request fields as the create API, populated with the updated form values.

### API 10 – Delete a Beneficial Owner

**Method:** DELETE

```http
/api/v1/onboarding/{onboardingReference}/kyb/ubos/{uboId}
```

**Request body:** None.

After successful deletion, refresh the UBO list and total ownership.

### API 11 – Calculate total ownership

**Method:** GET

```http
/api/v1/onboarding/{onboardingReference}/kyb/total-holding
```

**Request body:** None.

Use this API to display the backend-calculated total ownership.

Do not rely only on a frontend calculation for final validation.

### API 12 – No Single Individual Holds the Applicable Threshold

**Method:** PUT

```http
/api/v1/onboarding/{onboardingReference}/kyb/no-single-individual?value=true
```

**Request body:** None.

The Boolean is supplied as a query parameter.

To set the declaration to false:

```http
/api/v1/onboarding/{onboardingReference}/kyb/no-single-individual?value=false
```

Frontend must not automatically set this declaration to true.

Only allow the merchant to make this declaration when it is factually correct.

---

# 4. Suggested Frontend API Service Structure

Keep Step 6 API calls separate from UI components.

Suggested structure:

```text
src/
└── modules/
    └── onboarding/
        └── step-6/
            ├── api/
            │   ├── kybDocumentApi.ts
            │   └── uboApi.ts
            ├── components/
            │   ├── KybDocumentSection.tsx
            │   ├── DocumentUploadCard.tsx
            │   ├── BeneficialOwnerSection.tsx
            │   ├── BeneficialOwnerForm.tsx
            │   ├── BeneficialOwnerList.tsx
            │   └── OwnershipSummary.tsx
            ├── hooks/
            │   ├── useKybDocuments.ts
            │   └── useUbos.ts
            ├── types/
            │   └── step6.types.ts
            └── page.tsx
```

Adapt this structure to the existing frontend architecture. Do not restructure unrelated modules.

---

# 5. Suggested API Service Methods

### kybDocumentApi.ts

```ts
export const kybDocumentApi = {
  upload: (reference: string, documentType: string, file: File) => {
    const formData = new FormData();

    formData.append("documentType", documentType);
    formData.append("file", file);

    return api.post(
      `/onboarding/${reference}/documents`,
      formData
    );
  },

  list: (reference: string) =>
    api.get(`/onboarding/${reference}/documents`),

  getMetadata: (reference: string, documentId: string) =>
    api.get(
      `/onboarding/${reference}/documents/${documentId}`
    ),

  download: (reference: string, documentId: string) =>
    api.get(
      `/onboarding/${reference}/documents/${documentId}/content`,
      { responseType: "blob" }
    ),

  delete: (reference: string, documentId: string) =>
    api.delete(
      `/onboarding/${reference}/documents/${documentId}`
    ),
};
```

### uboApi.ts

```ts
export interface UboRequest {
  directorId: string | null;
  fullName: string;
  personalPan: string;
  ownershipPercentage: number;
  pep: boolean;
}

export const uboApi = {
  create: (reference: string, payload: UboRequest) =>
    api.post(
      `/onboarding/${reference}/kyb/ubos`,
      payload
    ),

  list: (reference: string) =>
    api.get(`/onboarding/${reference}/kyb/ubos`),

  get: (reference: string, uboId: string) =>
    api.get(
      `/onboarding/${reference}/kyb/ubos/${uboId}`
    ),

  update: (
    reference: string,
    uboId: string,
    payload: UboRequest
  ) =>
    api.put(
      `/onboarding/${reference}/kyb/ubos/${uboId}`,
      payload
    ),

  delete: (reference: string, uboId: string) =>
    api.delete(
      `/onboarding/${reference}/kyb/ubos/${uboId}`
    ),

  totalHolding: (reference: string) =>
    api.get(
      `/onboarding/${reference}/kyb/total-holding`
    ),

  updateNoSingleIndividual: (
    reference: string,
    value: boolean
  ) =>
    api.put(
      `/onboarding/${reference}/kyb/no-single-individual`,
      null,
      { params: { value } }
    ),
};
```

`api` above represents your existing centralized Axios instance. Adjust imports and response typing to match the existing project.

---

# 6. Frontend UI Behaviour

## A. KYB Documents Section

Display five document cards.

Each card should contain:

- Document name.
- Required/conditional label.
- Upload button.
- Selected filename.
- File size.
- Upload progress.
- Upload success or error status.
- Replace button.
- Delete button.
- Download/view action.

### File validation

Backend audit reports these restrictions:

| Validation | Expected behavior |
|---|---|
| PDF | Accept |
| PNG | Accept |
| JPG/JPEG | Accept |
| WebP | Accept |
| File larger than 5 MiB | Reject |
| Empty file | Reject |
| Unsupported extension | Reject |
| Incorrect file signature | Reject |

Maximum file size: 5 MiB.

Frontend validation improves user experience, but backend validation remains authoritative.

### Conditional GST certificate

Show the GST Registration Certificate upload slot only when the onboarding's Step 3 data contains a GSTIN.

Do not make the GST certificate mandatory when GSTIN is not registered, according to the backend audit.

## B. Beneficial Ownership Section

Display:

- Add Beneficial Owner button.
- Add from MCA Verified Directors option, when director records are available.
- Beneficial Owner list.
- Full legal name.
- PAN.
- Ownership percentage.
- PEP status.
- Edit and Delete actions.

### Add Beneficial Owner form

Fields:

1. Full Legal Name
2. Personal PAN
3. Ownership Percentage
4. PEP status

Director selection:

- Manual entry: send `directorId: null`.
- Existing verified director: send the actual director ID.

Example:

```json
{
  "directorId": null,
  "fullName": "Example Beneficial Owner",
  "personalPan": "ABCDE1234F",
  "ownershipPercentage": 25.5,
  "pep": false
}
```

### Ownership summary

Display:

- Total ownership percentage.
- Individual ownership percentages.
- Applicable threshold.
- No Single Individual Holds Threshold declaration.

The backend audit reports these thresholds:

| Entity type | Threshold |
|---|---:|
| Private/Public Limited | 10% |
| LLP/Partnership | 15% |
| Trust/NGO | 10% |

Use the backend's applicable threshold and validation as the final authority.

---

# 7. React Query Integration

Suggested query keys:

```ts
export const step6Keys = {
  documents: (reference: string) =>
    ["onboarding", reference, "documents"],

  ubos: (reference: string) =>
    ["onboarding", reference, "ubos"],

  ubo: (reference: string, uboId: string) =>
    ["onboarding", reference, "ubos", uboId],

  totalHolding: (reference: string) =>
    ["onboarding", reference, "total-holding"],
};
```

After a successful document mutation:

- Invalidate the documents query.

After a successful UBO create/update/delete:

- Invalidate the UBO list query.
- Invalidate the total holding query.

After changing the no-single-individual declaration:

- Refresh the relevant UBO/declaration state.

Use the existing React Query conventions in the project.

---

# 8. Error Handling

Handle these cases clearly:

| Situation | Frontend behavior |
|---|---|
| 400 Bad Request | Display backend validation message |
| 401 Unauthorized | Use existing refresh/session handling |
| 403 Forbidden | Display access or onboarding restriction |
| 404 Not Found | Refresh or display missing resource message |
| 409 Conflict | Display duplicate/conflict message |
| 413 Payload Too Large | Display file-size message |
| 415 Unsupported Media Type | Display unsupported file message |
| 500 Server Error | Display a generic retry message |

Do not create a separate authentication or token-refresh system for Step 6.

Use the existing Axios interceptors and onboarding session restoration logic.

Never expose PAN values, tokens, or sensitive backend error details in logs or toast messages.

---

# 9. Recommended Frontend Integration Sequence

Implement in this order:

1. Create the Step 6 API service files.
2. Connect the document list API.
3. Connect COI upload.
4. Connect MOA/AOA upload.
5. Connect Board Resolution upload.
6. Connect Company PAN upload.
7. Connect conditional GST certificate upload.
8. Connect document replacement.
9. Connect document download.
10. Connect document deletion.
11. Connect UBO list API.
12. Connect manual UBO creation.
13. Connect verified-director association, using actual director records.
14. Connect UBO update.
15. Connect UBO deletion.
16. Connect total holding API.
17. Connect no-single-individual declaration.
18. Test page reload and data persistence.
19. Test navigation between Step 6 and other onboarding steps.

---

# 10. Important Integration Rules

1. Always use the actual `onboardingReference` from the existing onboarding session.
2. Never hardcode onboarding references or document IDs.
3. Never store personal PAN in localStorage or sessionStorage.
4. Do not treat an uploaded document as verified.
5. The backend audit reports document verification status as `UNAVAILABLE`; uploading a document does not establish its authenticity.
6. Do not fabricate MCA director records.
7. Do not automatically declare that no individual meets the ownership threshold.
8. Do not calculate final ownership validity exclusively on the frontend.
9. Do not change existing Step 1–5 APIs or business logic.
10. Do not create a new authentication flow.
11. Keep the existing UI design and component conventions.
12. Preserve existing onboarding progress and navigation behavior.
13. Refresh the relevant queries after every successful mutation.
14. Do not expose sensitive PAN data in console logs or error messages.

---

# 11. Backend Contract Verification Still Required

The following must be confirmed using actual backend responses before finalizing TypeScript response interfaces:

- Document upload response structure.
- Document list response structure.
- Document metadata field names.
- UBO create/list/update response structures.
- Total holding response structure.
- No-single-individual declaration response structure.
- Actual completion/progression response for Step 6.

Do not assume response property names based on the request payload.

The routes and request payloads in this document are based on the supplied Codex source-code audit. They have not all been independently verified against a running backend.

---

# 12. Final Acceptance Checklist

### Documents

- [ ] All five document slots display correctly.
- [ ] GST slot appears conditionally.
- [ ] Upload works for supported formats.
- [ ] File size validation works.
- [ ] Existing documents appear after page reload.
- [ ] Replacement works.
- [ ] Download works.
- [ ] Delete works.
- [ ] Upload does not incorrectly show a document as verified.

### Beneficial Ownership

- [ ] Manual UBO creation works.
- [ ] Existing director association works when actual director data exists.
- [ ] UBO list loads.
- [ ] UBO details load.
- [ ] UBO update works.
- [ ] UBO deletion works.
- [ ] Total ownership loads.
- [ ] Ownership updates refresh the total.
- [ ] PEP status is displayed correctly.
- [ ] No-single-individual declaration works.
- [ ] Invalid and duplicate PAN cases display backend validation messages.

### Onboarding

- [ ] Existing authentication is reused.
- [ ] Onboarding reference survives supported session restoration.
- [ ] Data persists after reload.
- [ ] Step navigation works.
- [ ] Step 6 progress is displayed from actual backend state.
- [ ] No unrelated onboarding steps are modified.

**Implementation scope:** Step 6 frontend integration only. Do not restructure the backend or change existing onboarding business logic as part of this task.