export type Jenjang = "SD" | "SMP" | "SMA";

export interface School {
  nama: string;
  /** Nomor Pokok Sekolah Nasional. */
  npsn: string;
  alamat: string;
  kota: string;
  email: string;
}

export function jenjangFor(grade: number): Jenjang {
  if (grade <= 6) return "SD";
  if (grade <= 9) return "SMP";
  return "SMA";
}

const DATE_FMT = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatTanggal(d: Date): string {
  return DATE_FMT.format(d);
}

/** Inisial untuk avatar sekolah, mis. "SDN Sukamaju 01" → "SS". */
export function schoolInitials(nama: string) {
  return nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

const LONG_DATE = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" });
const DATE_TIME = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** "24 November 2026" dari Date atau string ISO. */
export function formatTanggalPanjang(d: Date | string) {
  return LONG_DATE.format(new Date(d));
}

/**
 * Tanggal pelaksanaan sesi ("YYYY-MM-DD" atau ISO) sebagai tanggal lokal, supaya tidak
 * bergeser sehari di zona waktu perangkat yang berbeda.
 */
export function tanggalSesi(s: string): Date {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** "24 Nov 2026, 07.00" dari Date atau string ISO (zona waktu perangkat). */
export function formatWaktu(d: Date | string) {
  return DATE_TIME.format(new Date(d));
}

/** Nilai untuk <input type="datetime-local"> dalam waktu lokal, mis. "2026-11-24T07:00". */
export function toDateTimeInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Judul dan pesan modal "Akhiri Sesi". Bila masih ada orang tua/wali yang mengerjakan, modal
 * menegaskannya supaya sekolah tidak mengakhiri sesi tanpa sadar.
 * @param belum jumlah peserta yang belum menyelesaikan skrining (diambil ulang saat tombol diklik)
 * @param penutup kalimat penutup khusus tiap layar
 */
export function konfirmasiAkhiriSesi(belum: number, penutup: string) {
  if (belum > 0) {
    return {
      title: "Masih ada yang mengerjakan",
      message: `${belum} orang tua/wali masih mengerjakan skrining. Apakah Anda yakin ingin mengakhiri sesi?

Peserta yang sedang mengerjakan tetap dapat menyelesaikan pengisiannya, tetapi orang tua/wali baru tidak dapat bergabung. ${penutup}`,
    };
  }
  return {
    title: "Akhiri sesi skrining?",
    message: `Orang tua/wali baru tidak dapat bergabung setelah sesi diakhiri. ${penutup}`,
  };
}
