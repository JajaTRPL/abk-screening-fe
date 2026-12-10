// Tipe dan konstanta tampilan untuk halaman super admin.

export interface SchoolAccount {
  id: number;
  nama: string;
  npsn: string;
  /** Alamat gabungan (lihat lib/wilayah.ts). */
  alamat: string | null;
  /** Kolom wilayah terpisah (backend Farhan); null untuk data lama. */
  provinsi: string | null;
  kabupatenKota: string | null;
  kecamatan: string | null;
  email: string;
  aktif: boolean;
  totalSesi: number;
  ditambahkan: Date;
}

// ---------------------------------------------------------------- Warna

export type ColorKey = "green" | "blue" | "orange" | "red" | "purple" | "teal";

export const COLORS: Record<
  ColorKey,
  { name: string; dot: string; text: string; chip: string; border: string; bar: string }
> = {
  green: {
    name: "Hijau",
    dot: "bg-emerald-500",
    text: "text-emerald-700",
    chip: "bg-emerald-50 text-emerald-700",
    border: "border-emerald-300",
    bar: "bg-emerald-500",
  },
  blue: {
    name: "Biru",
    dot: "bg-blue-500",
    text: "text-blue-700",
    chip: "bg-blue-50 text-blue-700",
    border: "border-blue-300",
    bar: "bg-blue-500",
  },
  orange: {
    name: "Oranye",
    dot: "bg-orange-500",
    text: "text-orange-600",
    chip: "bg-orange-50 text-orange-700",
    border: "border-orange-300",
    bar: "bg-orange-500",
  },
  red: {
    name: "Merah",
    dot: "bg-red-500",
    text: "text-red-600",
    chip: "bg-red-50 text-red-700",
    border: "border-red-300",
    bar: "bg-red-500",
  },
  purple: {
    name: "Ungu",
    dot: "bg-violet-500",
    text: "text-violet-700",
    chip: "bg-violet-50 text-violet-700",
    border: "border-violet-300",
    bar: "bg-violet-500",
  },
  teal: {
    name: "Toska",
    dot: "bg-teal-500",
    text: "text-teal-700",
    chip: "bg-teal-50 text-teal-700",
    border: "border-teal-300",
    bar: "bg-teal-500",
  },
};

export const COLOR_ORDER: ColorKey[] = ["green", "blue", "orange", "red", "purple", "teal"];

// ---------------------------------------------------------------- Level tes

/** Level instrumen DSM-5-TR: 1 = skrining lintas domain, 2 = penelusuran per domain. */
export type TestLevel = 1 | 2;

export const TEST_LEVELS: TestLevel[] = [1, 2];

export function testLevelLabel(level: TestLevel) {
  return `Level ${level}`;
}

// ---------------------------------------------------------------- Helper

/** Id sementara untuk data lokal (sesi/siswa demo) yang belum tersambung backend. */
export function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
