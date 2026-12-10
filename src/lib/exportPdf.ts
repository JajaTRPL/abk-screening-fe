/**
 * Ekspor laporan hasil skrining dari backend (Fagan, pdfmake): PDF satu anak, ZIP berisi PDF per anak
 * (semua atau yang dicentang di satu sesi), dan ZIP berisi PDF per sesi (beberapa sesi). Khusus akun sekolah.
 */
import { API_URL, ApiError } from "./auth";

/** Batas jumlah sesi per ekspor dari backend. */
export const MAKS_SESI_EKSPOR = 10;

/** Nama file disusun di sini karena header Content-Disposition tidak dibuka lewat CORS. */
async function unduh(token: string, path: string, namaFile: string, body?: unknown) {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { Authorization: `Bearer ${token}`, ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server. Pastikan backend sudah berjalan.", 0);
  }
  if (!res.ok) {
    let pesan = "Ekspor hasil skrining gagal.";
    try {
      pesan = (await res.json()).message || pesan;
    } catch {
      // Bukan JSON; pakai pesan default.
    }
    throw new ApiError(pesan, res.status);
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = namaFile;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Nama siswa untuk nama file, sama dengan backend: huruf/angka/tanda hubung. */
const slug = (t: string) =>
  t
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "siswa";

/** PDF laporan satu anak. */
export function eksporHasilPdf(token: string, hasilId: number, kodeSesi: string, namaSiswa: string) {
  return unduh(token, `/sekolah/hasil/${hasilId}/ekspor`, `hasil-${kodeSesi}-${slug(namaSiswa)}.pdf`);
}

/** ZIP berisi satu PDF per anak; tanpa `hasilIds` = semua hasil selesai di sesi. */
export function eksporSesiZip(token: string, sesiId: number, kodeSesi: string, hasilIds?: number[]) {
  return unduh(token, `/sekolah/sesi/${sesiId}/hasil/ekspor`, `hasil-sesi-${kodeSesi}.zip`, hasilIds?.length ? { hasil_ids: hasilIds } : {});
}

/** ZIP berisi satu PDF per sesi (1–10 sesi). */
export function eksporBanyakSesiZip(token: string, sesiIds: number[]) {
  return unduh(token, `/sekolah/sesi/ekspor`, `hasil-skrining-${new Date().toISOString().slice(0, 10)}.zip`, { sesi_ids: sesiIds });
}
