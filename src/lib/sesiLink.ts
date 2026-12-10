/**
 * Tautan undangan sesi skrining: `<alamat aplikasi>#/skrining?kode=ABC123`.
 * Dibuka di browser atau diklik dari WhatsApp → orang tua langsung ke konfirmasi sesi tanpa mengetik kode.
 */
export function linkSesi(kode: string) {
  return `${window.location.origin}${window.location.pathname}#/skrining?kode=${encodeURIComponent(kode)}`;
}

/** Kode sesi dari tautan undangan, atau null bila tidak ada / formatnya salah. */
export function kodeDariUrl(): string | null {
  const [path, qs = ""] = window.location.hash.split("?");
  if (path !== "#/skrining") return null;
  const kode = (new URLSearchParams(qs).get("kode") ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return kode.length === 6 ? kode : null;
}

/** Hapus `?kode=` dari alamat setelah dipakai, agar kembali ke halaman kode tidak mengisi otomatis lagi. */
export function hapusKodeDariUrl() {
  if (window.location.hash.startsWith("#/skrining?")) {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#/skrining`);
  }
}
