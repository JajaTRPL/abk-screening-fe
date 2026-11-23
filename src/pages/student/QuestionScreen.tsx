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
  const answered = questions.filter((q) => answers[q.id] !== undefined).length;
  const last = index + 1 === total;

  return (
    <div className="mx-auto grid w-full max-w-[1600px] flex-1 gap-8 px-4 py-8 sm:px-12 lg:grid-cols-[1fr_300px] lg:py-10">
      <div className="min-w-0 lg:px-8 lg:pt-6">
        <div className="flex items-center justify-between gap-4 text-slate-600 sm:text-lg">
          <span className="font-medium">{title}</span>
          <span className="font-medium">
            {index + 1} dari {total} pertanyaan
          </span>
        </div>
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-50">
          <div
            className="h-full rounded-full bg-brand-500 transition-all duration-300"
            style={{ width: `${(answered / total) * 100}%` }}
          />
        </div>

        <p className="mt-12 text-center text-slate-700">{question.kalimat_pengantar ?? petunjuk}</p>
        <h2 className="mt-4 text-center text-2xl font-bold leading-snug text-slate-900 sm:text-3xl">{question.teks}</h2>

        <div
          role="radiogroup"
          aria-label={question.teks}
          className={`mt-10 grid gap-4 sm:gap-5 ${question.opsi_jawaban.length > 3 ? "sm:grid-cols-3 lg:grid-cols-5" : "sm:grid-cols-3"}`}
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
                className={`flex min-h-36 flex-col items-center rounded-xl border px-4 py-6 text-center transition ${
                  selected
                    ? "border-2 border-brand-500 bg-brand-50"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                    selected ? "border-brand-500" : "border-slate-800"
                  }`}
                >
                  {selected && <span className="h-3 w-3 rounded-full bg-brand-500" />}
                </span>
                <span className={`mt-4 text-lg font-semibold leading-tight ${selected ? "text-brand-600" : "text-slate-900"}`}>
                  {opt.teks}
                </span>
                {opt.penjelasan && (
                  <span className={`mt-3 text-xs leading-snug ${selected ? "text-brand-600" : "text-slate-500"}`}>
                    {opt.penjelasan}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {saveError && (
          <p role="alert" className="mt-8 rounded-lg bg-red-50 px-4 py-3 text-center text-sm text-red-700">
            Jawaban belum tersimpan: {saveError} Silakan pilih ulang jawaban.
          </p>
        )}

        <div className="mt-14 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onNavigate(index - 1)}
            className={`${secondaryButtonClass} px-7 disabled:cursor-not-allowed disabled:opacity-40`}
          >
            Sebelumnya
          </button>
          <button
            type="button"
            onClick={() => (last ? onFinish() : onNavigate(index + 1))}
            className={`${primaryButtonClass} px-8`}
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
    { label: "Soal saat ini", className: "bg-brand-500" },
    { label: "Dijawab", className: "bg-emerald-100" },
    { label: "Belum dijawab", className: "border border-slate-200 bg-white" },
  ];

  return (
    <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-6">
      <h2 className="text-slate-700">Navigator Soal</h2>

      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <h3 className="font-semibold text-slate-900">Status Soal</h3>
        <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
          {legend.map((l) => (
            <li key={l.label} className="flex items-center gap-3">
              <span className={`h-5 w-5 rounded ${l.className}`} />
              {l.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <h3 className="font-semibold text-slate-900">Daftar Soal</h3>
        <div className="mt-4 grid grid-cols-5 gap-2.5 sm:grid-cols-8 lg:grid-cols-4">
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
                className={`flex h-12 items-center justify-center rounded-lg text-sm font-medium transition ${
                  current
                    ? "bg-brand-500 text-white"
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
