/** Ekspor hasil skrining ke CSV di sisi browser; hanya untuk super admin (ekspor PDF/ZIP backend khusus akun sekolah). */
import { TAHAP_LABEL, fetchHasilSesi, type HasilRow, type SchoolAuth } from "./schoolApi";

export function downloadRows(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((line) => line.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  // BOM agar Excel membaca huruf dengan benar.
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Seluruh peserta satu sesi, diambil per 100 baris dari server. */
export async function fetchAllHasil(token: SchoolAuth, sesiId: number) {
  const all: HasilRow[] = [];
  for (let page = 1; ; page++) {
    const res = await fetchHasilSesi(token, sesiId, { page, limit: 100 });
    all.push(...res.items);
    if (page >= res.pagination.totalPages) break;
  }
  return all;
}

// Daftar hasil backend hanya berisi hasil selesai dan tidak memuat NISN/domain terindikasi.
export const HASIL_HEADER = ["Nama Siswa", "Kelas", "Tahap Skrining"];

export function hasilLine(r: HasilRow): string[] {
  return [r.siswa.nama, r.siswa.kelas.nama, TAHAP_LABEL[r.tahap]];
}

/** Rekap peserta dari beberapa sesi sekaligus dalam satu file. */
export async function downloadSessionsCsv(token: SchoolAuth, sesi: { id: number; kode: string; nama: string }[], filename: string) {
  const lines: string[][] = [];
  for (const s of sesi) {
    for (const r of await fetchAllHasil(token, s.id)) lines.push([s.kode, s.nama, ...hasilLine(r)]);
  }
  downloadRows(filename, [["Kode Sesi", "Nama Sesi", ...HASIL_HEADER], ...lines]);
}
