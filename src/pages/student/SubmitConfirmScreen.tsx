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
    <SessionCard className="max-w-2xl text-center">
      <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-amber-100 text-amber-600 sm:h-28 sm:w-28">
        <WarningIcon className="h-12 w-12" />
      </span>
      <h1 className="mt-8 text-2xl font-bold text-slate-900 sm:text-3xl">Kirim Jawaban?</h1>
      <p className="mt-4 text-slate-500">
        {complete
          ? `Anda telah menjawab ${answered} dari ${total} soal.`
          : `Masih ada ${total - answered} soal yang belum dijawab. Lengkapi semua soal sebelum mengirim.`}
      </p>

      <div className="mt-10 flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-6 py-5 text-left">
        <span className="text-slate-600">Pertanyaan Terjawab</span>
        <span
          className={`rounded-full px-4 py-1.5 font-semibold ${
            complete ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
          }`}
        >
          {answered} dari {total} Soal
        </span>
      </div>

      <div className="mt-12 flex items-center justify-between gap-3">
        <button type="button" onClick={onReview} className={secondaryButtonClass}>
          Periksa Kembali
        </button>
        <button type="button" disabled={!complete} onClick={onSubmit} className={`${primaryButtonClass} px-8`}>
          Kirim Jawaban
        </button>
      </div>
    </SessionCard>
  );
}
