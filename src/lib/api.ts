/**
 * Klien HTTP terotentikasi untuk capstone-backend. Semua respons backend berbentuk
 * `{ success, message, data?, pagination? }`; kegagalan dilempar sebagai ApiError.
 */
import { API_URL, ApiError } from "./auth";

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResult<T> {
  data: T;
  message: string;
  pagination?: Pagination;
  /** Seluruh isi respons, untuk field tambahan di luar `data` (mis. `statistik`). */
  raw: Record<string, unknown>;
}

type Query = Record<string, string | number | boolean | undefined | null>;

export interface ApiOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Query;
  body?: unknown;
  signal?: AbortSignal;
}

/** Dipanggil saat backend menjawab 401 (token kedaluwarsa); diatur oleh App untuk logout otomatis. */
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

function buildUrl(path: string, query?: Query) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  }
  const s = qs.toString();
  return `${API_URL}${path}${s ? `?${s}` : ""}`;
}

/** `token` null untuk endpoint publik (alur orang tua/wali). */
export async function api<T = unknown>(
  token: string | null,
  path: string,
  { method = "GET", query, body, signal }: ApiOptions = {},
): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      signal,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError("Tidak dapat terhubung ke server. Pastikan backend sudah berjalan.", 0);
  }

  let json: { success?: boolean; message?: string; data?: T; pagination?: Pagination; details?: unknown } = {};
  try {
    json = await res.json();
  } catch {
    // Bukan JSON; pesan default dipakai di bawah.
  }

  if (res.status === 401 && token) onUnauthorized?.();
  if (!res.ok || json.success === false) {
    throw new ApiError(json.message ?? `Permintaan gagal (HTTP ${res.status}).`, res.status);
  }
  return { data: json.data as T, message: json.message ?? "", pagination: json.pagination, raw: json as Record<string, unknown> };
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : "Terjadi kesalahan tak terduga.";
}
