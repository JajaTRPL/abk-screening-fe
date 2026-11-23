import { useEffect, useRef, useState } from "react";
import { ChatIcon, CloseIcon, SendIcon } from "../ui/Icons";

interface Message {
  from: "bot" | "user";
  text: string;
}

// Jawaban statis sampai asisten AI terhubung ke backend.
// Setiap jawaban membawa rekomendasi pertanyaan lanjutan.
const ANSWERS: Record<string, { text: string; next: string[] }> = {
  "Memahami Hasil Skrining": {
    text: "Skor total dihitung dari persentase skor soal yang dijawab benar (0–100), lalu dikelompokkan ke kategori hasil sesuai rentang yang diatur super admin, misalnya Hasil Skrining Tipikal, Perlu Pemantauan, atau Perlu Tindak Lanjut. Perhatikan juga skor per kategori untuk melihat area yang paling tertinggal.",
    next: ["Apa yang Perlu Diobservasi?", "Langkah Penanganan Lanjutan"],
  },
  "Apa yang Perlu Diobservasi?": {
    text: [
      "Untuk mengenali karakter anak pada tahap skrining, perhatikan beberapa aspek berikut:",
      "",
      "1. Perilaku sosial: bagaimana anak berinteraksi dengan teman sebaya dan orang dewasa.",
      "2. Respons emosional: cara anak mengekspresikan emosi dalam berbagai situasi.",
      "3. Kemampuan komunikasi: kemampuan verbal dan nonverbal anak.",
      "4. Pola belajar: gaya belajar dan tingkat konsentrasi anak.",
      "5. Kemandirian: sejauh mana anak mampu menyelesaikan tugas secara mandiri.",
    ].join("\n"),
    next: ["Detail Indikator Perilaku", "Cara Mengisi Form Observasi", "Contoh Kasus Skrining"],
  },
  "Langkah Penanganan Lanjutan": {
    text: "Untuk siswa dengan kategori Perlu Tindak Lanjut: diskusikan hasil dengan wali kelas dan guru pendamping khusus, sampaikan kepada orang tua dengan bahasa yang tidak memberi label, lalu rujuk ke psikolog untuk asesmen lengkap. Hasil skrining bukan diagnosis.",
    next: ["Contoh Kasus Skrining", "Memahami Hasil Skrining"],
  },
  "Detail Indikator Perilaku": {
    text: "Beberapa indikator yang sering dicatat guru: sulit fokus lebih dari 10 menit, sering tertinggal instruksi, kesulitan membaca atau berhitung dibanding teman sekelas, serta menarik diri dari kegiatan kelompok. Catat frekuensi dan situasinya, bukan hanya kesan umum.",
    next: ["Cara Mengisi Form Observasi", "Langkah Penanganan Lanjutan"],
  },
  "Cara Mengisi Form Observasi": {
    text: "Isi form observasi berdasarkan kejadian nyata yang Anda lihat: tuliskan tanggal, situasi, perilaku yang muncul, dan respons anak. Hindari kesimpulan seperti \"anak malas\"; tulis yang terlihat, misalnya \"berhenti mengerjakan setelah 5 menit\".",
    next: ["Detail Indikator Perilaku", "Contoh Kasus Skrining"],
  },
  "Contoh Kasus Skrining": {
    text: "Contoh: siswa kelas 5 memperoleh skor total 64 (Perlu Tindak Lanjut) dengan skor numerasi jauh di bawah kategori lain. Guru lalu mengamati kesulitan berhitung di kelas, berdiskusi dengan orang tua, dan merujuk ke psikolog untuk memastikan kemungkinan kesulitan belajar spesifik.",
    next: ["Langkah Penanganan Lanjutan", "Memahami Hasil Skrining"],
  },
  "Tanya Pertanyaan Lain": {
    text: "Silakan ketik pertanyaan Anda di kolom di bawah.",
    next: [],
  },
};

const FIRST_SUGGESTIONS = [
  "Memahami Hasil Skrining",
  "Apa yang Perlu Diobservasi?",
  "Langkah Penanganan Lanjutan",
  "Tanya Pertanyaan Lain",
];

const FALLBACK = {
  text: "Terima kasih atas pertanyaannya. Asisten AI belum terhubung ke server, jadi jawaban lengkap akan tersedia setelah backend siap.",
  next: ["Memahami Hasil Skrining", "Apa yang Perlu Diobservasi?"],
};

const GREETING =
  "Halo! Saya AI Asisten. Bagaimana saya bisa membantu Anda hari ini dalam memproses atau memahami hasil skrining siswa?";

export default function ChatbotPanel() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { from: "bot", text: GREETING },
  ]);
  const [draft, setDraft] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>(FIRST_SUGGESTIONS);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, open]);

  function ask(text: string) {
    const answer = ANSWERS[text] ?? FALLBACK;
    setMessages((m) => [
      ...m,
      { from: "user", text },
      { from: "bot", text: answer.text },
    ]);
    setSuggestions(answer.next);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    ask(text);
    setDraft("");
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed right-5 bottom-5 z-30 inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg transition hover:bg-slate-800"
      >
        <ChatIcon />
        Tanya AI Asisten
      </button>
    );
  }

  return (
    <div className="fixed right-4 bottom-4 left-4 z-30 flex max-h-[80vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:left-auto sm:w-96">
      <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded bg-brand-500">
            <ChatIcon className="h-3.5 w-3.5" />
          </span>
          AI Asisten Skrining
        </span>
        <button
          onClick={() => setOpen(false)}
          aria-label="Tutup"
          className="rounded p-1 text-white/70 hover:bg-white/10 hover:text-white"
        >
          <CloseIcon />
        </button>
      </div>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((m, i) =>
          m.from === "bot" ? (
            <div key={i} className="flex gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[10px] font-bold text-brand-600">
                AI
              </span>
              <p className="whitespace-pre-line rounded-xl rounded-tl-sm bg-slate-100 px-3 py-2 text-sm text-slate-700">
                {m.text}
              </p>
            </div>
          ) : (
            <p
              key={i}
              className="ml-auto max-w-[85%] rounded-xl rounded-tr-sm bg-brand-500 px-3 py-2 text-sm text-white"
            >
              {m.text}
            </p>
          ),
        )}

        {suggestions.length > 0 && (
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
              Rekomendasi pertanyaan
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-600 transition hover:bg-brand-100"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={submit}
        className="flex items-center gap-2 border-t border-slate-100 p-3"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ketik pertanyaan Anda di sini..."
          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
        />
        <button
          type="submit"
          aria-label="Kirim"
          className="rounded-lg bg-brand-500 p-2 text-white transition hover:bg-brand-600"
        >
          <SendIcon />
        </button>
      </form>
    </div>
  );
}
