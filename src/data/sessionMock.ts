// Data dummy sesi skrining sekolah selama backend belum tersedia.
import { INSTRUMENT_NAME, simulateFollowUp, simulateParentAnswers } from "../lib/dsm";
import type { ScreeningSession, SessionStudent } from "../lib/session";

const NAMES = [
  "Andi Pratama", "Budi Santoso", "Citra Dewi", "Dewi Rahmawati", "Eko Saputra",
  "Fajar Nugroho", "Gita Permata", "Hana Putri", "Indra Wijaya", "Joko Susilo",
  "Kartika Sari", "Lukman Hakim", "Maya Anggraini", "Nanda Prakoso", "Oki Setiawan",
  "Putri Ayu", "Rizky Ramadhan", "Salsa Nabila", "Tegar Firmansyah", "Umi Kalsum",
  "Vina Oktaviani", "Wahyu Hidayat", "Yusuf Maulana", "Zahra Aminah", "Arif Budiman",
  "Bella Safitri", "Dimas Aditya", "Farah Diba", "Galih Purnomo", "Siti Aulia",
];

/** Angka acak yang selalu sama setiap dijalankan, supaya data demo stabil. */
function seededRandom(seed: number) {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const SESSIONS: [kode: string, grade: number, tahun: number, bulan: number, day: number, peserta: number][] = [
  ["ABC123", 5, 2026, 8, 24, 20],
  ["XYZ789", 6, 2026, 8, 23, 15],
  ["DEF456", 4, 2026, 8, 20, 22],
  ["GHI012", 3, 2026, 8, 19, 22],
  ["JKL345", 2, 2026, 8, 18, 22],
  ["MNO678", 1, 2026, 8, 17, 18],
  ["PQR901", 6, 2025, 8, 16, 24],
  ["STU234", 5, 2025, 8, 15, 21],
  ["VWX567", 4, 2025, 8, 12, 16],
  ["YZA890", 3, 2025, 8, 11, 20],
];

export function seedSessions(): ScreeningSession[] {
  return SESSIONS.map(([kode, grade, tahun, bulan, day, peserta], si) => {
    const rand = seededRandom(si + 7);
    // Sesi pertama sedang berjalan: 3 siswa pertama sudah selesai, sisanya masih mengerjakan.
    const running = si === 0;
    const students: SessionStudent[] = Array.from({ length: peserta }, (_, i) => {
      const done = !running || i < 3;
      const answers = done ? simulateParentAnswers(rand) : {};
      return {
        id: `${kode}-s${i + 1}`,
        nama: NAMES[(i + si * 3) % NAMES.length],
        kelas: `${grade}${i % 3 === 2 ? "B" : "A"}`,
        status: done ? "selesai" : "mengerjakan",
        answers,
        followUp: done ? simulateFollowUp(answers, rand) : undefined,
        simulated: true,
      };
    });
    return {
      id: `ses-${kode}`,
      kode,
      nama: `Skrining Kelas ${grade} TA ${tahun}/${tahun + 1}`,
      instrumen: INSTRUMENT_NAME,
      tanggal: new Date(tahun, bulan, day),
      status: running ? "berjalan" : "selesai",
      students,
    };
  });
}
