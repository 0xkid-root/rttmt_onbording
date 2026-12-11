import axios, { AxiosError } from "axios";

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
  timestamp?: string;
  traceId?: string;
}

export interface ApiErrorBody {
  message?: string;
  error?: string;
  traceId?: string;
}

let accessToken: string | null = null;

export function setApiAccessToken(token: string | null) {
  accessToken = token;
}

export const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

axiosInstance.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

export function getApiErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as ApiErrorBody | undefined;
    return data?.message || data?.error || (error.code === "ECONNABORTED"
      ? "The request timed out. Please try again."
      : "Unable to contact RTTMT. Please check that the backend is running.");
  }
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

axiosInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => {
    // Surface nested backend error messages and codes
    if (error.response?.data) {
      const { message, error: errorCode } = error.response.data;
      error.message = message || error.message;
      error.code = errorCode || error.code;
    }
    return Promise.reject(error);
  }
);
