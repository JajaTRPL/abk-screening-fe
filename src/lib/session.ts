import { needsFollowUp } from "./dsm";

// ---------------------------------------------------------------- Tipe data

export type SessionStatus = "menunggu" | "berjalan" | "selesai";
export type StudentStatus = "siap" | "mengerjakan" | "selesai" | "tidak-selesai";

export type JenisKelamin = "L" | "P";

/** Data anak dari daftar siswa sekolah. */
export interface Child {
  id: string;
  nama: string;
  nisn: string;
  kelas: string;
  jenisKelamin: JenisKelamin;
}

export const JENIS_KELAMIN: Record<JenisKelamin, string> = { L: "Laki-laki", P: "Perempuan" };

export type Hubungan = "orang-tua" | "wali" | "lainnya";

export const HUBUNGAN: Record<Hubungan, string> = {
  "orang-tua": "Orang Tua",
  wali: "Wali",
  lainnya: "Lainnya",
};

/** Orang tua/wali yang mengisi skrining atas nama anak. */
export interface Guardian {
  nama: string;
  hp: string;
  hubungan: Hubungan;
}

export interface SessionStudent {
  id: string;
  nama: string;
  kelas: string;
  /** Diisi bila anak dipilih dari daftar siswa sekolah. */
  childId?: string;
  nisn?: string;
  wali?: Guardian;
  status: StudentStatus;
  /** questionId → indeks pilihan yang dijawab. */
  answers: Record<string, number>;
  /** instrumentId → jawaban instrumen tindak lanjut. */
  followUp?: Record<string, Record<string, number>>;
  /** Hanya untuk siswa tiruan (demo) yang mengerjakan otomatis. */
  simulated?: boolean;
}

export interface ScreeningSession {
  id: string;
  /** Kode yang dimasukkan siswa untuk bergabung, mis. "ABC123". */
  kode: string;
  nama: string;
  /** Nama instrumen skrining awal yang dipakai sesi ini. */
  instrumen: string;
  tanggal: Date;
  status: SessionStatus;
  students: SessionStudent[];
  /** Demo: jumlah siswa tiruan yang masih akan masuk ruang tunggu. */
  simPendingJoins?: number;
}

export const SESSION_STATUS: Record<SessionStatus, { label: string; tone: "blue" | "orange" | "green" }> = {
  menunggu: { label: "Menunggu", tone: "orange" },
  berjalan: { label: "Aktif", tone: "blue" },
  selesai: { label: "Selesai", tone: "green" },
};

export const STUDENT_STATUS: Record<StudentStatus, { label: string; className: string }> = {
  siap: { label: "Siap", className: "bg-emerald-50 text-emerald-700" },
  mengerjakan: { label: "Mengerjakan", className: "bg-orange-50 text-orange-700" },
  selesai: { label: "Selesai", className: "bg-emerald-50 text-emerald-700" },
  "tidak-selesai": { label: "Tidak Selesai", className: "bg-slate-100 text-slate-600" },
};

// ---------------------------------------------------------------- Kode sesi

// Tanpa huruf/angka yang mudah tertukar (O/0, I/1).
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateCode(existing: string[]): string {
  for (;;) {
    const kode = Array.from(
      { length: 6 },
      () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)],
    ).join("");
    if (!existing.includes(kode)) return kode;
  }
}

// ---------------------------------------------------------------- Tahap skrining

export type Tahap = "level1" | "level2";

export const TAHAP_LABEL: Record<Tahap, string> = {
  level1: "Level 1",
  level2: "Level 1 dan Level 2",
};

/** Siswa lanjut ke Level 2 bila ada domain Level 1 yang memenuhi ambang. */
export function tahapFor(st: SessionStudent): Tahap {
  return needsFollowUp(st.answers) ? "level2" : "level1";
}

export function sessionProgress(s: ScreeningSession) {
  const done = s.students.filter((st) => st.status === "selesai").length;
  return { done, total: s.students.length };
}

export function finishedStudents(s: ScreeningSession) {
  return s.students.filter((st) => st.status === "selesai");
}

const LONG_DATE = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" });

export function formatTanggalPanjang(d: Date) {
  return LONG_DATE.format(d);
}
