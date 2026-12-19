import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";

import { tokenStore } from "./tokens";

const baseURL = import.meta.env.VITE_API_BASE_URL
  ? `${import.meta.env.VITE_API_BASE_URL}/api`
  : "/api";

export const api = axios.create({ baseURL, headers: { "Content-Type": "application/json" } });

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.access;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

type RetriableConfig = AxiosRequestConfig & { _retried?: boolean };

let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refresh = tokenStore.refresh;
  if (!refresh) return null;
  try {
    const { data } = await axios.post<{ access: string; refresh?: string }>(
      `${baseURL}/auth/refresh/`,
      { refresh },
      { headers: { "Content-Type": "application/json" } },
    );
    tokenStore.set(data.access, data.refresh);
    return data.access;
  } catch {
    tokenStore.clear();
    return null;
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const isAuthEndpoint =
      typeof original?.url === "string" && original.url.includes("/auth/");

    if (error.response?.status === 401 && original && !original._retried && !isAuthEndpoint) {
      original._retried = true;
      refreshing ??= refreshAccessToken().finally(() => {
        refreshing = null;
      });
      const token = await refreshing;
      if (token) {
        original.headers = { ...original.headers, Authorization: `Bearer ${token}` };
        return api.request(original);
      }
      window.dispatchEvent(new CustomEvent("ora:session-expired"));
    }
    return Promise.reject(error);
  },
);

/** Turn a DRF error payload into a single readable sentence. */
export function errorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (!axios.isAxiosError(error)) return fallback;
  const data = error.response?.data as unknown;
  if (typeof data === "string") return data;
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === "string") return record.detail;
    const first = Object.entries(record)[0];
    if (first) {
      const [field, value] = first;
      const text = Array.isArray(value) ? String(value[0]) : String(value);
      return field === "non_field_errors" ? text : `${field.replace(/_/g, " ")}: ${text}`;
    }
  }
  if (error.code === "ERR_NETWORK") return "Cannot reach the ORA server. Is the backend running?";
  return fallback;
}

/**
 * Split a DRF 400 into per-field messages plus a form-level message.
 *
 * Admin forms show each problem next to the field that caused it; anything
 * DRF reports without a field (`detail`, `non_field_errors`) has nowhere to
 * go but the top of the form.
 */
export function fieldErrors(error: unknown): {
  fields: Record<string, string>;
  formError: string | null;
} {
  const fields: Record<string, string> = {};
  if (!axios.isAxiosError(error)) {
    return { fields, formError: errorMessage(error) };
  }

  const data = error.response?.data as unknown;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { fields, formError: errorMessage(error) };
  }

  let formError: string | null = null;
  const flatten = (value: unknown): string => {
    if (Array.isArray(value)) return value.map(flatten).filter(Boolean).join(" ");
    if (value && typeof value === "object") {
      return Object.values(value as Record<string, unknown>).map(flatten).join(" ");
    }
    return value == null ? "" : String(value);
  };

  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    const text = flatten(value);
    if (!text) continue;
    if (key === "detail" || key === "non_field_errors") formError = text;
    else fields[key] = text;
  }

  if (!formError && Object.keys(fields).length === 0) formError = errorMessage(error);
  return { fields, formError };
}

/** Pack a payload for multipart upload; File values go through untouched. */
export function toFormData(payload: Record<string, unknown>): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined || value === null) continue;
    if (value instanceof File) form.append(key, value);
    else if (typeof value === "boolean") form.append(key, value ? "true" : "false");
    else if (Array.isArray(value) || typeof value === "object") {
      form.append(key, JSON.stringify(value));
    } else form.append(key, String(value));
  }
  return form;
}
