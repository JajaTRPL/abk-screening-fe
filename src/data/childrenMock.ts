// Data dummy daftar siswa sekolah selama backend belum tersedia.
import type { Child, JenisKelamin } from "../lib/session";

const NAMES: [nama: string, jk: JenisKelamin][] = [
  ["Ahmad Fauzan", "L"], ["Aisyah Putri", "P"], ["Bagas Pratama", "L"], ["Citra Lestari", "P"],
  ["Dimas Aditya", "L"], ["Dewi Rahmawati", "P"], ["Eko Saputra", "L"], ["Farah Diba", "P"],
  ["Fajar Nugroho", "L"], ["Gita Permata", "P"], ["Hana Putri", "P"], ["Indra Wijaya", "L"],
  ["Kartika Sari", "P"], ["Lukman Hakim", "L"], ["Maya Anggraini", "P"], ["Nanda Prakoso", "L"],
  ["Putri Ayu", "P"], ["Rizky Ramadhan", "L"], ["Salsa Nabila", "P"], ["Tegar Firmansyah", "L"],
  ["Umi Kalsum", "P"], ["Vina Oktaviani", "P"], ["Wahyu Hidayat", "L"], ["Yusuf Maulana", "L"],
  ["Zahra Aminah", "P"], ["Arif Budiman", "L"], ["Bella Safitri", "P"], ["Galih Purnomo", "L"],
];

const CLASSES: [kelas: string, jumlah: number][] = [
  ["5A", 20],
  ["5B", 18],
  ["6A", 22],
];

/**
 * Siswa per rombel. "Ahmad Fauzan" sengaja ada di 5A dan 5B supaya
 * orang tua perlu memilih kelas yang tepat.
 */
export const SEED_ROSTER: Child[] = CLASSES.flatMap(([kelas, jumlah], ci) =>
  Array.from({ length: jumlah }, (_, i) => {
    const [nama, jenisKelamin] =
      i === 0 && ci < 2 ? NAMES[0] : NAMES[1 + ((i + ci * 9) % (NAMES.length - 1))];
    const urut = ci * 100 + i;
    return {
      id: `anak-${kelas}-${i + 1}`,
      nama,
      nisn: String(12345678 + urut * 7919).padStart(10, "0"),
      kelas,
      jenisKelamin,
    };
  }),
);
