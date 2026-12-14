import assert from "node:assert/strict";
import type { AxiosResponse, InternalAxiosRequestConfig } from "axios";
import {
  axiosInstance,
  configureAuthHandlers,
  resetAuthSessionStateForTests,
  setApiAccessToken,
} from "../../../api/axiosInstance";
import { API_ENDPOINTS } from "../../../api/endpoints";
import { kybService, isStep6Completed, filenameFromContentDisposition, toStep6BeneficialOwner, toStep6UploadedDocument } from "../kyb/services/kybService";
import type { DocumentResponse } from "../kyb/services/kybService";
import type { OnboardingTokenResponse } from "../account-verification/types";

async function main() {
  const originalAdapter = axiosInstance.defaults.adapter;
  const calls: InternalAxiosRequestConfig[] = [];
  const session: OnboardingTokenResponse = {
    merchantId: 10,
    accessToken: "test-access-token",
    tokenType: "Bearer",
    expiresAt: "2026-12-14T12:00:00Z",
    expiresInSeconds: 900,
    authority: "ONBOARDING",
  };
  const documentDto: DocumentResponse = {
    id: 71,
    onboardingId: 12,
    signatoryId: null,
    documentType: "COMPANY_CERTIFICATE_OF_INCORPORATION",
    documentCategory: "KYB",
    originalFilename: "incorporation.pdf",
    contentType: "application/pdf",
    fileSize: 123,
    uploadStatus: "UPLOADED",
    verificationStatus: "UNAVAILABLE",
    uploadedAt: "2026-12-14T10:00:00Z",
  };
  const uboDto = {
    id: 21,
    directorId: null,
    fullName: "A Beneficial Owner",
    panMasked: "XXXXXXXXX",
    ownershipPercentage: 25.5,
    pep: false,
  };

  configureAuthHandlers({
    onTokenRefreshed: () => undefined,
    onRefreshFailed: () => undefined,
    onSessionRestored: () => undefined,
  });
  setApiAccessToken(null);
  axiosInstance.defaults.adapter = async (config): Promise<AxiosResponse> => {
    calls.push(config);
    const url = config.url || "";
    let responseData: unknown;
    let headers: Record<string, string> = { "content-type": "application/json" };
    if (url.includes(API_ENDPOINTS.onboardingRefresh)) {
      responseData = { success: true, data: session };
    } else if (url.endsWith("/content")) {
      responseData = new Blob(["pdf bytes"], { type: "application/octet-stream" });
      headers = { "content-type": "application/octet-stream", "content-disposition": 'inline; filename="incorporation.pdf"' };
    } else if (url.endsWith("/documents") && config.method?.toLowerCase() === "get") {
      responseData = { success: true, data: [documentDto] };
    } else if (url.endsWith("/kyb/ubos") && config.method?.toLowerCase() === "get") {
      responseData = { success: true, data: [uboDto] };
    } else if (url.endsWith("/kyb/total-holding")) {
      responseData = { success: true, data: 25.5 };
    } else if (url.endsWith("/review")) {
      responseData = { success: true, data: { onboardingReference: "RTTMT-TEST", stepProgress: [{ stepNumber: 6, stepStatus: "COMPLETED" }], sections: { kybDocuments: {} } } };
    } else {
      responseData = { success: true, data: documentDto };
    }
    return { data: responseData, status: 200, statusText: "OK", headers, config };
  };

  try {
    const reference = "RTTMT-ONB-TEST";
    const file = new File(["pdf bytes"], "incorporation.pdf", { type: "application/pdf" });
    await kybService.uploadDocument(reference, "COMPANY_CERTIFICATE_OF_INCORPORATION", file);
    await kybService.uploadDocument(reference, "COMPANY_CERTIFICATE_OF_INCORPORATION", file); // replacement uses the same POST route
    const listedDocuments = await kybService.listDocuments(reference);
    await kybService.getDocument(reference, 71);
    const binary = await kybService.downloadDocument(reference, 71);
    await kybService.deleteDocument(reference, 71);
    await kybService.createUbo(reference, { directorId: null, fullName: "A Beneficial Owner", personalPan: "ABCDE1234F", ownershipPercentage: 25.5, pep: false });
    const listedUbos = await kybService.listUbos(reference);
    await kybService.getUbo(reference, 21);
    await kybService.updateUbo(reference, 21, { directorId: null, fullName: "A Beneficial Owner", personalPan: "ABCDE1234F", ownershipPercentage: 25.5, pep: false });
    await kybService.deleteUbo(reference, 21);
    const total = await kybService.totalHolding(reference);
    await kybService.updateNoSingleIndividual(reference, true);
    const review = await kybService.review(reference);

    assert.equal(listedDocuments[0].id, 71, "Saved documents are returned with numeric backend IDs");
    assert.equal(listedUbos[0].id, 21, "Saved UBOs are returned with numeric backend IDs");
    assert.equal(total, 25.5, "BigDecimal total holding is read as a number");
    assert.ok(binary.data instanceof Blob, "Content endpoint returns binary data");
    assert.equal(isStep6Completed(review), true);
    assert.equal(isStep6Completed({ ...review, currentStep: 7, stepProgress: [{ stepNumber: 6, stepStatus: "IN_PROGRESS" }] }), false, "Progress is not inferred from currentStep");

    const form = calls.find((call) => call.method?.toLowerCase() === "post" && call.url?.endsWith("/documents"));
    assert.ok(form?.data instanceof FormData, "Upload sends multipart FormData");
    assert.equal((form?.data as FormData).get("documentType"), "COMPANY_CERTIFICATE_OF_INCORPORATION");
    assert.equal((form?.data as FormData).get("file") instanceof File, true);
    assert.equal(String(form?.headers.get("Content-Type") || "").toLowerCase().includes("multipart/form-data"), false, "The service does not manually set a multipart boundary");

    const declaration = calls.find((call) => call.url?.includes("/kyb/no-single-individual"));
    assert.equal(declaration?.params && (declaration.params as { value?: boolean }).value, true);
    const contentRequest = calls.find((call) => call.url?.endsWith("/content"));
    assert.equal(contentRequest?.responseType, "blob");

    const mappedDocument = toStep6UploadedDocument(documentDto);
    assert.equal(mappedDocument.id, "71");
    assert.equal(mappedDocument.name, "incorporation.pdf");
    assert.notEqual(mappedDocument.status, "VERIFIED", "Document upload is not verification");
    const mappedUbo = toStep6BeneficialOwner(uboDto);
    assert.equal(mappedUbo.id, 21);
    assert.equal(mappedUbo.pan, "", "PAN is never reconstructed from a masked response");
    assert.equal(mappedUbo.panMasked, "XXXXXXXXX");
    assert.equal(filenameFromContentDisposition('inline; filename="incorporation.pdf"'), "incorporation.pdf");

    const requestPaths = calls.map((call) => call.url);
    assert.ok(requestPaths.includes(API_ENDPOINTS.kybDocuments(reference)));
    assert.ok(requestPaths.includes(API_ENDPOINTS.kybDocument(reference, 71)));
    assert.ok(requestPaths.includes(API_ENDPOINTS.kybDocumentContent(reference, 71)));
    assert.ok(requestPaths.includes(API_ENDPOINTS.kybUbos(reference)));
    assert.ok(requestPaths.includes(API_ENDPOINTS.kybUbo(reference, 21)));
    assert.ok(requestPaths.includes(API_ENDPOINTS.kybTotalHolding(reference)));
    assert.ok(requestPaths.includes(`${API_ENDPOINTS.kybNoSingleIndividual(reference)}`));
    assert.ok(requestPaths.includes(API_ENDPOINTS.onboardingReview(reference)));
    const documentPosts = calls.filter((call) => call.url === API_ENDPOINTS.kybDocuments(reference) && call.method?.toLowerCase() === "post");
    assert.equal(documentPosts.length, 2, "Upload and replacement both POST to the same document-type route");
    const documentDelete = calls.find((call) => call.url === API_ENDPOINTS.kybDocument(reference, 71) && call.method?.toLowerCase() === "delete");
    assert.ok(documentDelete, "Document deletion uses the numeric document ID");
    const uboCreate = calls.find((call) => call.url === API_ENDPOINTS.kybUbos(reference) && call.method?.toLowerCase() === "post");
    const createBody = typeof uboCreate?.data === "string" ? JSON.parse(uboCreate.data) : uboCreate?.data;
    assert.deepEqual(createBody, { directorId: null, fullName: "A Beneficial Owner", personalPan: "ABCDE1234F", ownershipPercentage: 25.5, pep: false });
    assert.ok(calls.some((call) => call.url === API_ENDPOINTS.kybUbo(reference, 21) && call.method?.toLowerCase() === "put"), "UBO update uses the numeric UBO ID");
    assert.ok(calls.some((call) => call.url === API_ENDPOINTS.kybUbo(reference, 21) && call.method?.toLowerCase() === "delete"), "UBO deletion uses the numeric UBO ID");
  } finally {
    axiosInstance.defaults.adapter = originalAdapter;
    configureAuthHandlers(null);
    resetAuthSessionStateForTests();
    setApiAccessToken(null);
  }
}

main().then(() => console.log("Step 6 API contract tests passed.")).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
