/**
 * Alamat sekolah: backend menyimpan provinsi, kabupaten_kota, dan kecamatan terpisah (kolom Farhan),
 * tetapi kolom `alamat` (maks. 255 karakter) tetap berisi gabungan dengan format tetap
 * "Jl. Kenanga No. 12, Kec. Gondokusuman, Kota Yogyakarta, DI Yogyakarta" dan dipecah kembali saat diedit.
 */

export const PROVINSI = [
  "Aceh",
  "Sumatera Utara",
  "Sumatera Barat",
  "Riau",
  "Kepulauan Riau",
  "Jambi",
  "Bengkulu",
  "Sumatera Selatan",
  "Kepulauan Bangka Belitung",
  "Lampung",
  "Banten",
  "DKI Jakarta",
  "Jawa Barat",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Nusa Tenggara Barat",
  "Nusa Tenggara Timur",
  "Kalimantan Barat",
  "Kalimantan Tengah",
  "Kalimantan Selatan",
  "Kalimantan Timur",
  "Kalimantan Utara",
  "Sulawesi Utara",
  "Gorontalo",
  "Sulawesi Tengah",
  "Sulawesi Barat",
  "Sulawesi Selatan",
  "Sulawesi Tenggara",
  "Maluku",
  "Maluku Utara",
  "Papua",
  "Papua Barat",
  "Papua Barat Daya",
  "Papua Tengah",
  "Papua Pegunungan",
  "Papua Selatan",
];

export interface AlamatParts {
  jalan: string;
  kecamatan: string;
  kota: string;
  provinsi: string;
}

export const ALAMAT_MAX = 255;

const KEC_RE = /^(.*), Kec\. ([^,]+), ([^,]+), ([^,]+)$/;

export function gabungAlamat(p: AlamatParts) {
  return `${p.jalan.trim()}, Kec. ${p.kecamatan.trim()}, ${p.kota.trim()}, ${p.provinsi.trim()}`;
}

/** Kebalikan gabungAlamat; alamat lama yang tidak berformat ini dimasukkan utuh ke kolom jalan. */
export function pecahAlamat(alamat: string | null | undefined): AlamatParts {
  const s = (alamat ?? "").trim();
  const m = KEC_RE.exec(s);
  if (!m) return { jalan: s, kecamatan: "", kota: "", provinsi: "" };
  return { jalan: m[1], kecamatan: m[2], kota: m[3], provinsi: m[4] };
}

/** Ringkasan untuk tabel, mis. "Gondokusuman, Yogyakarta"; alamat tanpa format ditampilkan apa adanya. */
export function ringkasAlamat(alamat: string | null | undefined) {
  const p = pecahAlamat(alamat);
  if (!p.kecamatan) return p.jalan || "–";
  return `${p.kecamatan}, ${p.kota.replace(/^(Kota|Kabupaten|Kab\.)\s+/i, "")}`;
}

/** Kabupaten/kota → daftar kecamatan untuk satu provinsi (data Kepmendagri, lihat wilayah-data/). */
export type DataWilayah = Record<string, string[]>;

const FILE_WILAYAH = import.meta.glob<DataWilayah>("./wilayah-data/*.json", { import: "default" });

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Memuat kabupaten/kota dan kecamatan satu provinsi; file per provinsi dimuat saat dibutuhkan. */
export async function muatWilayah(provinsi: string): Promise<DataWilayah> {
  const load = FILE_WILAYAH[`./wilayah-data/${slug(provinsi)}.json`];
  return load ? load() : {};
}
