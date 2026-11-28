import { describe, expect, it } from "vitest";
import { normalisasiKelas, parseTanggal, ringkasanKelas, tingkatDari, validasiImport } from "../src/lib/importSiswa";
import type { KelasDto } from "../src/lib/schoolApi";

const KELAS: KelasDto[] = [
  { id: 1, nama: "5A", tingkat: 5, tahun_ajaran: "2025/2026", jumlah_siswa: 0 },
  { id: 2, nama: "5A", tingkat: 5, tahun_ajaran: "2026/2027", jumlah_siswa: 3 },
  { id: 3, nama: "6A", tingkat: 6, tahun_ajaran: "2026/2027", jumlah_siswa: 1 },
];
const HARI_INI = new Date("2026-11-24T00:00:00Z");
const H = ["Nama Lengkap", "NISN", "Kelas", "Jenis Kelamin", "Tanggal Lahir"];

describe("importSiswa", () => {
  it("menormalisasi nama kelas dan membaca tingkat", () => {
    expect(normalisasiKelas(" Kelas 5 a ")).toBe("5A");
    expect(tingkatDari("6B")).toBe(6);
    expect(tingkatDari("10A")).toBeNull();
    expect(tingkatDari("AB")).toBeNull();
  });

  it("membaca berbagai format tanggal", () => {
    expect(parseTanggal("2015-03-14")).toBe("2015-03-14");
    expect(parseTanggal("14/3/2015")).toBe("2015-03-14");
    expect(parseTanggal("43831")).toBe("2020-01-01");
    expect(parseTanggal("31/02/2015")).toBeNull();
    expect(parseTanggal("kemarin")).toBeNull();
  });

  it("memetakan kelas lama, menandai kelas baru, dan mengumpulkan masalah per baris", () => {
    const rows = validasiImport(
      [
        ["Daftar siswa"],
        H,
        ["Andi Pratama", "0061234561", "kelas 5a", "L", "2015-03-14"],
        ["Budi", "0061234562", "6B", "Perempuan", "14/08/2015"],
        [],
        ["", "12345", "", "Pria", ""],
        ["Citra Dewi", "0061234561", "XYZ", "Wanita", "2030-01-01"],
        ["Dina Rahma", "0099999999", "6A", "?", "2015-01-01"],
      ],
      KELAS,
      new Set(["0099999999"]),
      HARI_INI,
    );

    expect(rows.map((r) => r.baris)).toEqual([3, 4, 6, 7, 8]);
    // Nama kelas sama di dua tahun ajaran → tahun ajaran terbaru.
    expect(rows[0]).toMatchObject({ kelasId: 2, kelasBaru: false, jenisKelamin: "L", masalah: [] });
    expect(rows[1]).toMatchObject({ kelasId: null, kelasBaru: true, kelasNama: "6B", jenisKelamin: "P", tanggalLahir: "2015-08-14", masalah: [] });
    expect(rows[2].masalah).toEqual([
      "Nama siswa kosong",
      "NISN harus terdiri dari 10 digit",
      "Kelas kosong",
      "Tanggal lahir kosong",
    ]);
    expect(rows[3].masalah).toEqual([
      "NISN sama dengan baris 3",
      "Format kelas tidak dikenali, contoh: 5A",
      "Tanggal lahir di masa depan",
    ]);
    expect(rows[4].masalah).toEqual(["NISN sudah terdaftar", "Pilih Laki-laki atau Perempuan"]);
  });

  it("memberi petunjuk bila nol di awal NISN hilang karena format angka", () => {
    const rows = validasiImport([H, ["Gita Maharani", "71234502", "5A", "P", "42401"]], KELAS, new Set(), HARI_INI);
    expect(rows[0].masalah).toEqual(["NISN kurang dari 10 digit; pastikan kolom NISN berformat Teks agar angka nol di awal tidak hilang"]);
    expect(rows[0].tanggalLahir).toBe("2016-02-01");
  });

  it("tanpa baris judul memakai urutan kolom template", () => {
    const rows = validasiImport([["Andi Pratama", "0061234561", "5A", "Laki-laki", "2015-03-14"]], KELAS, new Set(), HARI_INI);
    expect(rows[0]).toMatchObject({ baris: 1, kelasId: 2, masalah: [] });
  });

  it("meringkas baris valid per kelas", () => {
    const rows = validasiImport(
      [H, ["Andi Pratama", "0061234561", "5A", "L", "2015-03-14"], ["Budi Santoso", "0061234562", "6B", "L", "2015-03-14"], ["Eko", "1", "5A", "L", ""]],
      KELAS,
      new Set(),
      HARI_INI,
    );
    expect(ringkasanKelas(rows)).toEqual([
      { nama: "5A", jumlah: 1, baru: false },
      { nama: "6B", jumlah: 1, baru: true },
    ]);
  });
});
