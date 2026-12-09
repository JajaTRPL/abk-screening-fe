import type { MetodeSkoring } from "./testsApi";

/** Kelompok skoring tes Level 2. */
export interface ScoringGroup {
  kelompok: string;
  rumus: string;
  hasil: string;
  keluaran: string;
}

const GROUPS: { kunci: string[]; group: ScoringGroup }[] = [
  {
    kunci: ["tidur", "mania"],
    group: { kelompok: "Penjumlahan Skor", rumus: "Raw Score = Total skor seluruh item", hasil: "Menjumlahkan seluruh skor item", keluaran: "Total Skor" },
  },
  {
    kunci: ["inatensi", "perhatian", "iritabilitas"],
    group: {
      kelompok: "Penjumlahan dan Rata-Rata",
      rumus: "Rata-Rata = Total skor ÷ jumlah item yang dihitung",
      hasil: "Menjumlahkan skor, lalu membaginya dengan jumlah item yang dihitung",
      keluaran: "Rata-Rata",
    },
  },
  {
    kunci: ["somatik"],
    group: {
      kelompok: "Penjumlahan dengan faktor konversi",
      rumus: "Skor Prorata = Total skor × faktor konversi",
      hasil: "Menjumlahkan skor, lalu mengalikan dengan faktor tertentu",
      keluaran: "Skor Prorata",
    },
  },
  {
    kunci: ["depresi", "marah", "cemas"],
    group: {
      kelompok: "Penjumlahan dan lookup tabel",
      rumus: "Raw Score = Total skor seluruh item",
      hasil: "Konversi raw score menjadi T-Score",
      keluaran: "T-Score",
    },
  },
  {
    kunci: ["zat"],
    group: {
      kelompok: "Penilaian independen per item",
      rumus: "Skor Item = Skor tiap pertanyaan",
      hasil: "Setiap pertanyaan menghasilkan skor sendiri tanpa dijumlahkan",
      keluaran: "Skor Item",
    },
  },
];

/** Nama kelompok skoring per metode yang dikirim backend (`metode_skoring`). */
export const KELOMPOK_METODE: Record<MetodeSkoring, string> = {
  total: "Penjumlahan Skor",
  rata_rata: "Penjumlahan dan Rata-Rata",
  prorata: "Penjumlahan dengan faktor konversi",
  t_score: "Penjumlahan dan lookup tabel",
  per_item: "Penilaian independen per item",
};

/** Cadangan untuk backend lama yang belum mengirim metode_skoring: cocokkan nama domain (huruf kecil, mengandung kata kunci); null bila domain di luar tabel. */
export function scoringGroup(namaDomain: string | undefined): ScoringGroup | null {
  const n = (namaDomain ?? "").toLowerCase();
  return GROUPS.find((g) => g.kunci.some((k) => n.includes(k)))?.group ?? null;
}
