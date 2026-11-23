import { FOLLOW_UP_INSTRUMENTS, FREQUENCY_SCALE, INITIAL_SCREENING } from "../data/parentScreening";

export const INSTRUMENT_NAME = "DSM-5-TR Parent/Guardian-Rated Level 1 Cross-Cutting Symptom Measure";

/**
 * Domain DSM-5 Level 1 versi anak (6–17 tahun). `threshold` = skor butir
 * tertinggi yang membuat domain perlu ditelusuri lanjut. Untuk butir ya/tidak,
 * jawaban "Ya" (0) atau "Tidak tahu" (2) sudah memenuhi.
 */
export interface Level1Domain {
  roman: string;
  nama: string;
  items: string[];
  kind: "scale" | "yes-no";
  threshold: number;
  /** Instrumen Level 2 yang ditugaskan bila domain memenuhi ambang. */
  instrumentId?: string;
}

const ids = (...n: number[]) => n.map((i) => `l1-${i}`);

export const LEVEL1_DOMAINS: Level1Domain[] = [
  { roman: "I", nama: "Gejala Somatik", items: ids(1, 2), kind: "scale", threshold: 2 },
  { roman: "II", nama: "Masalah Tidur", items: ids(3), kind: "scale", threshold: 2 },
  { roman: "III", nama: "Kurang Perhatian", items: ids(4), kind: "scale", threshold: 1, instrumentId: "ins-a" },
  { roman: "IV", nama: "Depresi", items: ids(5, 6), kind: "scale", threshold: 2, instrumentId: "ins-b" },
  { roman: "V", nama: "Kemarahan", items: ids(8), kind: "scale", threshold: 2, instrumentId: "ins-b" },
  { roman: "VI", nama: "Iritabilitas", items: ids(7), kind: "scale", threshold: 2, instrumentId: "ins-b" },
  { roman: "VII", nama: "Mania", items: ids(9, 10), kind: "scale", threshold: 2 },
  { roman: "VIII", nama: "Kecemasan", items: ids(11, 12, 13), kind: "scale", threshold: 2, instrumentId: "ins-c" },
  { roman: "IX", nama: "Psikosis", items: ids(14, 15), kind: "scale", threshold: 1 },
  { roman: "X", nama: "Pikiran & Perilaku Berulang", items: ids(16, 17, 18, 19), kind: "scale", threshold: 1 },
  { roman: "XI", nama: "Penggunaan Zat", items: ids(20, 21, 22, 23), kind: "yes-no", threshold: 0 },
  { roman: "XII", nama: "Pikiran/Percobaan Bunuh Diri", items: ids(24, 25), kind: "yes-no", threshold: 0 },
];

const YA = 0;
const TIDAK_TAHU = 2;

export interface DomainResult {
  domain: Level1Domain;
  /** Label jawaban paling berat pada domain ini. */
  tertinggi: string;
  perluTindakLanjut: boolean;
}

export function scoreLevel1(answers: Record<string, number>): DomainResult[] {
  return LEVEL1_DOMAINS.map((domain) => {
    const values = domain.items.map((id) => answers[id]).filter((v) => v !== undefined);
    if (domain.kind === "yes-no") {
      const flagged = values.some((v) => v === YA || v === TIDAK_TAHU);
      const tertinggi = values.includes(YA) ? "Ya" : values.includes(TIDAK_TAHU) ? "Tidak tahu" : "Tidak";
      return { domain, tertinggi, perluTindakLanjut: flagged };
    }
    const max = values.length ? Math.max(...values) : 0;
    return { domain, tertinggi: FREQUENCY_SCALE[max].label, perluTindakLanjut: max >= domain.threshold };
  });
}

/** Instrumen Level 2 yang perlu diisi berdasarkan hasil Level 1, sesuai urutan instrumen. */
export function assignedInstruments(answers: Record<string, number>) {
  const needed = new Set(
    scoreLevel1(answers).flatMap((r) => (r.perluTindakLanjut && r.domain.instrumentId ? [r.domain.instrumentId] : [])),
  );
  return FOLLOW_UP_INSTRUMENTS.filter((i) => needed.has(i.id));
}

export function needsFollowUp(answers: Record<string, number>) {
  return scoreLevel1(answers).some((r) => r.perluTindakLanjut);
}

/** Skor total instrumen Level 2 (jumlah skor butir) dan rata-ratanya. */
export function scoreInstrument(instrumentId: string, answers: Record<string, number>) {
  const ins = FOLLOW_UP_INSTRUMENTS.find((i) => i.id === instrumentId)!;
  const total = ins.questions.reduce((n, q) => n + (answers[q.id] ?? 0), 0);
  const max = ins.questions.length * (FREQUENCY_SCALE.length - 1);
  const rata = total / ins.questions.length;
  return { instrument: ins, total, max, rata, label: FREQUENCY_SCALE[Math.round(rata)].label };
}

/** Jawaban tiruan untuk data demo: sebagian besar ringan, sesekali ada domain yang menonjol. */
export function simulateParentAnswers(rand = Math.random) {
  const answers: Record<string, number> = {};
  const hot = new Set([LEVEL1_DOMAINS[2 + Math.floor(rand() * 6)].roman]);
  if (rand() < 0.4) hot.add(LEVEL1_DOMAINS[Math.floor(rand() * 8)].roman);
  const elevated = rand() < 0.45;
  for (const d of LEVEL1_DOMAINS) {
    for (const id of d.items) {
      if (d.kind === "yes-no") answers[id] = 1; // "Tidak"
      else if (elevated && hot.has(d.roman)) answers[id] = 1 + Math.floor(rand() * 3);
      else answers[id] = rand() < 0.75 ? 0 : 1;
    }
  }
  // Ambang kurang perhatian & psikosis/berulang sangat rendah (≥1), jadi jaga data demo tetap wajar.
  if (!elevated) for (const id of [...ids(4), ...ids(14, 15), ...ids(16, 17, 18, 19)]) answers[id] = 0;
  return answers;
}

export function simulateFollowUp(answers: Record<string, number>, rand = Math.random) {
  const followUp: Record<string, Record<string, number>> = {};
  for (const ins of assignedInstruments(answers)) {
    followUp[ins.id] = Object.fromEntries(ins.questions.map((q) => [q.id, Math.floor(rand() * 4)]));
  }
  return followUp;
}

export const LEVEL1_TOTAL = INITIAL_SCREENING.questions.length;
