/**
 * Pemanggil endpoint Tes Skrining Super Admin (/super-admin/tes-skrining/*):
 * daftar tes, ringkasan, pertanyaan, pemetaan, penilaian, dan interpretasi.
 * Tipe mengikuti respons backend (snake_case) apa adanya.
 */
import { api, type Pagination } from "./api";
import type { TestLevel } from "./superadmin";

export type { TestLevel };
export type AnswerType = "skala" | "ya_tidak";

const BASE = "/super-admin/tes-skrining";

/** Pagination pertanyaan memakai nama field berbeda dari modul lain; disamakan di sini. */
interface RawPageInfo {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}
const normPage = (p: RawPageInfo | undefined): Pagination => ({
  page: p?.currentPage ?? 1,
  limit: p?.itemsPerPage ?? 10,
  total: p?.totalItems ?? 0,
  totalPages: p?.totalPages ?? 1,
});

// ---------------------------------------------------------------- Daftar & ringkasan

export interface DomainRef {
  id: number;
  nama: string;
}

export interface TestListItem {
  id: number;
  nama: string;
  level: TestLevel;
  jenjang: string;
  deskripsi: string;
  aktif: boolean;
  jumlah_pertanyaan: number;
  domain: DomainRef | null;
  updated_at: string;
}

export interface TestStats {
  total_semua: number;
  total_level_1: number;
  total_level_2: number;
  total_aktif: number;
  total_nonaktif: number;
}

export interface TestListQuery {
  page: number;
  limit: number;
  search?: string;
  level?: 1 | 2 | "";
  status?: "aktif" | "nonaktif" | "";
  sortBy: "nama" | "level" | "created_at" | "jumlah_pertanyaan";
  sortOrder: "asc" | "desc";
}

export async function fetchTests(token: string, q: TestListQuery, signal?: AbortSignal) {
  const res = await api<TestListItem[]>(token, BASE, { query: { ...q }, signal });
  return {
    items: res.data,
    pagination: res.pagination as Pagination,
    stats: res.raw.statistik as TestStats | undefined,
  };
}

/** Hapus permanen; backend menolak tes yang sudah memiliki hasil atau jawaban siswa. */
export async function deleteTest(token: string, id: number) {
  const { message } = await api(token, `${BASE}/${id}`, { method: "DELETE" });
  return message;
}

/** Semua tes (untuk dropdown); backend membatasi limit 100. */
export async function fetchAllTests(token: string, signal?: AbortSignal) {
  return (await fetchTests(token, { page: 1, limit: 100, sortBy: "level", sortOrder: "asc" }, signal)).items;
}

export interface Kategori {
  id: number;
  nama: string;
  urutan: number;
  ambang_batas: number;
  deskripsi: string | null;
  /** Tes Level 2 yang saat ini dipetakan ke domain ini. */
  tes_skrining_id: number | null;
}

export async function fetchKategori(token: string, signal?: AbortSignal) {
  return (await api<Kategori[]>(token, `${BASE}/kategori`, { signal })).data;
}

export interface TestOverview extends TestListItem {
  jumlah_pertanyaan_aktif: number;
  persebaran_soal: { kategori_id: number; nama_domain: string; jumlah_soal: number; persentase: number }[];
}

export async function fetchOverview(token: string, id: number, signal?: AbortSignal) {
  return (await api<TestOverview>(token, `${BASE}/${id}`, { signal })).data;
}

export interface TestInput {
  nama: string;
  deskripsi: string;
  aktif: boolean;
  level?: TestLevel;
  /** Wajib untuk Level 2: domain yang ditelusuri. */
  kategori_asesmen_id?: number;
}

export async function createTest(token: string, input: TestInput & { level: TestLevel }) {
  return (await api<TestListItem>(token, BASE, { method: "POST", body: input })).data;
}

export async function updateTestOverview(token: string, id: number, input: Pick<TestInput, "nama" | "deskripsi" | "aktif">) {
  return (await api<TestListItem>(token, `${BASE}/${id}`, { method: "PUT", body: input })).data;
}

// ---------------------------------------------------------------- Pertanyaan

export interface AnswerOptionDto {
  id?: number;
  label: string;
  teks: string;
  penjelasan?: string | null;
  /** null hanya pada opsi bawaan seed (tidak bernilai); form tetap mewajibkan skor. */
  skor: number | null;
  urutan: number;
}

export interface QuestionDto {
  id: number;
  nomor_urut: number;
  teks: string;
  kalimat_pengantar: string | null;
  tipe_jawaban: AnswerType;
  aktif: boolean;
  kategori: DomainRef | null;
  opsi_jawaban: AnswerOptionDto[];
  /** Pertanyaan ini hanya muncul bila jawaban pertanyaan lain memenuhi syarat (percabangan). */
  kondisi_pemicu: KondisiPemicu | null;
  memiliki_riwayat_jawaban: boolean;
}

export interface KondisiPemicu {
  pemicu_pertanyaan_id: number;
  pemicu_opsi_id: number | null;
  operator: "eq" | "gte" | "in";
  nilai: number | null;
  pertanyaan_pemicu?: { id: number; nomor_urut: number; teks: string } | null;
}

export interface QuestionStats {
  total_pertanyaan: number;
  total_aktif: number;
  total_nonaktif: number;
  total_bercabang: number;
}

export interface QuestionQuery {
  page: number;
  limit: number;
  kategori_id?: number | "";
  status?: "aktif" | "nonaktif" | "";
  search?: string;
}

export async function fetchQuestions(token: string, testId: number, q: QuestionQuery, signal?: AbortSignal) {
  const res = await api<QuestionDto[]>(token, `${BASE}/${testId}/pertanyaan`, { query: { ...q }, signal });
  return {
    items: res.data,
    pagination: normPage(res.raw.pagination as RawPageInfo | undefined),
    stats: res.raw.statistik as QuestionStats | undefined,
  };
}

export interface QuestionInput {
  teks: string;
  kalimat_pengantar: string | null;
  /** Wajib untuk Level 1; Level 2 mengikuti domain tes. */
  kategori_asesmen_id?: number;
  tipe_jawaban: AnswerType;
  aktif: boolean;
  opsi_jawaban: (Omit<AnswerOptionDto, "id" | "skor"> & { skor: number })[];
  /** null = bukan pertanyaan bercabang (menghapus pemicu yang ada). */
  kondisi_pemicu: Omit<KondisiPemicu, "pertanyaan_pemicu"> | null;
}

export async function createQuestion(token: string, testId: number, input: QuestionInput) {
  return (await api<QuestionDto>(token, `${BASE}/${testId}/pertanyaan`, { method: "POST", body: input })).data;
}

export async function updateQuestion(token: string, testId: number, id: number, input: QuestionInput) {
  return (await api<QuestionDto>(token, `${BASE}/${testId}/pertanyaan/${id}`, { method: "PUT", body: input })).data;
}

export interface KandidatPemicu {
  id: number;
  nomor_urut: number;
  teks: string;
  tipe_jawaban: AnswerType;
  opsi_jawaban: { id: number; label: string; teks: string; skor: number | null; urutan: number }[];
}

/**
 * Pertanyaan yang boleh menjadi pemicu. Saat mengedit, kirim id pertanyaannya agar backend membuang
 * pertanyaan itu sendiri dan turunannya (mencegah rantai pemicu melingkar).
 */
export async function fetchKandidatPemicu(token: string, testId: number, pertanyaanId: number | null, signal?: AbortSignal) {
  const query = pertanyaanId ? { pertanyaan_id: pertanyaanId } : undefined;
  return (await api<KandidatPemicu[]>(token, `${BASE}/${testId}/pertanyaan/opsi-pemicu`, { query, signal })).data;
}

/** Simpan urutan seluruh pertanyaan sekaligus; nomor_urut mulai 1. */
export async function saveQuestionOrder(token: string, testId: number, ids: number[]) {
  const urutan = ids.map((id, i) => ({ id, nomor_urut: i + 1 }));
  return api(token, `${BASE}/${testId}/pertanyaan/urutan`, { method: "PATCH", body: { urutan } });
}

/** Ditolak backend bila pertanyaan sudah punya jawaban siswa atau masih menjadi pemicu pertanyaan lain. */
export async function deleteQuestion(token: string, testId: number, id: number) {
  await api(token, `${BASE}/${testId}/pertanyaan/${id}`, { method: "DELETE" });
}

// ---------------------------------------------------------------- Pemetaan (Level 1)

export interface MappingTarget {
  id: number;
  nama: string;
  aktif: boolean;
  jumlah_pertanyaan_aktif: number;
  siap_digunakan: boolean;
  catatan: string | null;
}

export interface MappingRow {
  id: number;
  nama: string;
  urutan: number;
  ambang_batas: number;
  kondisi_pemicu: string;
  terpetakan: boolean;
  target_tes: MappingTarget | null;
}

export async function fetchMapping(token: string, testId: number, signal?: AbortSignal) {
  return (await api<MappingRow[]>(token, `${BASE}/${testId}/pemetaan`, { signal })).data;
}

export interface Level2Option {
  id: number;
  nama: string;
  aktif: boolean;
  jumlah_pertanyaan_aktif: number;
  siap_digunakan: boolean;
  dapat_dipilih: boolean;
  alasan_tidak_dapat_dipilih: string | null;
  domain_pengguna: { id: number; nama: string } | null;
}

export async function fetchLevel2Options(token: string, testId: number, domainId: number, signal?: AbortSignal) {
  return (
    await api<Level2Option[]>(token, `${BASE}/${testId}/pemetaan/opsi-tes-level-2`, {
      query: { kategori_id: domainId, limit: 100 },
      signal,
    })
  ).data;
}

export async function saveMapping(token: string, testId: number, domainId: number, targetTestId: number | null) {
  await api(token, `${BASE}/${testId}/pemetaan`, {
    method: "PATCH",
    body: { pemetaan: [{ kategori_id: domainId, tes_skrining_id: targetTestId }] },
  });
}

// ---------------------------------------------------------------- Penilaian

export interface OptionRule {
  label: string;
  teks: string;
  skor: number;
  pemicu: boolean;
}

export interface DomainRule {
  id: number;
  domain_id: number;
  nama_domain: string;
  tipe_aturan: "numerik" | "kategorikal";
  format_jawaban: string;
  ambang_batas: number;
  kondisi_pemicu: string;
  opsi_tersedia: OptionRule[];
}

export interface ScoreRangeDto {
  id: number;
  skor_min: number;
  /** null = tanpa batas atas. */
  skor_max: number | null;
  rentang_label: string;
  kategori: string;
  urutan: number;
}

export type MetodeSkoring = "total" | "rata_rata" | "prorata" | "t_score" | "per_item";

/** Baris tabel konversi skor mentah ke T-Score; hanya dibaca (diisi lewat seed backend). */
export interface KonversiTScore {
  skor_mentah: number;
  t_score: number;
  se: number;
}

export type ScoringData =
  | { level: 1; metode_penilaian: string; aturan: DomainRule[] }
  | {
      level: 2;
      /** Tidak ada pada backend lama. */
      metode_skoring?: MetodeSkoring;
      metode_penilaian: { rumus: string; hasil_perhitungan: string; keluaran: string };
      rentang: ScoreRangeDto[];
      konversi_t_score?: KonversiTScore[];
    };

export async function fetchScoring(token: string, testId: number, signal?: AbortSignal) {
  return (await api<ScoringData>(token, `${BASE}/${testId}/penilaian`, { signal })).data;
}

/** Level 1 numerik: ubah ambang. Kategorikal: pilih jawaban yang memicu (mis. ["Ya","Tidak tahu"]). */
export async function saveDomainRule(
  token: string,
  testId: number,
  domainId: number,
  change: { ambang_batas: number } | { nilai_pemicu: string[] },
) {
  await api(token, `${BASE}/${testId}/penilaian/${domainId}`, { method: "PATCH", body: change });
}

export interface RangeInput {
  kategori: string;
  skor_min: number;
  skor_max: number | null;
}

export async function createRange(token: string, testId: number, input: RangeInput) {
  await api(token, `${BASE}/${testId}/penilaian`, { method: "POST", body: input });
}

export async function updateRange(token: string, testId: number, id: number, input: RangeInput) {
  await api(token, `${BASE}/${testId}/penilaian/${id}`, { method: "PATCH", body: input });
}

export async function deleteRange(token: string, testId: number, id: number) {
  await api(token, `${BASE}/${testId}/penilaian/${id}`, { method: "DELETE" });
}

// ---------------------------------------------------------------- Interpretasi

export type Level1Condition = "belum_memenuhi" | "memenuhi";

export interface ConditionText {
  id: string;
  kondisi: Level1Condition;
  label_kondisi: string;
  deskripsi: string | null;
  rekomendasi: string | null;
  terindikasi: boolean;
}

export interface Level1InterpretationItem {
  kategori_id: number;
  nama_domain: string;
  kondisi: ConditionText[];
}

export interface Level2InterpretationItem {
  id: number;
  kategori: string;
  rentang_label: string;
  deskripsi: string | null;
  rekomendasi: string | null;
}

export type InterpretationData =
  | { level: 1; catatan_klinis: string; items: Level1InterpretationItem[] }
  | { level: 2; catatan_klinis: string; items: Level2InterpretationItem[] };

export async function fetchInterpretation(token: string, testId: number, signal?: AbortSignal) {
  return (await api<InterpretationData>(token, `${BASE}/${testId}/interpretasi`, { signal })).data;
}

/** id Level 1 = "<domainId>-<kondisi>" (mis. "3-memenuhi"); Level 2 = id rentang. */
export async function saveInterpretation(
  token: string,
  testId: number,
  id: string | number,
  text: { deskripsi: string; rekomendasi: string },
) {
  await api(token, `${BASE}/${testId}/interpretasi/${id}`, { method: "PATCH", body: text });
}

/** Mengosongkan narasi (deskripsi & rekomendasi) satu interpretasi; id sama seperti saveInterpretation. */
export async function resetInterpretation(token: string, testId: number, id: string | number) {
  return api(token, `${BASE}/${testId}/interpretasi/${id}`, { method: "DELETE" });
}
