/**
 * Endpoint akun Sekolah di capstone-backend (/api/sekolah/*).
 * Semua data milik sekolah pada token; id sekolah tidak pernah dikirim dari sini.
 */
import { api, type Pagination } from "./api";
import type { MetodeSkoring } from "./testsApi";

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
  /** null untuk opsi tanpa skor. */
  skor: number | null;
}

export interface HasilDetail {
  id: number;
  siswa: { id: number; nama: string; nisn: string; jenis_kelamin: JenisKelamin; kelas: { id: number; nama: string } };
  sesi: { id: number; kode: string; nama: string; status: SessionStatus; tanggal_pelaksanaan: string };
  /** nomor_wa: nomor format internasional tanpa "+" (62…) dari backend, untuk tautan wa.me. */
  responden: { nama: string; nomor_hp: string; nomor_wa: string; hubungan: string };
  waktu_mulai: string;
  waktu_selesai: string | null;
  selesai: boolean;
  tahap: Tahap;
  kesimpulan: string | null;
  /** Dari backend (Fagan): true bila ada domain Level 1 terindikasi; null selama Level 1 belum dikirim. */
  perlu_tindak_lanjut: boolean | null;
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
    /** Metode skoring Level 2 dari backend; null untuk Level 1 / backend lama. */
    metode_skoring: MetodeSkoring | null;
    skor_prorata: number | null;
    rata_rata: number | null;
    t_score: number | null;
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

/** Super Admin mengakhiri sesi aktif milik sekolah mana pun. */
export async function akhiriSesiSuperAdmin(token: string, id: number): Promise<Mutasi<SesiDto>> {
  return api<SesiDto>(token, `/super-admin/sesi/${id}/akhiri`, { method: "POST" });
}

export async function deleteSesi(token: string, id: number): Promise<Mutasi> {
  const { message } = await api(token, `/sekolah/sesi/${id}`, { method: "DELETE" });
  return { data: undefined, message };
}

// ---------------------------------------------------------------- Hasil & tinjauan

// Respons hasil mengikuti rancangan Fagan (capstone-backend origin/dev). Data yang belum ada di rancangan
// itu dikirim backend di kunci `tambahan`. Fungsi di bawah menyusunnya kembali ke bentuk HasilRow/HasilDetail
// yang dipakai layar, sehingga tampilan tidak perlu berubah.

interface FaganHasilItem {
  id: number;
  siswa: { nama: string; kelas: string };
  status: "selesai" | "belum_selesai";
}

interface FaganHasilTambahan {
  siswa_id?: number;
  nisn?: string;
  kelas_id?: number;
  selesai?: boolean;
  level1_selesai?: boolean;
  tahap?: Tahap;
  nama_responden?: string;
  hubungan_responden?: string;
  waktu_mulai?: string;
  waktu_selesai?: string | null;
  jumlah_domain_terindikasi?: number;
  domain_terindikasi?: string[];
  tinjauan?: TinjauanStatus;
}

interface FaganDaftarHasil {
  sesi: { id: number; nama: string; kode: string; status: SessionStatus; jumlah_peserta: number };
  items: FaganHasilItem[];
  tambahan?: Record<string, FaganHasilTambahan>;
}

function dariFaganRow(it: FaganHasilItem, x: FaganHasilTambahan = {}): HasilRow {
  const selesai = x.selesai ?? it.status === "selesai";
  return {
    id: it.id,
    siswa: { id: x.siswa_id ?? 0, nama: it.siswa.nama, nisn: x.nisn ?? "", kelas: { id: x.kelas_id ?? 0, nama: it.siswa.kelas } },
    nama_responden: x.nama_responden ?? "",
    hubungan_responden: x.hubungan_responden ?? "",
    status: selesai ? "selesai" : "sedang_berjalan",
    selesai,
    level1_selesai: x.level1_selesai ?? selesai,
    tahap: x.tahap ?? "level1",
    waktu_mulai: x.waktu_mulai ?? "",
    waktu_selesai: x.waktu_selesai ?? null,
    jumlah_domain_terindikasi: x.jumlah_domain_terindikasi ?? 0,
    domain_terindikasi: x.domain_terindikasi ?? [],
    tinjauan: x.tinjauan ?? "belum_ditinjau",
  };
}

export async function fetchHasilSesi(
  auth: SchoolAuth,
  sesiId: number,
  q: { page?: number; limit?: number; search?: string; kelas_id?: number | ""; tahap?: Tahap | ""; status?: string; tinjauan?: TinjauanStatus | "" },
  signal?: AbortSignal,
): Promise<Paged<HasilRow>> {
  const { token, base } = scope(auth);
  // Rancangan Fagan memakai status "belum_selesai" untuk yang masih berjalan.
  const query = { ...q, status: q.status === "sedang_berjalan" ? "belum_selesai" : q.status };
  const { data, pagination } = await api<FaganDaftarHasil>(token, `${base}/sesi/${sesiId}/hasil`, { query, signal });
  return { items: data.items.map((it) => dariFaganRow(it, data.tambahan?.[it.id])), pagination: pagination! };
}

interface FaganHasilDetail {
  id: number;
  siswa: { nama: string; nisn: string; kelas: string };
  sesi: { id: number; nama: string; kode: string; tanggal_pelaksanaan: string };
  responden: { nama: string; hubungan: string; nomor_hp: string; nomor_wa: string };
  status: "selesai" | "belum_selesai";
  waktu_mulai: string;
  waktu_selesai: string | null;
  kesimpulan: string | null;
  perlu_tindak_lanjut: boolean | null;
  hasil_kategori: {
    kategori: { id: number; nama: string; urutan: number };
    skor_tertinggi: number;
    skor_tertinggi_teks: string | null;
    ambang_batas: number;
    terindikasi: boolean;
    deskripsi: string | null;
    rekomendasi: string | null;
  }[];
  hasil_tes: {
    tes: { id: number; nama: string };
    selesai: boolean;
    metode_skoring?: MetodeSkoring | null;
    total_skor: number | null;
    skor_prorata?: number | null;
    rata_rata?: number | null;
    t_score?: number | null;
    kategori_hasil: string | null;
    deskripsi_hasil: string | null;
    rekomendasi_hasil: string | null;
  }[];
  jawaban: { tes: { id: number; nama: string; level: number }; nomor_urut: number; teks: string; opsi: { label: string; teks: string; skor: number | null } }[];
  tambahan?: {
    siswa_id?: number;
    jenis_kelamin?: JenisKelamin;
    kelas_id?: number;
    sesi_status?: SessionStatus;
    selesai?: boolean;
    tahap?: Tahap;
    tinjauan?: Tinjauan;
    skor_maksimal?: Record<string, number>;
  };
}

function dariFaganDetail(d: FaganHasilDetail): HasilDetail {
  const x = d.tambahan ?? {};
  const selesai = x.selesai ?? d.status === "selesai";
  const jawabanTes = (tesId: number): JawabanButir[] =>
    d.jawaban
      .filter((j) => j.tes.id === tesId)
      .map((j) => ({
        pertanyaan_id: tesId * 10000 + j.nomor_urut,
        kategori_asesmen_id: 0,
        nomor_urut: j.nomor_urut,
        pertanyaan: j.teks,
        jawaban: j.opsi.teks,
        skor: j.opsi.skor,
      }));

  // Level 1 tidak dikirim di hasil_tes rancangan Fagan; teks "Skor Domain Tertinggi" sudah dihitung backend
  // (skor_tertinggi_teks). Disusun sebagai satu jawaban per domain agar layar tetap menampilkan teksnya.
  const level1: HasilDetail["hasil_tes"] = d.hasil_kategori.length
    ? [
        {
          tes_skrining_id: 0,
          nama: "Skrining Awal",
          level: 1,
          total_skor: null,
          skor_maksimal: 0,
          metode_skoring: null,
          skor_prorata: null,
          rata_rata: null,
          t_score: null,
          kategori_hasil: null,
          deskripsi_hasil: null,
          rekomendasi_hasil: null,
          selesai: true,
          jawaban: d.hasil_kategori
            .filter((k) => k.skor_tertinggi_teks !== null)
            .map((k) => ({
              pertanyaan_id: -k.kategori.id,
              kategori_asesmen_id: k.kategori.id,
              nomor_urut: k.kategori.urutan,
              pertanyaan: k.kategori.nama,
              jawaban: k.skor_tertinggi_teks as string,
              skor: k.skor_tertinggi,
            })),
        },
      ]
    : [];

  return {
    id: d.id,
    siswa: {
      id: x.siswa_id ?? 0,
      nama: d.siswa.nama,
      nisn: d.siswa.nisn,
      jenis_kelamin: x.jenis_kelamin ?? "L",
      kelas: { id: x.kelas_id ?? 0, nama: d.siswa.kelas },
    },
    sesi: { ...d.sesi, status: x.sesi_status ?? "aktif" },
    responden: { nama: d.responden.nama, nomor_hp: d.responden.nomor_hp, nomor_wa: d.responden.nomor_wa ?? "", hubungan: d.responden.hubungan },
    waktu_mulai: d.waktu_mulai,
    waktu_selesai: d.waktu_selesai,
    selesai,
    tahap: x.tahap ?? (d.hasil_tes.length > 0 ? "level2" : "level1"),
    kesimpulan: d.kesimpulan,
    perlu_tindak_lanjut: d.perlu_tindak_lanjut ?? null,
    hasil_kategori: d.hasil_kategori.map((k) => ({
      kategori_asesmen_id: k.kategori.id,
      nama: k.kategori.nama,
      urutan: k.kategori.urutan,
      skor_tertinggi: k.skor_tertinggi,
      ambang_batas: k.ambang_batas,
      terindikasi: k.terindikasi,
      deskripsi: k.deskripsi,
      rekomendasi: k.rekomendasi,
    })),
    hasil_tes: [
      ...level1,
      ...d.hasil_tes.map((t) => ({
        tes_skrining_id: t.tes.id,
        nama: t.tes.nama,
        level: 2,
        total_skor: t.total_skor,
        skor_maksimal: x.skor_maksimal?.[t.tes.id] ?? 0,
        metode_skoring: t.metode_skoring ?? null,
        skor_prorata: t.skor_prorata ?? null,
        rata_rata: t.rata_rata ?? null,
        t_score: t.t_score ?? null,
        kategori_hasil: t.kategori_hasil,
        deskripsi_hasil: t.deskripsi_hasil,
        rekomendasi_hasil: t.rekomendasi_hasil,
        selesai: t.selesai,
        jawaban: jawabanTes(t.tes.id),
      })),
    ],
    tinjauan: x.tinjauan ?? { status: "belum_ditinjau", catatan: null, updated_at: null },
  };
}

export async function fetchHasil(auth: SchoolAuth, id: number, signal?: AbortSignal) {
  const { token, base } = scope(auth);
  return dariFaganDetail((await api<FaganHasilDetail>(token, `${base}/hasil/${id}`, { signal })).data);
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
