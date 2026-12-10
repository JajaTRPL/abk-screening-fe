import { SessionCard, primaryButtonClass, secondaryButtonClass } from "../../components/layout/SessionShell";
import { WarningIcon } from "../../components/ui/Icons";

interface Props {
  answered: number;
  total: number;
  onReview: () => void;
  onSubmit: () => void;
}

/** Konfirmasi sebelum jawaban dikirim. Jawaban hanya bisa dikirim bila semua soal terjawab. */
export default function SubmitConfirmScreen({ answered, total, onReview, onSubmit }: Props) {
  const complete = answered === total;

  return (
    <SessionCard className="max-w-md text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
        <WarningIcon className="h-8 w-8" />
      </span>
      <h1 className="mt-5 text-xl font-bold text-slate-900">Kirim Jawaban?</h1>
      <p className="mt-2 text-sm text-slate-500">
        {complete
          ? `Anda telah menjawab ${answered} dari ${total} soal.`
          : `Masih ada ${total - answered} soal yang belum dijawab. Lengkapi semua soal sebelum mengirim.`}
      </p>

      <div className="mt-6 flex flex-col items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <span className="text-sm text-slate-600">Pertanyaan Terjawab</span>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            complete ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
          }`}
        >
          {answered} dari {total} Soal
        </span>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button type="button" onClick={onReview} className={`${secondaryButtonClass} w-full sm:w-auto`}>
          Periksa Kembali
        </button>
        <button type="button" disabled={!complete} onClick={onSubmit} className={`${primaryButtonClass} w-full sm:w-auto`}>
          Kirim Jawaban
        </button>
      </div>
    </SessionCard>
  );
}
