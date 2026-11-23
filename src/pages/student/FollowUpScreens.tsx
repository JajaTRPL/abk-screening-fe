import { SessionCard, primaryButtonClass } from "../../components/layout/SessionShell";
import { ArrowRightIcon, ClipboardIcon } from "../../components/ui/Icons";
import type { FollowUpInstrument } from "../../data/parentScreening";

/** Pemberitahuan bahwa pihak sekolah telah menetapkan instrumen lanjutan. */
export function FollowUpReadyScreen({ onOpen }: { onOpen: () => void }) {
  return (
    <SessionCard className="max-w-3xl text-center">
      <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-brand-100 text-brand-600 sm:h-28 sm:w-28">
        <ClipboardIcon className="h-12 w-12" />
      </span>
      <h1 className="mt-8 text-2xl font-bold text-slate-900 sm:text-4xl">Tindak Lanjut Skrining Tersedia</h1>
      <p className="mt-4 text-slate-500 sm:text-lg">
        Pihak sekolah telah menetapkan instrumen skrining lanjutan yang perlu Anda isi.
      </p>

      <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50 px-6 py-6 text-left sm:px-8">
        <h2 className="font-semibold text-slate-900">Apa yang perlu dilakukan?</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-500">
          Silakan periksa daftar instrumen berikut dan kerjakan seluruh instrumen yang ditugaskan untuk anak Anda.
        </p>
      </div>

      <button type="button" onClick={onOpen} className={`${primaryButtonClass} mt-12 flex w-full items-center justify-center gap-3 py-4`}>
        Lihat Tindak Lanjut Skrining
        <ArrowRightIcon className="h-5 w-5" />
      </button>
    </SessionCard>
  );
}

interface ListProps {
  instruments: FollowUpInstrument[];
  doneIds: string[];
  onStart: (instrumentId: string) => void;
  onFinish: () => void;
}

/** Daftar instrumen lanjutan yang dikerjakan berurutan. */
export function FollowUpListScreen({ instruments, doneIds, onStart, onFinish }: ListProps) {
  const done = instruments.filter((i) => doneIds.includes(i.id)).length;
  const nextId = instruments.find((i) => !doneIds.includes(i.id))?.id;

  return (
    <SessionCard className="max-w-3xl">
      <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Tindak Lanjut Skrining</h1>
      <p className="mt-4 text-slate-500 sm:text-lg">Instrumen lanjutan yang perlu diisi untuk anak Anda</p>

      <p className="mt-10 text-sm text-slate-500">Progress Pengisian</p>
      <p className="mt-2 text-lg font-semibold text-slate-600">
        {done} dari {instruments.length} instrumen dikerjakan
      </p>
      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-50">
        <div className="h-full rounded-full bg-brand-500 transition-all duration-300" style={{ width: `${(done / instruments.length) * 100}%` }} />
      </div>

      <ul className="mt-10 space-y-6">
        {instruments.map((ins) => {
          const finished = doneIds.includes(ins.id);
          return (
            <li
              key={ins.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-6 py-7 sm:px-8"
            >
              <div>
                <p className="font-semibold text-slate-900">{ins.nama}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {ins.deskripsi} · {ins.questions.length} pertanyaan
                </p>
              </div>
              {finished ? (
                <span className="rounded-full bg-emerald-100 px-6 py-2 font-semibold text-emerald-700">Selesai</span>
              ) : (
                <button
                  type="button"
                  disabled={ins.id !== nextId}
                  onClick={() => onStart(ins.id)}
                  className={`${primaryButtonClass} disabled:bg-slate-300 disabled:text-slate-500`}
                >
                  Mulai Mengerjakan
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {!nextId && (
        <button type="button" onClick={onFinish} className={`${primaryButtonClass} mt-10 w-full py-4`}>
          Selesai
        </button>
      )}
    </SessionCard>
  );
}
