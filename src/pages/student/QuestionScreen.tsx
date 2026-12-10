import { useEffect, useState } from "react";
import { primaryButtonClass, secondaryButtonClass } from "../../components/layout/SessionShell";
import { CloseIcon } from "../../components/ui/Icons";
import type { Pertanyaan } from "../../lib/publicApi";

interface Props {
  /** Judul bagian, mis. "Skrining Awal" atau "Bagian lanjutan 1". */
  title: string;
  /** Petunjuk umum instrumen; dipakai bila butir tidak punya kalimat pengantar sendiri. */
  petunjuk: string;
  questions: Pertanyaan[];
  /** pertanyaan_id → opsi_jawaban_id */
  answers: Record<number, number>;
  index: number;
  /** Pesan bila autosave jawaban terakhir gagal. */
  saveError?: string | null;
  onAnswer: (questionId: number, optionId: number) => void;
  onNavigate: (index: number) => void;
  /** Dipanggil saat menekan tombol lanjut di soal terakhir. */
  onFinish: () => void;
}

/** Soal skala untuk orang tua/wali, bebas maju-mundur dengan navigator soal. */
export default function QuestionScreen({ title, petunjuk, questions, answers, index, saveError, onAnswer, onNavigate, onFinish }: Props) {
  const question = questions[index];
  const total = questions.length;
  const last = index + 1 === total;
  // Soal terakhir baru bisa diselesaikan setelah dijawab; soal lain boleh dilewati dulu.
  const currentAnswered = answers[question.id] !== undefined;
  // Di bawah lg, navigator soal tampil sebagai pop-up dari bawah layar.
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 sm:px-8 lg:grid lg:grid-cols-[1fr_230px] lg:py-8">
      <div className="mx-auto flex w-full min-w-0 max-w-3xl flex-1 flex-col lg:pt-4">
        <div className="flex items-center justify-between gap-4 text-xs font-medium text-slate-600">
          <span>{title}</span>
          <span>
            {index + 1} dari {total} pertanyaan
          </span>
        </div>
        {/* Progres mengikuti posisi soal saat ini. */}
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-[#3159DB] transition-all duration-300" style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>

        <p className="mt-6 text-center text-xs text-slate-600 sm:mt-8">{question.kalimat_pengantar ?? petunjuk}</p>
        <h2 className="mx-auto mt-2 max-w-2xl text-center text-2xl font-bold leading-snug text-slate-900">{question.teks}</h2>

        <div
          role="radiogroup"
          aria-label={question.teks}
          className={`mx-auto mt-6 grid w-full gap-3 sm:mt-7 ${
            question.opsi_jawaban.length > 3 ? "sm:grid-cols-3 lg:grid-cols-5" : "sm:max-w-md sm:grid-cols-3"
          }`}
        >
          {question.opsi_jawaban.map((opt) => {
            const selected = answers[question.id] === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onAnswer(question.id, opt.id)}
                className={`flex items-start gap-3 rounded-xl border px-4 py-3.5 text-left transition sm:min-h-28 sm:flex-col sm:items-center sm:gap-0 sm:px-3 sm:py-4 sm:text-center ${
                  selected
                    ? "border-[#3159DB] bg-[#EAF0FE] ring-1 ring-[#3159DB]"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 sm:mt-0 ${
                    selected ? "border-[#3159DB]" : "border-slate-700"
                  }`}
                >
                  {selected && <span className="h-2 w-2 rounded-full bg-[#3159DB]" />}
                </span>
                <span className="flex min-w-0 flex-col sm:items-center">
                  <span className={`text-sm font-semibold leading-tight sm:mt-3 ${selected ? "text-[#3159DB]" : "text-slate-900"}`}>
                    {opt.teks}
                  </span>
                  {opt.penjelasan && (
                    <span className={`mt-1 text-[11px] leading-snug sm:mt-2 ${selected ? "text-[#3159DB]" : "text-slate-500"}`}>
                      {opt.penjelasan}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {saveError && (
          <p role="alert" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-center text-xs text-red-700">
            Jawaban belum tersimpan: {saveError} Silakan pilih ulang jawaban.
          </p>
        )}

        <div className="sticky bottom-0 -mx-4 mt-auto bg-white sm:mt-0 px-4 pb-4 pt-6 sm:static sm:mx-0 sm:px-0 sm:pb-8 sm:pt-8 lg:pb-0">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="text-xs font-medium text-[#3159DB] hover:underline lg:hidden"
          >
            Navigasi Soal ({index + 1}/{total})
          </button>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:flex sm:items-center sm:justify-between lg:mt-0">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onNavigate(index - 1)}
              className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={last && !currentAnswered}
              onClick={() => (last ? onFinish() : onNavigate(index + 1))}
              className={`${primaryButtonClass} sm:px-6`}
            >
              {last ? "Selesai" : "Selanjutnya"}
            </button>
          </div>
        </div>
      </div>

      <aside className="hidden h-fit rounded-2xl border border-slate-200 bg-white p-4 lg:sticky lg:top-6 lg:block">
        <h2 className="text-xs text-slate-600">Navigator Soal</h2>
        <NavigatorBody questions={questions} answers={answers} index={index} onNavigate={onNavigate} gridClass="grid-cols-4" />
      </aside>

      {sheetOpen && (
        <NavigatorSheet
          questions={questions}
          answers={answers}
          index={index}
          onClose={() => setSheetOpen(false)}
          onNavigate={(i) => {
            onNavigate(i);
            setSheetOpen(false);
          }}
        />
      )}
    </div>
  );
}

type NavProps = Pick<Props, "questions" | "answers" | "index" | "onNavigate">;

/** Pop-up navigator soal dari bawah layar (HP dan tablet). Memilih nomor langsung pindah lalu menutup. */
function NavigatorSheet({ onClose, ...nav }: NavProps & { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-end bg-slate-900/40 lg:hidden" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="nav-sheet-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-white px-4 pb-6 pt-3 shadow-2xl"
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-slate-300" aria-hidden="true" />
        <div className="mt-3 flex items-center justify-between">
          <h2 id="nav-sheet-title" className="text-sm font-medium text-slate-700">
            Navigator Soal
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <NavigatorBody {...nav} gridClass="grid-cols-6 sm:grid-cols-10" />
      </div>
    </div>
  );
}

function NavigatorBody({ questions, answers, index, onNavigate, gridClass }: NavProps & { gridClass: string }) {
  const legend = [
    { label: "Soal saat ini", className: "bg-[#3159DB]" },
    { label: "Dijawab", className: "bg-emerald-100" },
    { label: "Belum dijawab", className: "border border-slate-200 bg-white" },
  ];

  return (
    <>
      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <h3 className="text-xs font-semibold text-slate-900">Status Soal</h3>
        <ul className="mt-2 space-y-1.5 text-[11px] text-slate-600">
          {legend.map((l) => (
            <li key={l.label} className="flex items-center gap-2">
              <span className={`h-3.5 w-3.5 rounded ${l.className}`} />
              {l.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <h3 className="text-xs font-semibold text-slate-900">Daftar Soal</h3>
        <div className={`mt-3 grid gap-2 ${gridClass}`}>
          {questions.map((q, i) => {
            const current = i === index;
            const done = answers[q.id] !== undefined;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onNavigate(i)}
                aria-label={`Soal ${i + 1}${done ? ", sudah dijawab" : ""}`}
                aria-current={current ? "step" : undefined}
                className={`flex h-9 items-center justify-center rounded-md text-xs font-medium transition ${
                  current
                    ? "bg-[#3159DB] text-white"
                    : done
                      ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
