import { SessionCard, primaryButtonClass } from "../../components/layout/SessionShell";
import { ArrowRightIcon, ClipboardIcon } from "../../components/ui/Icons";
import type { InstrumenLanjutan } from "../../lib/publicApi";

/** Pemberitahuan bahwa pihak sekolah telah menetapkan instrumen lanjutan. */
export function FollowUpReadyScreen({ onOpen }: { onOpen: () => void }) {
  return (
    <SessionCard className="max-w-3xl text-center">
      <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-brand-100 text-brand-600 sm:h-28 sm:w-28">
        <ClipboardIcon className="h-12 w-12" />
      </span>
      <h1 className="mt-8 text-2xl font-bold text-slate-900 sm:text-4xl">Tindak Lanjut Skrining Tersedia</h1>
      <p className="mt-4 text-slate-500 sm:text-lg">
        Berdasarkan jawaban skrining awal, ada bagian lanjutan yang perlu Anda isi.
      </p>

      <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50 px-6 py-6 text-left sm:px-8">
        <h2 className="font-semibold text-slate-900">Apa yang perlu dilakukan?</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-500">
          Kerjakan setiap bagian lanjutan secara berurutan. Jawaban tersimpan otomatis setiap kali Anda memilih.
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
  instruments: InstrumenLanjutan[];
  onStart: (tesId: number) => void;
  onFinish: () => void;
}

/** Daftar bagian lanjutan yang dikerjakan berurutan; hanya satu yang terbuka sekaligus. */
export function FollowUpListScreen({ instruments, onStart, onFinish }: ListProps) {
  const done = instruments.filter((i) => i.status === "selesai").length;
  const allDone = done === instruments.length;

  return (
    <SessionCard className="max-w-3xl">
      <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Tindak Lanjut Skrining</h1>
      <p className="mt-4 text-slate-500 sm:text-lg">Bagian lanjutan yang perlu diisi untuk anak Anda</p>

      <p className="mt-10 text-sm text-slate-500">Progress Pengisian</p>
      <p className="mt-2 text-lg font-semibold text-slate-600">
        {done} dari {instruments.length} bagian dikerjakan
      </p>
      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-50">
        <div
          className="h-full rounded-full bg-brand-500 transition-all duration-300"
          style={{ width: `${instruments.length ? (done / instruments.length) * 100 : 100}%` }}
        />
      </div>

      <ul className="mt-10 space-y-6">
        {instruments.map((ins) => (
          <li
            key={ins.tes_skrining_id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-6 py-7 sm:px-8"
          >
            <p className="font-semibold text-slate-900">{ins.label}</p>
            {ins.status === "selesai" ? (
              <span className="rounded-full bg-emerald-100 px-6 py-2 font-semibold text-emerald-700">Selesai</span>
            ) : (
              <button
                type="button"
                disabled={ins.status !== "aktif"}
                onClick={() => onStart(ins.tes_skrining_id)}
                className={`${primaryButtonClass} disabled:bg-slate-300 disabled:text-slate-500`}
              >
                Mulai Mengerjakan
              </button>
            )}
          </li>
        ))}
      </ul>

      {allDone && (
        <button type="button" onClick={onFinish} className={`${primaryButtonClass} mt-10 w-full py-4`}>
          Selesai
        </button>
      )}
    </SessionCard>
  );
}
