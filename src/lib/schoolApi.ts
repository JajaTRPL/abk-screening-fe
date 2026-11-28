/**
 * Endpoint akun Sekolah di capstone-backend (/api/sekolah/*).
 * Semua data milik sekolah pada token; id sekolah tidak pernah dikirim dari sini.
 */
import { api, type Pagination } from "./api";

// ---------------------------------------------------------------- Cakupan akses

/**
 * Akses baca data skrining: token akun sekolah (string → /sekolah/*), atau
 * cakupan Super Admin untuk satu sekolah (base /super-admin/sekolah/:id).
 */
export type SchoolAuth = string | { token: string; base: string };

function scope(auth: SchoolAuth) {
  return typeof auth === "string" ? { token: auth, base: "/sekolah" } : auth;
}

/** Cakupan baca-saja Super Admin untuk data skrining satu sekolah. */
export function superAdminScope(token: string, sekolahId: number): SchoolAuth {
  return { token, base: `/super-admin/sekolah/${sekolahId}` };
}

/** true bila aksesnya baca-saja (Super Admin), sehingga aksi ubah data disembunyikan. */
export function isReadOnly(auth: SchoolAuth) {
  return typeof auth !== "string";
}

// ---------------------------------------------------------------- Tipe data

/** Sesi langsung aktif saat dibuat; menjadi selesai saat diakhiri sekolah atau Super Admin. */
export type SessionStatus = "aktif" | "selesai";
export type JenisKelamin = "L" | "P";
export type TinjauanStatus = "belum_ditinjau" | "sudah_ditinjau" | "dirujuk";
export type Tahap = "level1" | "level2";

/** Hasil aksi ubah data: data dari backend beserta pesan suksesnya untuk ditampilkan apa adanya. */
export interface Mutasi<T = undefined> {
  data: T;
  message: string;
}

export interface Paged<T> {
  items: T[];
  pagination: Pagination;
}

export interface SesiDto {
  id: number;
  nama: string;
  kode: string;
  status: SessionStatus;
  /** YYYY-MM-DD, tanggal sesi dibuat (WIB). */
  tanggal_pelaksanaan: string;
  /** Tes Level 1 yang dipilih saat membuat sesi. */
  tes: { id: number; nama: string };
  created_at: string;
  updated_at: string;
  jumlah_peserta: number;
  jumlah_selesai: number;
}

export interface SesiDetail extends SesiDto {
  jumlah_belum_selesai: number;
}

/** Tes Level 1 aktif yang bisa dipilih saat membuat sesi. */
export interface TesPilihan {
  id: number;
  nama: string;
  jenjang: string | null;
  deskripsi: string | null;
}

export interface DashboardDto {
  total_sesi: number;
  sesi_aktif: number;
  total_siswa: number;
  siswa_diskrining: number;
  sesi_terbaru: SesiDto[];
}

export interface KelasDto {
  id: number;
  nama: string;
  tingkat: number;
  tahun_ajaran: string;
  jumlah_siswa: number;
}

export interface SiswaDto {
  id: number;
  nisn: string;
  nama: string;
  /** YYYY-MM-DD */
  tanggal_lahir: string;
  jenis_kelamin: JenisKelamin;
  kelas: { id: number; nama: string; tahun_ajaran: string };
}

export interface SiswaInput {
  nisn: string;
  nama: string;
  tanggal_lahir: string;
  jenis_kelamin: JenisKelamin;
  kelas_id: number;
}

export interface HasilRow {
  id: number;
  siswa: { id: number; nama: string; nisn: string; kelas: { id: number; nama: string } };
  nama_responden: string;
  hubungan_responden: string;
  status: "selesai" | "sedang_berjalan";
  selesai: boolean;
  level1_selesai: boolean;
  tahap: Tahap;
  waktu_mulai: string;
  waktu_selesai: string | null;
  jumlah_domain_terindikasi: number;
  domain_terindikasi: string[];
  tinjauan: TinjauanStatus;
}

export interface Tinjauan {
  status: TinjauanStatus;
  catatan: string | null;
  updated_at: string | null;
}

export interface JawabanButir {
  pertanyaan_id: number;
  kategori_asesmen_id: number;
  nomor_urut: number;
  pertanyaan: string;
  jawaban: string;
  skor: number;
}

export interface HasilDetail {
  id: number;
  siswa: { id: number; nama: string; nisn: string; jenis_kelamin: JenisKelamin; kelas: { id: number; nama: string } };
  sesi: { id: number; kode: string; nama: string; status: SessionStatus; tanggal_pelaksanaan: string };
  responden: { nama: string; nomor_hp: string; hubungan: string };
  waktu_mulai: string;
  waktu_selesai: string | null;
  selesai: boolean;
  tahap: Tahap;
  kesimpulan: string | null;
  hasil_kategori: {
    kategori_asesmen_id: number;
    nama: string;
    urutan: number;
    skor_tertinggi: number;
    ambang_batas: number;
    terindikasi: boolean;
    deskripsi: string | null;
    rekomendasi: string | null;
  }[];
  hasil_tes: {
    tes_skrining_id: number;
    nama: string;
    level: number;
    total_skor: number | null;
    skor_maksimal: number;
    kategori_hasil: string | null;
    deskripsi_hasil: string | null;
    rekomendasi_hasil: string | null;
    selesai: boolean;
    /** Jawaban per butir, urut nomor butir. Kosong bila backend versi lama. */
    jawaban?: JawabanButir[];
  }[];
  tinjauan: Tinjauan;
}

// ---------------------------------------------------------------- Dashboard

export async function fetchDashboard(token: string, signal?: AbortSignal) {
  return (await api<DashboardDto>(token, "/sekolah/dashboard", { signal })).data;
}

// ---------------------------------------------------------------- Kelas

export async function fetchKelas(auth: SchoolAuth, signal?: AbortSignal) {
  const { token, base } = scope(auth);
  return (await api<KelasDto[]>(token, `${base}/kelas`, { signal })).data;
}

export async function createKelas(token: string, input: { nama: string; tingkat: number; tahun_ajaran: string }): Promise<Mutasi<KelasDto>> {
  return api<KelasDto>(token, "/sekolah/kelas", { method: "POST", body: input });
}

export async function updateKelas(
  token: string,
  id: number,
  input: { nama?: string; tingkat?: number; tahun_ajaran?: string },
): Promise<Mutasi<KelasDto>> {
  return api<KelasDto>(token, `/sekolah/kelas/${id}`, { method: "PATCH", body: input });
}

export async function deleteKelas(token: string, id: number): Promise<Mutasi> {
  const { message } = await api(token, `/sekolah/kelas/${id}`, { method: "DELETE" });
  return { data: undefined, message };
}

// ---------------------------------------------------------------- Siswa

export async function fetchSiswa(
  token: string,
  q: { page?: number; limit?: number; search?: string; kelas_id?: number },
  signal?: AbortSignal,
): Promise<Paged<SiswaDto>> {
  const { data, pagination } = await api<SiswaDto[]>(token, "/sekolah/siswa", { query: q, signal });
  return { items: data, pagination: pagination! };
}

export interface RiwayatSkrining {
  hasil_id: number;
  sesi: { id: number; kode: string; nama: string };
  waktu_mulai: string;
  waktu_selesai: string | null;
  selesai: boolean;
}

export interface SiswaDetail extends SiswaDto {
  riwayat_skrining?: RiwayatSkrining[];
}

export async function fetchSiswaDetail(token: string, id: number, signal?: AbortSignal) {
  return (await api<SiswaDetail>(token, `/sekolah/siswa/${id}`, { signal })).data;
}

/** Semua siswa sekolah (per 100 baris), mis. untuk cek NISN ganda sebelum impor. */
export async function fetchAllSiswa(token: string, signal?: AbortSignal) {
  const all: SiswaDto[] = [];
  for (let page = 1; ; page++) {
    const res = await fetchSiswa(token, { page, limit: 100 }, signal);
    all.push(...res.items);
    if (page >= res.pagination.totalPages) break;
  }
  return all;
}

export async function createSiswa(token: string, input: SiswaInput): Promise<Mutasi<SiswaDto>> {
  return api<SiswaDto>(token, "/sekolah/siswa", { method: "POST", body: input });
}

export async function updateSiswa(token: string, id: number, input: Partial<SiswaInput>): Promise<Mutasi<SiswaDto>> {
  return api<SiswaDto>(token, `/sekolah/siswa/${id}`, { method: "PATCH", body: input });
}

export async function deleteSiswa(token: string, id: number): Promise<Mutasi> {
  const { message } = await api(token, `/sekolah/siswa/${id}`, { method: "DELETE" });
  return { data: undefined, message };
}

// ---------------------------------------------------------------- Sesi skrining

export async function fetchSesiList(
  auth: SchoolAuth,
  q: { page?: number; limit?: number; status?: SessionStatus | "" },
  signal?: AbortSignal,
): Promise<Paged<SesiDto>> {
  const { token, base } = scope(auth);
  const { data, pagination } = await api<SesiDto[]>(token, `${base}/sesi`, { query: q, signal });
  return { items: data, pagination: pagination! };
}

export async function fetchSesi(auth: SchoolAuth, id: number, signal?: AbortSignal) {
  const { token, base } = scope(auth);
  return (await api<SesiDetail>(token, `${base}/sesi/${id}`, { signal })).data;
}

/** Tes Level 1 aktif untuk dipilih saat membuat sesi. */
export async function fetchTesPilihan(token: string, signal?: AbortSignal) {
  return (await api<TesPilihan[]>(token, "/sekolah/tes", { signal })).data;
}

/** Sesi langsung aktif; tanggal pelaksanaan diisi backend (hari ini, WIB). */
export async function createSesi(token: string, input: { nama: string; tes_skrining_id: number }): Promise<Mutasi<SesiDto>> {
  return api<SesiDto>(token, "/sekolah/sesi", { method: "POST", body: input });
}

/** Hanya nama sesi yang dapat diubah. */
export async function updateSesi(token: string, id: number, input: { nama: string }): Promise<Mutasi<SesiDto>> {
  return api<SesiDto>(token, `/sekolah/sesi/${id}`, { method: "PATCH", body: input });
}

/** Mengakhiri sesi aktif. Sesi yang diakhiri tidak bisa dibuka lagi. */
export async function akhiriSesi(token: string, id: number): Promise<Mutasi<SesiDto>> {
  return api<SesiDto>(token, `/sekolah/sesi/${id}/akhiri`, { method: "POST" });
}

export async function deleteSesi(token: string, id: number): Promise<Mutasi> {
  const { message } = await api(token, `/sekolah/sesi/${id}`, { method: "DELETE" });
  return { data: undefined, message };
}

// ---------------------------------------------------------------- Hasil & tinjauan

export async function fetchHasilSesi(
  auth: SchoolAuth,
  sesiId: number,
  q: { page?: number; limit?: number; search?: string; kelas_id?: number | ""; tahap?: Tahap | ""; status?: string; tinjauan?: TinjauanStatus | "" },
  signal?: AbortSignal,
): Promise<Paged<HasilRow>> {
  const { token, base } = scope(auth);
  const { data, pagination } = await api<HasilRow[]>(token, `${base}/sesi/${sesiId}/hasil`, { query: q, signal });
  return { items: data, pagination: pagination! };
}

export async function fetchHasil(auth: SchoolAuth, id: number, signal?: AbortSignal) {
  const { token, base } = scope(auth);
  return (await api<HasilDetail>(token, `${base}/hasil/${id}`, { signal })).data;
}

export async function saveTinjauan(
  token: string,
  id: number,
  input: { status: TinjauanStatus; catatan: string },
): Promise<Mutasi<Tinjauan>> {
  return api<Tinjauan>(token, `/sekolah/hasil/${id}/tinjauan`, { method: "PUT", body: input });
}

// ---------------------------------------------------------------- Label tampilan

export const SESSION_STATUS: Record<SessionStatus, { label: string; tone: "blue" | "orange" | "green" }> = {
  aktif: { label: "Aktif", tone: "blue" },
  selesai: { label: "Selesai", tone: "green" },
};

export const JENIS_KELAMIN: Record<JenisKelamin, string> = { L: "Laki-laki", P: "Perempuan" };

export const TINJAUAN_LABEL: Record<TinjauanStatus, string> = {
  belum_ditinjau: "Belum Ditinjau",
  sudah_ditinjau: "Sudah Ditinjau",
  dirujuk: "Dirujuk",
};

export const TAHAP_LABEL: Record<Tahap, string> = {
  level1: "Level 1",
  level2: "Level 1 dan Level 2",
};

/** Nilai hubungan_responden dari backend. */
export const HUBUNGAN_LABEL: Record<string, string> = {
  orang_tua: "Orang Tua",
  wali: "Wali",
  lainnya: "Lainnya",
};

/** Tahun ajaran berjalan; tahun ajaran baru dimulai Juli. */
export function tahunAjaranSekarang(now = new Date()) {
  const y = now.getFullYear();
  return now.getMonth() >= 6 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
}
