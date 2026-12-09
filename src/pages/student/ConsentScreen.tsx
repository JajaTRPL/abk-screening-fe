import { useEffect, useState } from "react";
import { primaryButtonClass } from "../../components/layout/SessionShell";
import { CloseIcon } from "../../components/ui/Icons";

interface Props {
  error: string | null;
  onBack: () => void;
  onAgree: () => void;
}

const SECTIONS: { title: string; body: React.ReactNode }[] = [
  {
    title: "1. Tujuan Skrining",
    body: (
      <p>
        Skrining ini bertujuan untuk membantu mengidentifikasi karakteristik, perkembangan, dan kebutuhan anak melalui
        pengamatan orang tua/wali terhadap keseharian anak. Informasi yang diperoleh dapat membantu pihak sekolah
        memahami kondisi dan kebutuhan belajar anak.
      </p>
    ),
  },
  {
    title: "2. Batasan Hasil Skrining",
    body: (
      <p>
        Skrining merupakan proses penjaringan awal dan{" "}
        <strong className="font-semibold text-slate-700">bukan pemeriksaan untuk menetapkan diagnosis</strong>. Hasil
        skrining tidak secara otomatis menunjukkan bahwa anak memiliki kondisi atau gangguan tertentu. Jika diperlukan,
        tindak lanjut dapat berupa pengumpulan informasi tambahan atau evaluasi oleh tenaga profesional yang kompeten.
      </p>
    ),
  },
  {
    title: "3. Penggunaan Data",
    body: (
      <>
        <p>
          Dalam proses skrining, sistem dapat mengumpulkan data identitas anak, informasi orang tua/wali, jawaban
          skrining, serta hasil pengolahan jawaban sesuai pedoman instrumen yang digunakan.
        </p>
        <p className="mt-4">Data tersebut digunakan untuk:</p>
        <ul className="mt-1 list-disc space-y-1 pl-6">
          <li>Melaksanakan dan mengelola proses skrining;</li>
          <li>Menyusun hasil skrining bagi pihak sekolah;</li>
          <li>Menentukan instrumen tindak lanjut yang perlu diisi;</li>
          <li>Menghubungi orang tua/wali terkait tindak lanjut skrining.</li>
        </ul>
      </>
    ),
  },
  {
    title: "4. Kerahasiaan Data",
    body: (
      <p>
        Data hanya dapat diakses oleh pihak sekolah dan petugas yang berwenang. Data tidak akan dibagikan kepada pihak
        lain tanpa persetujuan orang tua/wali, kecuali diwajibkan oleh ketentuan peraturan perundang-undangan.
      </p>
    ),
  },
  {
    title: "5. Pengisian oleh Orang Tua/Wali",
    body: (
      <p>
        Skrining diisi oleh orang tua/wali yang mengenal keseharian anak. Jawablah setiap pertanyaan dengan jujur
        sesuai kondisi anak yang sebenarnya. Tidak ada jawaban benar atau salah, dan Anda dapat meninjau kembali
        jawaban sebelum mengirimkannya.
      </p>
    ),
  },
  {
    title: "6. Hak Orang Tua/Wali",
    body: (
      <p>
        Orang tua/wali berhak menanyakan tujuan, proses, dan hasil skrining kepada pihak sekolah, serta mengajukan
        perbaikan data apabila terdapat kekeliruan.
      </p>
    ),
  },
];

const CONSENTS = [
  {
    key: "ikut",
    title: "Persetujuan Mengikuti Skrining",
    body: "Saya telah membaca dan memahami informasi di atas serta menyetujui anak saya mengikuti proses skrining awal ini.",
  },
  {
    key: "dihubungi",
    title: "Persetujuan untuk Dihubungi",
    body: "Saya memberikan izin kepada guru atau pihak sekolah untuk menghubungi saya melalui nomor WhatsApp yang telah dicantumkan apabila diperlukan pertemuan untuk membahas hasil skrining awal anak.",
  },
] as const;

/** Informasi dan persetujuan sebagai pop-up; kedua persetujuan wajib dicentang. Tombol tutup kembali ke data wali. */
export default function ConsentScreen({ error, onBack, onAgree }: Props) {
  const [agreed, setAgreed] = useState<Record<string, boolean>>({});
  const semua = CONSENTS.every((c) => agreed[c.key]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onBack();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="consent-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl bg-white p-5 shadow-2xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 id="consent-title" className="text-lg font-bold leading-snug text-slate-900 sm:text-xl">
              Informasi dan Persetujuan Skrining
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500 sm:text-sm">
              Sebelum memulai skrining, mohon baca informasi berikut untuk memahami tujuan, penggunaan data, dan proses tindak
              lanjut skrining anak.
            </p>
          </div>
          <button onClick={onBack} aria-label="Tutup" className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-3 text-xs leading-relaxed text-slate-500 sm:mt-5 sm:text-sm" tabIndex={0}>
          {SECTIONS.map((sec) => (
            <section key={sec.title}>
              <h2 className="text-xs font-semibold text-slate-700">{sec.title}</h2>
              <div className="mt-1">{sec.body}</div>
            </section>
          ))}
        </div>

        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 sm:mt-5 sm:pt-5">
          {CONSENTS.map((c) => (
            <label key={c.key} className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={!!agreed[c.key]}
                onChange={(e) => setAgreed((prev) => ({ ...prev, [c.key]: e.target.checked }))}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#3159DB]"
              />
              <span>
                <span className="block text-xs font-semibold text-slate-900 sm:text-sm">{c.title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{c.body}</span>
              </span>
            </label>
          ))}
          <p className="text-xs text-slate-400">Kedua persetujuan wajib diberikan untuk melanjutkan.</p>
        </div>

        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <button type="button" onClick={onAgree} disabled={!semua} className={`${primaryButtonClass} mt-4 w-full sm:mt-5`}>
          Setuju dan Mulai Tes
        </button>
      </div>
    </div>
  );
}
