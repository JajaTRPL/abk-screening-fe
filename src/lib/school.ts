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
