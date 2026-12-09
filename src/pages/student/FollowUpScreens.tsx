import { SessionCard, primaryButtonClass } from "../../components/layout/SessionShell";
import { ArrowRightIcon, CheckCircleIcon, ClipboardIcon } from "../../components/ui/Icons";
import type { InstrumenLanjutan } from "../../lib/publicApi";

/** Pemberitahuan bahwa pihak sekolah telah menetapkan instrumen lanjutan. */
export function FollowUpReadyScreen({ onOpen }: { onOpen: () => void }) {
  return (
    <SessionCard className="max-w-lg text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#EAF0FE] text-[#3159DB]">
        <ClipboardIcon className="h-8 w-8" />
      </span>
      <h1 className="mt-5 text-2xl font-bold leading-snug text-slate-900 sm:text-xl">Tindak Lanjut Skrining Tersedia</h1>
      <p className="mt-2 text-sm text-slate-500">Pihak sekolah telah menetapkan instrumen skrining lanjutan yang perlu Anda isi.</p>

      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-left">
        <h2 className="text-xs font-semibold text-slate-900">Apa yang perlu dilakukan?</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Silakan periksa daftar instrumen berikut dan kerjakan seluruh instrumen skrining yang ditugaskan untuk mewakili anak Anda.
        </p>
      </div>

      <button type="button" onClick={onOpen} className={`${primaryButtonClass} mt-6 flex w-full items-center justify-center gap-2`}>
        Lihat Daftar Tindak Lanjut Skrining
        <ArrowRightIcon className="hidden h-4 w-4 sm:block" />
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
    <SessionCard className="max-w-lg">
      <h1 className="text-2xl font-bold text-slate-900 sm:text-xl">Tindak Lanjut Skrining</h1>
      <p className="mt-1.5 text-sm text-slate-500">Instrumen lanjutan untuk mewakili anak Anda</p>

      <p className="mt-6 text-xs text-slate-400">Progress Pengisian</p>
      <p className="mt-0.5 text-sm font-semibold text-slate-700">
        {done} dari {instruments.length} instrumen dikerjakan
      </p>
      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-[#3159DB] transition-all duration-300"
          style={{ width: `${instruments.length ? (done / instruments.length) * 100 : 100}%` }}
        />
      </div>

      <ul className="mt-6 space-y-3">
        {instruments.map((ins) => (
          <li
            key={ins.tes_skrining_id}
            className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
          >
            <p className="text-sm font-semibold text-slate-900">{ins.label}</p>
            {ins.status === "selesai" ? (
              <span className="w-full rounded-lg bg-emerald-100 px-4 py-2.5 text-center text-xs font-semibold text-emerald-700 sm:w-fit sm:rounded-full sm:px-3 sm:py-1">
                Selesai
              </span>
            ) : (
              <button
                type="button"
                disabled={ins.status !== "aktif"}
                title={ins.status === "terkunci" ? "Selesaikan instrumen sebelumnya terlebih dahulu" : undefined}
                onClick={() => onStart(ins.tes_skrining_id)}
                className={`${primaryButtonClass} w-full px-4 py-2.5 text-xs sm:w-auto sm:py-2`}
              >
                Mulai Mengerjakan
              </button>
            )}
          </li>
        ))}
      </ul>

      {allDone && (
        <>
          <p className="mt-6 text-center text-xs leading-relaxed text-slate-400">
            Seluruh instrumen skrining lanjutan yang ditugaskan untuk anak Anda telah selesai diisi. Penyelesaian skrining bukan
            merupakan diagnosis. Anda diperkenankan menutup halaman ini.
          </p>
          <button type="button" onClick={onFinish} className={`${primaryButtonClass} mt-4 w-full`}>
            Selesai
          </button>
        </>
      )}
    </SessionCard>
  );
}

/** Konfirmasi setelah satu instrumen lanjutan terkirim. */
export function FollowUpSentScreen({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <SessionCard className="max-w-lg text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <CheckCircleIcon className="h-8 w-8" />
      </span>
      <h1 className="mt-5 text-2xl font-bold leading-snug text-slate-900 sm:text-xl">{label} Berhasil Dikirim</h1>
      <p className="mt-2 text-sm text-slate-500">Jawaban Anda telah berhasil tersimpan.</p>

      <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-left">
        <span className="text-sm font-semibold text-slate-900">{label}</span>
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">Selesai</span>
      </div>

      <p className="mt-5 text-xs leading-relaxed text-slate-400">
        Anda dapat melanjutkan instrumen lainnya melalui halaman Tindak Lanjut Skrining.
      </p>
      <button type="button" onClick={onBack} className={`${primaryButtonClass} mt-4 w-full`}>
        Kembali ke Daftar Tindak Lanjut Skrining
      </button>
    </SessionCard>
  );
}
