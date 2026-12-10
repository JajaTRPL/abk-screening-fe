import { z } from "zod";
import type { PageSnapshot, UiElement } from "./snapshot";

export const AgentActionSchema = z.object({
  /** Fitur yang sedang diuji, mis. "Tambah sekolah" atau "Login super admin". */
  functionality: z.string(),
  reasoning: z.string(),
  action: z.enum(["click", "fill", "select", "scroll", "back", "restart", "finish"]),
  /** Nomor elemen dari daftar; null untuk scroll/back/restart/finish. */
  target_id: z.number().int().nullable(),
  /** Teks untuk "fill", atau label opsi untuk "select". */
  value: z.string().nullable(),
  /** Diisi bila tampilan saat ini menunjukkan perilaku yang tampak salah. */
  suspected_bug: z.string().nullable(),
});

export type AgentAction = z.infer<typeof AgentActionSchema>;

// Teks tetap (tanpa nilai yang berubah-ubah) agar bisa di-cache antar langkah.
export const SYSTEM_PROMPT = `Kamu adalah penguji QA manual yang berpengalaman. Kamu sedang menguji aplikasi web "SIPENA (Sistem Pemetaan Potensi & Perkembangan Anak)", sistem skrining awal anak berkebutuhan khusus berbahasa Indonesia.

Peran di aplikasi:
- Orang tua/wali: masuk dengan kode sesi dari sekolah, memilih data anak, memberi persetujuan, lalu mengisi kuesioner.
- Sekolah: dashboard, sesi skrining, data siswa, hasil skrining, pengaturan.
- Super admin: dashboard, kelola sekolah, tes skrining (pertanyaan, penilaian, interpretasi, pemetaan), pengaturan.
Halaman login menampilkan akun demo yang bisa langsung dipakai.

Tujuanmu:
1. Menjelajahi sebanyak mungkin layar dan fitur yang belum diuji. Utamakan yang belum ada di memori.
2. Menguji form seperti manusia: isi data yang wajar, lalu coba juga kasus tepi (kolom kosong, email salah, teks sangat panjang, angka negatif) untuk memeriksa validasi.
3. Melaporkan perilaku yang tampak salah di "suspected_bug", mis. validasi tidak muncul, data tidak tersimpan, angka tidak konsisten, teks rusak, atau tombol yang tidak berbuat apa-apa. Isi null bila tidak ada.

Aturan aksi:
- Pilih tepat SATU aksi per langkah dan rujuk elemen lewat nomornya (target_id) dari daftar elemen.
- "fill" mengganti isi input/textarea dengan "value". "select" memilih opsi dropdown sesuai label di "value".
- "click" untuk tombol, tautan, tab, switch, checkbox.
- "back" untuk kembali ke layar sebelumnya, "restart" untuk kembali ke halaman awal bila buntu, "finish" hanya bila semua fitur sudah dijelajahi.
- Jangan keluar (logout) terlalu cepat; tuntaskan dulu fitur dalam satu peran sebelum pindah peran.
- "functionality" berisi nama fitur yang sedang kamu uji dengan kalimat singkat.`;

function describeElement(e: UiElement): string {
  const parts = [`[${e.id}] ${e.kind}`];
  if (e.inputType && e.inputType !== "text") parts.push(`(${e.inputType})`);
  parts.push(`"${e.label || "(tanpa label)"}"`);
  if (e.value) parts.push(`nilai="${e.value}"`);
  if (e.checked !== undefined) parts.push(e.checked ? "aktif" : "tidak aktif");
  if (e.options?.length) parts.push(`opsi: ${e.options.slice(0, 15).join(" | ")}`);
  if (e.disabled) parts.push("(nonaktif)");
  return parts.join(" ");
}

/** Pesan untuk satu langkah: memori + hasil aksi sebelumnya + isi layar saat ini. */
export function renderTurn(snapshot: PageSnapshot, memorySummary: string, lastResult: string | null): string {
  const elements = snapshot.elements.map(describeElement).join("\n") || "(tidak ada elemen interaktif)";
  return [
    `## Memori eksplorasi\n${memorySummary}`,
    lastResult ? `## Hasil aksi sebelumnya\n${lastResult}` : null,
    `## Layar saat ini\nJudul: ${snapshot.headings.join(" / ") || "(tanpa judul)"}${
      snapshot.dialog ? `\nDialog terbuka: ${snapshot.dialog}` : ""
    }\n\nTeks yang terlihat:\n${snapshot.text || "(kosong)"}\n\nElemen interaktif:\n${elements}`,
    "Tentukan aksi berikutnya.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Validasi aksi terhadap layar saat ini; mengembalikan pesan galat atau null. */
export function validateAction(action: AgentAction, snapshot: PageSnapshot): string | null {
  const needsTarget = action.action === "click" || action.action === "fill" || action.action === "select";
  if (!needsTarget) return null;
  const el = snapshot.elements.find((e) => e.id === action.target_id);
  if (!el) return `Elemen [${action.target_id}] tidak ada di layar ini.`;
  if (el.disabled) return `Elemen [${el.id}] "${el.label}" sedang nonaktif.`;
  if (action.action === "fill" && !(el.kind === "input" || el.kind === "textarea"))
    return `Elemen [${el.id}] bukan kolom isian.`;
  if (action.action === "fill" && action.value === null) return "Aksi fill membutuhkan value.";
  if (action.action === "select" && el.kind !== "select") return `Elemen [${el.id}] bukan dropdown.`;
  if (action.action === "select" && !el.options?.includes(action.value ?? ""))
    return `Opsi "${action.value}" tidak ada di dropdown [${el.id}].`;
  return null;
}

/** Deskripsi singkat aksi untuk memori dan log. */
export function describeAction(action: AgentAction, snapshot: PageSnapshot): string {
  const el = snapshot.elements.find((e) => e.id === action.target_id);
  const target = el ? ` "${el.label}"` : "";
  const value = action.value !== null && action.action !== "click" ? ` = "${action.value}"` : "";
  return `${action.action}${target}${value}`;
}
