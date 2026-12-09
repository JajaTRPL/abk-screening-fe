/**
 * Alur skrining orang tua/wali (/api/public/skrining/*), tanpa login.
 * Setelah persetujuan, satu pengisian dialamatkan lewat `token` (UUID) dari backend.
 */
import { api } from "./api";

export type Hubungan = "orang_tua" | "wali" | "lainnya";

export const HUBUNGAN: Record<Hubungan, string> = {
  orang_tua: "Orang Tua",
  wali: "Wali",
  lainnya: "Lainnya",
};

export interface SesiPublik {
  id: number;
  kode: string;
  nama: string;
  status: "aktif";
  tes_skrining_id: number;
  /** ISO; hanya bagian tanggalnya yang bermakna. */
  tanggal_pelaksanaan: string;
  sekolah: { id: number; nama: string; npsn: string; alamat: string | null; kontak_telepon: string | null };
}

export interface AnakPublik {
  id: number;
  nama: string;
  kelas: string;
}

export interface KonfirmasiAnak extends AnakPublik {
  status_percobaan: "belum_mulai" | "sedang_berjalan" | "selesai";
}

export interface OpsiJawaban {
  id: number;
  label: string;
  teks: string;
  penjelasan: string | null;
  url_gambar: string | null;
}

export interface Pertanyaan {
  id: number;
  nomor_urut: number;
  teks: string;
  kalimat_pengantar: string | null;
  tipe_jawaban: "skala" | "ya_tidak";
  url_gambar: string | null;
  /**
   * false = pertanyaan bercabang yang belum memenuhi kondisi pemicunya, jadi tidak ditanyakan.
   * Tidak ada pada backend lama (anggap ditanyakan).
   */
  tampil?: boolean;
  jawaban_terpilih: number | null;
  opsi_jawaban: OpsiJawaban[];
}

export interface LembarSoal {
  token: string;
  tes_skrining_id: number;
  /** "Skrining Awal" atau label netral "Bagian lanjutan N". */
  judul: string;
  petunjuk: string;
  selesai?: boolean;
  total_soal: number;
  total_dijawab: number;
  pertanyaan: Pertanyaan[];
}

export interface HasilSubmitLevel1 {
  selesai: boolean;
  tindak_lanjut_tersedia: boolean;
  pesan: string;
}

export interface InstrumenLanjutan {
  tes_skrining_id: number;
  label: string;
  status: "terkunci" | "aktif" | "selesai";
}

export interface DashboardLanjutan {
  nama_siswa: string;
  status_skrining: "selesai" | "sedang_berjalan";
  total_instrumen: number;
  instrumen_selesai: number;
  seluruh_selesai: boolean;
  pesan_penutup: string | null;
  daftar_instrumen: InstrumenLanjutan[];
}

const BASE = "/public/skrining";

export async function validasiSesi(kode: string) {
  return (await api<SesiPublik>(null, `${BASE}/sesi/validasi`, { method: "POST", body: { kode } })).data;
}

/** Pencarian nama anak (minimal 3 huruf) di sekolah penyelenggara sesi. */
export async function cariAnak(kode: string, search: string, signal?: AbortSignal) {
  return (await api<AnakPublik[]>(null, `${BASE}/sesi/${encodeURIComponent(kode)}/siswa`, { query: { search }, signal })).data;
}

export async function konfirmasiAnak(kode: string, siswaId: number) {
  return (await api<KonfirmasiAnak>(null, `${BASE}/sesi/${encodeURIComponent(kode)}/siswa/${siswaId}`)).data;
}

/** Mencatat persetujuan; percobaan yang sudah ada untuk anak ini dilanjutkan (token yang sama). */
export async function mulaiSkrining(input: {
  kode: string;
  siswa_id: number;
  nama_responden: string;
  nomor_hp_responden: string;
  hubungan_responden: Hubungan;
}) {
  const body = { ...input, persetujuan: true };
  return (await api<{ token: string; nama_siswa: string; selesai: boolean }>(null, `${BASE}/mulai`, { method: "POST", body })).data;
}

export async function fetchSoalLevel1(token: string): Promise<LembarSoal> {
  const { data } = await api<Omit<LembarSoal, "judul"> & { nama: string }>(null, `${BASE}/${token}/pertanyaan`);
  return { ...data, judul: data.nama };
}

/**
 * Autosave satu jawaban; menjawab ulang butir yang sama menimpa jawabannya.
 * Mengembalikan id pertanyaan yang ditanyakan setelah jawaban ini (percabangan), bila backend mengirimnya.
 */
export async function simpanJawaban(token: string, pertanyaanId: number, opsiId: number) {
  const { data } = await api<{ pertanyaan_tampil?: number[] }>(null, `${BASE}/${token}/jawaban`, {
    method: "PUT",
    body: { pertanyaan_id: pertanyaanId, opsi_jawaban_id: opsiId },
  });
  return data?.pertanyaan_tampil;
}

export async function submitLevel1(token: string) {
  return (await api<HasilSubmitLevel1>(null, `${BASE}/${token}/submit-level-1`, { method: "POST" })).data;
}

export async function fetchDashboardLanjutan(token: string) {
  return (await api<DashboardLanjutan>(null, `${BASE}/${token}/tindak-lanjut`)).data;
}

export async function fetchSoalLanjutan(token: string, tesId: number): Promise<LembarSoal> {
  const { data } = await api<Omit<LembarSoal, "judul"> & { label: string }>(
    null,
    `${BASE}/${token}/tindak-lanjut/${tesId}/pertanyaan`,
  );
  return { ...data, judul: data.label };
}

export async function submitLanjutan(token: string, tesId: number) {
  return (await api<{ selesai: boolean; sisa_instrumen: number; pesan: string }>(
    null,
    `${BASE}/${token}/tindak-lanjut/${tesId}/submit`,
    { method: "POST" },
  )).data;
}
