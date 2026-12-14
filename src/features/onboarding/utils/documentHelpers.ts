import { UploadedDocument } from "../types";

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export interface FileValidationResult {
  isValid: boolean;
  error?: string;
}

export function validateUploadedFile(file: File): FileValidationResult {
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    return {
      isValid: false,
      error: "Unsupported file type. Please upload a PDF, PNG, JPG, or WEBP file.",
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      isValid: false,
      error: "File size exceeds 5MB limit. Please compress or select a smaller file.",
    };
  }

  return { isValid: true };
}

export function validateKybFile(file: File): FileValidationResult {
  if (file.size === 0) {
    return { isValid: false, error: "This file is empty. Choose a document with content." };
  }

  const allowedExtensions = [".pdf", ".png", ".jpg", ".jpeg", ".webp"];
  const extension = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
  if (!allowedExtensions.includes(extension) || !ALLOWED_FILE_TYPES.includes(file.type)) {
    return {
      isValid: false,
      error: "Unsupported file type. Please upload a PDF, PNG, JPG, or WEBP file.",
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      isValid: false,
      error: "File size exceeds 5MB limit. Please compress or select a smaller file.",
    };
  }

  return { isValid: true };
}

export async function validateFileSignature(file: File): Promise<FileValidationResult> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const startsWith = (...signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  const isPdf = startsWith(0x25, 0x50, 0x44, 0x46);
  const isPng = startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  const isJpeg = startsWith(0xff, 0xd8, 0xff);
  const isWebp = startsWith(0x52, 0x49, 0x46, 0x46) &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  const matchesType =
    (file.type === "application/pdf" && isPdf) ||
    (file.type === "image/png" && isPng) ||
    (file.type === "image/jpeg" && isJpeg) ||
    (file.type === "image/webp" && isWebp);
  return matchesType
    ? { isValid: true }
    : { isValid: false, error: "The file contents do not match the selected document format." };
}

export function createMockUploadedDoc(
  file: File,
  documentType: string
): UploadedDocument {
  return {
    id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    name: file.name,
    size: file.size,
    type: file.type,
    uploadedAt: new Date().toISOString(),
    status: "PENDING",
    documentType,
    fileUrl: URL.createObjectURL(file),
  };
}

/**
 * Revokes a temporary DOM object URL to prevent memory leaks in the browser session.
 */
export function revokeDocumentBlobUrl(fileUrl?: string): void {
  if (
    typeof URL !== "undefined" &&
    typeof URL.revokeObjectURL === "function" &&
    fileUrl &&
    fileUrl.startsWith("blob:")
  ) {
    try {
      URL.revokeObjectURL(fileUrl);
    } catch {
      // Safe fallback if already revoked or invalid
    }
  }
}

/**
 * Sanitizes an uploaded document for persistent browser storage (e.g. localStorage).
 * Strips temporary in-memory blob URLs that become invalid once the session expires.
 */
export function sanitizeDocumentForStorage(
  doc?: UploadedDocument
): UploadedDocument | undefined {
  if (!doc) return undefined;
  const { fileUrl, ...rest } = doc;
  return {
    ...rest,
    fileUrl: fileUrl && !fileUrl.startsWith("blob:") ? fileUrl : undefined,
  };
}

