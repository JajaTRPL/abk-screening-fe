import type { DomainId } from "./domains";

export interface Question {
  id: string;
  domain: DomainId;
  /** Usia tipikal (tahun) saat anak umumnya sudah menguasai item ini. */
  level: number;
  prompt: string;
  /** Baris kedua soal, ditampilkan lebih besar (deret, kalimat, dsb). */
  stimulus?: string;
  /** Gambar SVG opsional untuk soal spasial. */
  figure?: string;
  options: string[];
  answerIndex: number;
  /** Penjelasan singkat, ditampilkan di review hasil. */
  rationale: string;
}

const svg = (inner: string) =>
  `<svg viewBox="0 0 320 90" class="w-full max-w-md h-24" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

export const QUESTIONS: Question[] = [
  // ---------------------------------------------------------------- POLA
  {
    id: "pola-1",
    domain: "pola",
    level: 6,
    prompt: "Lanjutkan pola berikut. Bentuk apa yang berikutnya?",
    stimulus: "Bulat → Kotak → Bulat → Kotak → Bulat → ?",
    options: ["Kotak", "Bulat", "Segitiga", "Bintang"],
    answerIndex: 0,
    rationale: "Pola berselang-seling bulat-kotak, jadi setelah bulat adalah kotak.",
  },
  {
    id: "pola-2",
    domain: "pola",
    level: 8,
    prompt: "Angka berapa yang melanjutkan deret ini?",
    stimulus: "2 → 4 → 6 → 8 → ?",
    options: ["9", "10", "11", "12"],
    answerIndex: 1,
    rationale: "Setiap angka bertambah 2, jadi 8 + 2 = 10.",
  },
  {
    id: "pola-3",
    domain: "pola",
    level: 10,
    prompt: "Angka berapa yang melanjutkan deret ini?",
    stimulus: "3 → 6 → 12 → 24 → ?",
    options: ["30", "36", "48", "54"],
    answerIndex: 2,
    rationale: "Setiap angka dikali 2, jadi 24 x 2 = 48.",
  },
  {
    id: "pola-4",
    domain: "pola",
    level: 12,
    prompt: "Angka berapa yang melanjutkan deret ini?",
    stimulus: "1 → 4 → 9 → 16 → ?",
    options: ["20", "24", "25", "32"],
    answerIndex: 2,
    rationale: "Deret kuadrat: 1, 4, 9, 16 adalah kuadrat dari 1-2-3-4, jadi berikutnya 5 x 5 = 25.",
  },

  // ------------------------------------------------------------- SPASIAL
  {
    id: "spasial-1",
    domain: "spasial",
    level: 6,
    prompt: "Bentuk mana yang berbeda dari yang lain?",
    figure: svg(
      `<circle cx="40" cy="45" r="26" fill="#dbe7ff" stroke="#2563ff" stroke-width="3"/>
       <text x="40" y="86" text-anchor="middle" font-size="13" fill="#64748b">A</text>
       <circle cx="120" cy="45" r="26" fill="#dbe7ff" stroke="#2563ff" stroke-width="3"/>
       <text x="120" y="86" text-anchor="middle" font-size="13" fill="#64748b">B</text>
       <rect x="174" y="19" width="52" height="52" fill="#dbe7ff" stroke="#2563ff" stroke-width="3"/>
       <text x="200" y="86" text-anchor="middle" font-size="13" fill="#64748b">C</text>
       <circle cx="280" cy="45" r="26" fill="#dbe7ff" stroke="#2563ff" stroke-width="3"/>
       <text x="280" y="86" text-anchor="middle" font-size="13" fill="#64748b">D</text>`,
    ),
    options: ["Bentuk A", "Bentuk B", "Bentuk C", "Bentuk D"],
    answerIndex: 2,
    rationale: "Tiga bentuk lainnya lingkaran, hanya C yang persegi.",
  },
  {
    id: "spasial-2",
    domain: "spasial",
    level: 8,
    prompt:
      "Huruf b diletakkan di depan cermin. Bayangan di cermin akan terlihat seperti huruf apa?",
    stimulus: "b",
    options: ["d", "p", "q", "b"],
    answerIndex: 0,
    rationale:
      "Cermin membalik kiri-kanan, sehingga b menjadi d. Kesulitan pada item ini sering muncul bersama disleksia.",
  },
  {
    id: "spasial-3",
    domain: "spasial",
    level: 10,
    prompt: "Ada berapa kubus pada tumpukan ini?",
    figure: svg(
      `<g fill="#dbe7ff" stroke="#2563ff" stroke-width="3">
         <rect x="110" y="10" width="30" height="30"/>
         <rect x="110" y="40" width="30" height="30"/>
         <rect x="140" y="40" width="30" height="30"/>
         <rect x="170" y="40" width="30" height="30"/>
         <rect x="110" y="70" width="30" height="15"/>
         <rect x="140" y="70" width="30" height="15"/>
       </g>`,
    ),
    options: ["4 kubus", "5 kubus", "6 kubus", "7 kubus"],
    answerIndex: 2,
    rationale: "Baris atas 1, baris tengah 3, baris bawah 2. Totalnya 6 kubus.",
  },
  {
    id: "spasial-4",
    domain: "spasial",
    level: 12,
    prompt:
      "Sebuah segitiga menghadap ke atas diputar 180 derajat. Ke mana arah ujungnya sekarang?",
    options: ["Ke atas", "Ke bawah", "Ke kanan", "Ke kiri"],
    answerIndex: 1,
    rationale: "Rotasi 180 derajat membalik arah sepenuhnya, jadi ujungnya menghadap ke bawah.",
  },

  // ------------------------------------------------------------ LITERASI
  {
    id: "literasi-1",
    domain: "literasi",
    level: 6,
    prompt: 'Kata mana yang diawali bunyi yang sama dengan kata "buku"?',
    options: ["Bola", "Meja", "Kursi", "Pintu"],
    answerIndex: 0,
    rationale:
      'Keduanya diawali bunyi "b". Kesadaran fonologis adalah prasyarat utama kemampuan membaca.',
  },
  {
    id: "literasi-2",
    domain: "literasi",
    level: 7,
    prompt: 'Apa lawan kata dari "panjang"?',
    options: ["Besar", "Pendek", "Tinggi", "Lebar"],
    answerIndex: 1,
    rationale: "Panjang berlawanan dengan pendek.",
  },
  {
    id: "literasi-3",
    domain: "literasi",
    level: 9,
    prompt: "Lengkapi hubungan kata berikut.",
    stimulus: "Dokter : Rumah Sakit = Guru : ?",
    options: ["Buku", "Sekolah", "Murid", "Papan tulis"],
    answerIndex: 1,
    rationale:
      "Hubungannya adalah tempat bekerja. Dokter bekerja di rumah sakit, guru di sekolah.",
  },
  {
    id: "literasi-4",
    domain: "literasi",
    level: 11,
    prompt: "Bacalah kalimat berikut, lalu pilih kesimpulan yang paling tepat.",
    stimulus:
      '"Rina membawa payung dan sepatu botnya sebelum berangkat ke sekolah."',
    options: [
      "Rina akan berolahraga",
      "Cuaca kemungkinan akan hujan",
      "Rina terlambat ke sekolah",
      "Rina pergi ke pantai",
    ],
    answerIndex: 1,
    rationale:
      "Payung dan sepatu bot menandakan antisipasi hujan. Item ini mengukur pemahaman bacaan inferensial.",
  },

  // ------------------------------------------------------------ NUMERASI
  {
    id: "numerasi-1",
    domain: "numerasi",
    level: 6,
    prompt: "Berapa hasilnya?",
    stimulus: "3 + 4 = ?",
    options: ["6", "7", "8", "9"],
    answerIndex: 1,
    rationale: "Penjumlahan dasar satu digit: 3 + 4 = 7.",
  },
  {
    id: "numerasi-2",
    domain: "numerasi",
    level: 8,
    prompt:
      "Ibu punya 12 permen yang dibagi rata kepada 3 anak. Berapa permen untuk setiap anak?",
    options: ["3 permen", "4 permen", "5 permen", "6 permen"],
    answerIndex: 1,
    rationale: "12 dibagi 3 sama dengan 4.",
  },
  {
    id: "numerasi-3",
    domain: "numerasi",
    level: 10,
    prompt: "Berapa hasilnya?",
    stimulus: "Setengah dari 18",
    options: ["6", "8", "9", "12"],
    answerIndex: 2,
    rationale: "18 dibagi 2 sama dengan 9. Menguji pemahaman konsep pecahan.",
  },
  {
    id: "numerasi-4",
    domain: "numerasi",
    level: 12,
    prompt:
      "Harga 4 buku adalah Rp20.000. Berapa harga 7 buku dengan harga satuan yang sama?",
    options: ["Rp28.000", "Rp30.000", "Rp35.000", "Rp40.000"],
    answerIndex: 2,
    rationale:
      "Satu buku Rp5.000, maka 7 buku Rp35.000. Menguji penalaran proporsional.",
  },

  // -------------------------------------------------------------- MEMORI
  {
    id: "memori-1",
    domain: "memori",
    level: 6,
    prompt: "Perhatikan urutan angka ini. Angka mana yang berada di tengah?",
    stimulus: "5 — 2 — 9",
    options: ["5", "2", "9", "Tidak ada"],
    answerIndex: 1,
    rationale: "Angka di posisi tengah adalah 2.",
  },
  {
    id: "memori-2",
    domain: "memori",
    level: 8,
    prompt: 'Ada berapa huruf "A" pada kata berikut?',
    stimulus: "KACAMATA",
    options: ["2 huruf", "3 huruf", "4 huruf", "5 huruf"],
    answerIndex: 2,
    rationale:
      'K-A-C-A-M-A-T-A berisi 4 huruf "A". Menguji ketelitian dan pemindaian visual.',
  },
  {
    id: "memori-3",
    domain: "memori",
    level: 10,
    prompt: "Sebutkan urutan angka berikut dari belakang ke depan.",
    stimulus: "7 — 1 — 4 — 8",
    options: [
      "7 — 1 — 4 — 8",
      "8 — 4 — 1 — 7",
      "1 — 7 — 8 — 4",
      "4 — 8 — 7 — 1",
    ],
    answerIndex: 1,
    rationale:
      "Urutan terbalik adalah 8-4-1-7. Ini tugas klasik untuk mengukur memori kerja.",
  },
  {
    id: "memori-4",
    domain: "memori",
    level: 12,
    prompt: "Ikuti instruksi bertingkat berikut.",
    stimulus:
      "Mulai dari angka 10. Kurangi 3, lalu kalikan 2, lalu tambahkan 1. Berapa hasilnya?",
    options: ["13", "15", "17", "21"],
    answerIndex: 1,
    rationale:
      "10 - 3 = 7, lalu 7 x 2 = 14, lalu 14 + 1 = 15. Menguji kemampuan menahan instruksi berurutan.",
  },
];

export const TOTAL_QUESTIONS = QUESTIONS.length;
