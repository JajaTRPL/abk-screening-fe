/**
 * Validasi baris impor siswa dari Excel/CSV sebelum dikirim ke backend.
 * Fungsi murni (tanpa panggilan API) agar mudah diuji.
 */
import type { JenisKelamin, KelasDto } from "./schoolApi";
import { excelSerialToIso } from "./xlsx";

export const TEMPLATE_HEADER = ["Nama Lengkap", "NISN", "Kelas", "Jenis Kelamin"];
export const TEMPLATE_CONTOH = [
  ["Andi Pratama", "0061234561", "5A", "Laki-laki"],
  ["Citra Dewi", "0061234563", "5A", "Perempuan"],
];

export interface ImportRow {
  /** Nomor baris di file (1 = baris pertama). */
  baris: number;
  nama: string;
  nisn: string;
  kelasNama: string;
  jenisKelamin: JenisKelamin | null;
  jenisKelaminTeks: string;
  /** Opsional: dibaca bila file lama masih punya kolom Tanggal Lahir. */
  tanggalLahir: string | null;
  /** Kelas yang sudah ada; null bila kelas baru akan dibuat. */
  kelasId: number | null;
  /** Kunci kelas ternormalisasi, mis. "5A". */
  kelasKey: string;
  kelasBaru: boolean;
  masalah: string[];
}

/** "Kelas 5 a" → "5A". */
export function normalisasiKelas(v: string) {
  return v.trim().replace(/^kelas\s*/i, "").replace(/\s+/g, "").toUpperCase();
}

/** Tingkat 1–6 dari angka di awal nama kelas, mis. "5A" → 5. */
export function tingkatDari(kelasKey: string): number | null {
  const m = /^([1-6])(?!\d)/.exec(kelasKey);
  return m ? Number(m[1]) : null;
}

function parseJenisKelamin(v: string): JenisKelamin | null {
  const s = v.trim().toLowerCase().replace(/[\s-]+/g, "");
  if (["l", "lakilaki", "laki", "pria"].includes(s)) return "L";
  if (["p", "perempuan", "wanita"].includes(s)) return "P";
  return null;
}

function validIso(y: number, m: number, d: number) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** "2015-03-14", "14/03/2015", "14-3-2015", atau nomor seri Excel → "YYYY-MM-DD". */
export function parseTanggal(v: string): string | null {
  const s = v.trim();
  let y: number, m: number, d: number;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  if (iso) [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (dmy) [y, m, d] = [Number(dmy[3]), Number(dmy[2]), Number(dmy[1])];
  else if (/^\d{4,5}(\.0+)?$/.test(s)) return excelSerialToIso(Number(s));
  else return null;
  if (!validIso(y, m, d)) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Pemetaan kolom dari baris judul; tanpa judul dipakai urutan template. */
function petaKolom(header: string[] | null) {
  const urutan = { nama: 0, nisn: 1, kelas: 2, jk: 3, tgl: 4 };
  if (!header) return urutan;
  const cari = (re: RegExp, cadangan: number) => {
    const i = header.findIndex((h) => re.test(h.trim().toLowerCase()));
    return i >= 0 ? i : cadangan;
  };
  return {
    nama: cari(/^nama/, urutan.nama),
    nisn: cari(/nisn/, urutan.nisn),
    kelas: cari(/^kelas/, urutan.kelas),
    jk: cari(/jenis|kelamin|^jk$/, urutan.jk),
    // Kolom tanggal lahir opsional; bila file berjudul tidak memilikinya, tidak dibaca.
    tgl: cari(/tanggal|lahir/, -1),
  };
}

/**
 * Ubah baris mentah file menjadi baris impor tervalidasi.
 * @param kelasAda kelas sekolah saat ini; nama yang sama di beberapa tahun ajaran → tahun ajaran terbaru.
 * @param nisnTerdaftar NISN yang sudah terdaftar di sekolah ini.
 */
export function validasiImport(raw: string[][], kelasAda: KelasDto[], nisnTerdaftar: Set<string>, hariIni = new Date()): ImportRow[] {
  const headerIdx = raw.findIndex((r) => r.some((c) => /nisn/i.test(c)));
  const kol = petaKolom(headerIdx >= 0 ? raw[headerIdx] : null);
  const mulai = headerIdx >= 0 ? headerIdx + 1 : 0;

  const kelasMap = new Map<string, KelasDto>();
  for (const k of [...kelasAda].sort((a, b) => a.tahun_ajaran.localeCompare(b.tahun_ajaran))) {
    kelasMap.set(normalisasiKelas(k.nama), k);
  }

  const today = hariIni.toISOString().slice(0, 10);
  const nisnDilihat = new Map<string, number>();
  const hasil: ImportRow[] = [];

  for (let i = mulai; i < raw.length; i++) {
    const r = raw[i] ?? [];
    const sel = (j: number) => String(r[j] ?? "").trim();
    if (r.every((c) => String(c ?? "").trim() === "")) continue;

    const nama = sel(kol.nama);
    const nisn = sel(kol.nisn).replace(/\s+/g, "");
    const kelasNama = sel(kol.kelas);
    const jkTeks = sel(kol.jk);
    const tglTeks = sel(kol.tgl);
    const masalah: string[] = [];

    if (!nama) masalah.push("Nama siswa kosong");
    else if (nama.length < 3) masalah.push("Nama siswa minimal 3 karakter");

    if (/^\d{1,9}$/.test(nisn) && nisn.length >= 7)
      masalah.push("NISN kurang dari 10 digit; pastikan kolom NISN berformat Teks agar angka nol di awal tidak hilang");
    else if (!/^\d{10}$/.test(nisn)) masalah.push("NISN harus terdiri dari 10 digit");
    else if (nisnTerdaftar.has(nisn)) masalah.push("NISN sudah terdaftar");
    else if (nisnDilihat.has(nisn)) masalah.push(`NISN sama dengan baris ${nisnDilihat.get(nisn)}`);
    if (/^\d{10}$/.test(nisn) && !nisnDilihat.has(nisn)) nisnDilihat.set(nisn, i + 1);

    const kelasKey = normalisasiKelas(kelasNama);
    const ada = kelasMap.get(kelasKey);
    if (!kelasNama) masalah.push("Kelas kosong");
    else if (!ada && (kelasKey.length > 20 || tingkatDari(kelasKey) === null)) masalah.push("Format kelas tidak dikenali, contoh: 5A");

    const jenisKelamin = parseJenisKelamin(jkTeks);
    if (!jenisKelamin) masalah.push("Pilih Laki-laki atau Perempuan");

    const tanggalLahir = tglTeks ? parseTanggal(tglTeks) : null;
    if (tglTeks && !tanggalLahir) masalah.push("Tanggal lahir tidak valid");
    else if (tanggalLahir && tanggalLahir > today) masalah.push("Tanggal lahir di masa depan");

    hasil.push({
      baris: i + 1,
      nama,
      nisn,
      kelasNama: ada?.nama ?? kelasKey,
      jenisKelamin,
      jenisKelaminTeks: jkTeks,
      tanggalLahir,
      kelasId: ada?.id ?? null,
      kelasKey,
      kelasBaru: !!kelasNama && !ada,
      masalah,
    });
  }
  return hasil;
}

/** Ringkasan per kelas untuk dialog konfirmasi, hanya dari baris valid. */
export function ringkasanKelas(rows: ImportRow[]) {
  const map = new Map<string, { nama: string; jumlah: number; baru: boolean }>();
  for (const r of rows) {
    if (r.masalah.length) continue;
    const cur = map.get(r.kelasKey) ?? { nama: r.kelasNama, jumlah: 0, baru: r.kelasBaru };
    cur.jumlah++;
    map.set(r.kelasKey, cur);
  }
  return [...map.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id", { numeric: true }));
}
