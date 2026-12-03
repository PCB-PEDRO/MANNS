import type { ApiErrorResponse } from "@/types/api";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export const TOKEN_STORAGE_KEY = "manns-auth-token";
export const UNAUTHORIZED_EVENT = "manns:unauthorized";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch (err) {
    console.error("Não foi possível salvar o token:", err);
  }
}

export function clearStoredToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch (err) {
    console.error("Não foi possível remover o token:", err);
  }
}

export class ApiError extends Error {
  status: number;
  error: string;
  fieldErrors: Record<string, string>;
  timestamp?: string;

  constructor(
    status: number,
    error: string,
    message: string,
    fieldErrors: Record<string, string> = {},
    timestamp?: string
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.error = error;
    this.fieldErrors = fieldErrors;
    this.timestamp = timestamp;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuthRedirect?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, headers: customHeaders, skipAuthRedirect, ...rest } = options;
  const token = getStoredToken();

  const headers = new Headers(customHeaders);
  headers.set("Accept", "application/json");
  if (body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      "Network Error",
      "Não foi possível conectar ao servidor da API MANNS. Verifique se o back-end está ativo."
    );
  }

  if (!response.ok) {
    let parsedError: Partial<ApiErrorResponse> | null = null;
    try {
      const text = await response.text();
      if (text) {
        parsedError = JSON.parse(text) as Partial<ApiErrorResponse>;
      }
    } catch {
      parsedError = null;
    }

    const message =
      parsedError?.message ||
      (response.status === 401
        ? "Sua sessão expirou ou as credenciais são inválidas."
        : "Erro ao processar a requisição.");

    const isLoginEndpoint = path.startsWith("/api/auth/login");
    if (response.status === 401 && !isLoginEndpoint && !skipAuthRedirect) {
      clearStoredToken();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
        if (window.location.pathname !== "/login") {
          window.location.replace("/login");
        }
      }
    }

    throw new ApiError(
      parsedError?.status ?? response.status,
      parsedError?.error ?? response.statusText,
      message,
      parsedError?.fieldErrors ?? {},
      parsedError?.timestamp
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return (await response.json()) as T;
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T = void>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};
