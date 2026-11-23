export type DomainId =
  | "pola"
  | "spasial"
  | "literasi"
  | "numerasi"
  | "memori";

export interface Domain {
  id: DomainId;
  label: string;
  short: string;
  /** Konstruk DSM-5 yang berkaitan dengan domain ini. */
  dsm5: string;
  /** Yang ditunjukkan bila skor domain ini rendah. */
  lowMeaning: string;
}

export const DOMAINS: Record<DomainId, Domain> = {
  pola: {
    id: "pola",
    label: "Penalaran Pola & Logika",
    short: "Pola",
    dsm5: "Reasoning / abstract thinking (kriteria A Intellectual Disability)",
    lowMeaning:
      "Kesulitan menangkap aturan dan menarik kesimpulan abstrak. Salah satu indikator inti hambatan intelektual.",
  },
  spasial: {
    id: "spasial",
    label: "Penalaran Visual-Spasial",
    short: "Spasial",
    dsm5: "Visual-spatial reasoning (kriteria A Intellectual Disability)",
    lowMeaning:
      "Kesulitan mengolah informasi visual, arah, dan bentuk. Sering menyertai disgrafia dan kesulitan matematika.",
  },
  literasi: {
    id: "literasi",
    label: "Literasi & Bahasa",
    short: "Literasi",
    dsm5:
      "Specific Learning Disorder with impairment in reading (315.00) / Language Disorder (315.39)",
    lowMeaning:
      "Indikasi kesulitan membaca, memahami bacaan, atau penguasaan kosakata (mengarah ke disleksia atau gangguan bahasa).",
  },
  numerasi: {
    id: "numerasi",
    label: "Numerasi & Berhitung",
    short: "Numerasi",
    dsm5:
      "Specific Learning Disorder with impairment in mathematics (315.1)",
    lowMeaning:
      "Indikasi kesulitan penguasaan bilangan dan operasi hitung (mengarah ke diskalkulia).",
  },
  memori: {
    id: "memori",
    label: "Memori Kerja & Atensi",
    short: "Memori",
    dsm5: "Working memory — penunjang ADHD (314.01) dan kesulitan belajar",
    lowMeaning:
      "Kesulitan menahan dan mengolah informasi sesaat serta menjaga ketelitian. Perlu ditindaklanjuti dengan kuesioner perilaku ADHD.",
  },
};

export const DOMAIN_ORDER: DomainId[] = [
  "pola",
  "spasial",
  "literasi",
  "numerasi",
  "memori",
];
