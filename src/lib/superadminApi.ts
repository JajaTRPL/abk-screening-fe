/** Pemanggil endpoint Super Admin: dashboard dan kelola sekolah. Base: /super-admin/*. */
import { api, type Pagination } from "./api";
import type { SchoolAccount } from "./superadmin";

// ---------------------------------------------------------------- Dashboard

export type BadgeColor = "green" | "red" | "blue" | "orange";

export interface DashboardKpi {
  id: string;
  judul: string;
  nilai: number;
  deskripsi: string;
}

export interface DashboardActivity {
  id: string;
  aktivitas: string;
  detail: string;
  tanggal: string;
  tanggal_format: string;
  badge: string;
  badge_color: BadgeColor;
}

export interface DashboardData {
  kpi_cards: DashboardKpi[];
  aktivitas_terbaru: DashboardActivity[];
  pagination: { page: number; limit: number; total_items: number; total_pages: number };
}

export async function fetchDashboard(token: string, page: number, limit = 5, signal?: AbortSignal) {
  const { data } = await api<DashboardData>(token, "/super-admin/dashboard", { query: { page, limit }, signal });
  return data;
}

// ---------------------------------------------------------------- Sekolah

interface SekolahDto {
  id: number;
  npsn: string | null;
  nama: string;
  email: string;
  username: string | null;
  aktif: boolean;
  total_sesi: number;
  created_at: string;
}

function toSchool(s: SekolahDto): SchoolAccount {
  return {
    id: s.id,
    nama: s.nama,
    email: s.email,
    aktif: s.aktif,
    totalSesi: s.total_sesi,
    ditambahkan: new Date(s.created_at),
  };
}

export interface SchoolQuery {
  page: number;
  limit: number;
  search?: string;
  status?: "aktif" | "nonaktif" | "";
  sortBy: "nama" | "created_at";
  sortOrder: "asc" | "desc";
}

export async function fetchSchools(token: string, q: SchoolQuery, signal?: AbortSignal) {
  const { data, pagination } = await api<SekolahDto[]>(token, "/super-admin/sekolah", { query: { ...q }, signal });
  return { items: data.map(toSchool), pagination: pagination as Pagination };
}

export interface SchoolInput {
  nama: string;
  email: string;
  /** Wajib saat tambah; saat edit kosong = password lama dipertahankan. */
  password?: string;
  aktif: boolean;
}

export async function createSchool(token: string, input: SchoolInput) {
  const { data } = await api<SekolahDto>(token, "/super-admin/sekolah", { method: "POST", body: input });
  return toSchool(data);
}

export async function updateSchool(token: string, id: number, input: SchoolInput) {
  const body = { ...input, password: input.password || undefined };
  const { data } = await api<SekolahDto>(token, `/super-admin/sekolah/${id}`, { method: "PUT", body });
  return toSchool(data);
}
