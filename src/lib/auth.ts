/**
 * Klien API autentikasi (capstone-backend: /api/auth/*) dan penyimpanan sesi di browser.
 * Token JWT dikirim lewat header Authorization: Bearer.
 */

export type Role = "school" | "superadmin";

export interface AuthUser {
  id: number;
  nama: string;
  email: string;
  /** Alamat sekolah (akun sekolah saja), untuk keterangan lokasi di sidebar. */
  alamat?: string;
  /** NPSN sekolah (akun sekolah saja). */
  npsn?: string;
}

export interface Session {
  token: string;
  role: Role;
  user: AuthUser;
}

type FetchFn = typeof fetch;

export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:5000/api").replace(/\/+$/, "");

const SESSION_KEY = "skrining-abk:session";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Role dari backend ("SUPER_ADMIN" / "SEKOLAH") ke role aplikasi. */
export function toRole(role: unknown): Role | null {
  if (role === "SUPER_ADMIN") return "superadmin";
  if (role === "SEKOLAH") return "school";
  return null;
}

interface ApiBody {
  success?: boolean;
  message?: string;
  data?: {
    token?: string;
    role?: string;
    user?: { id?: number; nama?: string; email?: string; alamat?: string | null; npsn?: string | null };
  };
}

async function request(fetchFn: FetchFn, path: string, init: RequestInit): Promise<ApiBody> {
  let res: Response;
  try {
    res = await fetchFn(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init.headers },
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server. Pastikan backend sudah berjalan.", 0);
  }

  let body: ApiBody = {};
  try {
    body = (await res.json()) as ApiBody;
  } catch {
    // Respons bukan JSON; pesan default dipakai di bawah.
  }

  if (!res.ok || body.success === false) {
    const message =
      res.status === 401 && path === "/auth/login"
        ? "Email/username atau password salah."
        : (body.message ?? `Permintaan gagal (HTTP ${res.status}).`);
    throw new ApiError(message, res.status);
  }
  return body;
}

function readUserAndRole(body: ApiBody): { role: Role; user: AuthUser } {
  const role = toRole(body.data?.role);
  const u = body.data?.user;
  if (!role || !u || typeof u.id !== "number") {
    throw new ApiError("Respons server tidak dikenali.", 500);
  }
  return { role, user: { id: u.id, nama: u.nama ?? "", email: u.email ?? "", ...(u.alamat ? { alamat: u.alamat } : {}), ...(u.npsn ? { npsn: u.npsn } : {}) } };
}

/** POST /auth/login dengan email atau username. */
export async function login(identifier: string, password: string, fetchFn: FetchFn = fetch): Promise<Session> {
  const body = await request(fetchFn, "/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier, password }),
  });
  const token = body.data?.token;
  if (!token) throw new ApiError("Respons server tidak berisi token.", 500);
  return { token, ...readUserAndRole(body) };
}

/** GET /auth/me: memastikan token masih berlaku dan akun masih aktif. */
export async function fetchMe(token: string, fetchFn: FetchFn = fetch): Promise<Session> {
  const body = await request(fetchFn, "/auth/me", {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  return { token, ...readUserAndRole(body) };
}

/** POST /auth/logout. Kegagalan jaringan diabaikan karena sesi lokal tetap dihapus. */
export async function logout(token: string, fetchFn: FetchFn = fetch): Promise<void> {
  try {
    await request(fetchFn, "/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Abaikan.
  }
}

export function saveSession(session: Session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Penyimpanan browser tidak tersedia; sesi hanya bertahan sampai halaman ditutup.
  }
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<Session>;
    return typeof s.token === "string" && (s.role === "school" || s.role === "superadmin") && s.user
      ? (s as Session)
      : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Abaikan.
  }
}
