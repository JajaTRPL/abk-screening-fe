import { primaryButtonClass, secondaryButtonClass } from "../../components/layout/SessionShell";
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

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[1fr_230px] lg:py-8">
      <div className="mx-auto w-full min-w-0 max-w-3xl lg:pt-4">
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

        <p className="mt-8 text-center text-xs text-slate-600">{question.kalimat_pengantar ?? petunjuk}</p>
        <h2 className="mx-auto mt-2 max-w-2xl text-center text-xl font-bold leading-snug text-slate-900 sm:text-2xl">{question.teks}</h2>

        <div
          role="radiogroup"
          aria-label={question.teks}
          className={`mx-auto mt-7 grid gap-3 ${
            question.opsi_jawaban.length > 3 ? "sm:grid-cols-3 lg:grid-cols-5" : "max-w-md grid-cols-3"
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
                className={`flex min-h-28 flex-col items-center rounded-xl border px-3 py-4 text-center transition ${
                  selected
                    ? "border-[#3159DB] bg-[#EAF0FE] ring-1 ring-[#3159DB]"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                    selected ? "border-[#3159DB]" : "border-slate-700"
                  }`}
                >
                  {selected && <span className="h-2 w-2 rounded-full bg-[#3159DB]" />}
                </span>
                <span className={`mt-3 text-sm font-semibold leading-tight ${selected ? "text-[#3159DB]" : "text-slate-900"}`}>
                  {opt.teks}
                </span>
                {opt.penjelasan && (
                  <span className={`mt-2 text-[11px] leading-snug ${selected ? "text-[#3159DB]" : "text-slate-500"}`}>
                    {opt.penjelasan}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {saveError && (
          <p role="alert" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-center text-xs text-red-700">
            Jawaban belum tersimpan: {saveError} Silakan pilih ulang jawaban.
          </p>
        )}

        <div className="mt-8 flex items-center justify-between gap-3">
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
            className={`${primaryButtonClass} px-6`}
          >
            {last ? "Selesai" : "Selanjutnya"}
          </button>
        </div>
      </div>

      <QuestionNavigator questions={questions} answers={answers} index={index} onNavigate={onNavigate} />
    </div>
  );
}

function QuestionNavigator({
  questions,
  answers,
  index,
  onNavigate,
}: Pick<Props, "questions" | "answers" | "index" | "onNavigate">) {
  const legend = [
    { label: "Soal saat ini", className: "bg-[#3159DB]" },
    { label: "Dijawab", className: "bg-emerald-100" },
    { label: "Belum dijawab", className: "border border-slate-200 bg-white" },
  ];

  return (
    <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 lg:sticky lg:top-6">
      <h2 className="text-xs text-slate-600">Navigator Soal</h2>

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
        <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-4">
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
    </aside>
  );
}
