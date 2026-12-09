import { useState } from "react";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { ChevronDownIcon } from "../../../../components/ui/Icons";
import Modal from "../../../../components/ui/Modal";
import { errorMessage } from "../../../../lib/api";
import { notifyCorner as toast } from "../../../../lib/notify";
import { fetchQuestions, saveQuestionOrder, type QuestionDto } from "../../../../lib/testsApi";
import { useApi } from "../../../../lib/useApi";

interface Props {
  token: string;
  testId: number;
  onClose: () => void;
  onSaved: () => void;
}

/** Backend membatasi 100 baris per halaman; ambil semua halaman agar urutan disimpan utuh. */
async function fetchSemuaPertanyaan(token: string, testId: number, signal: AbortSignal) {
  const semua: QuestionDto[] = [];
  for (let page = 1; ; page++) {
    const res = await fetchQuestions(token, testId, { page, limit: 100 }, signal);
    semua.push(...res.items);
    if (page >= res.pagination.totalPages || res.items.length === 0) break;
  }
  return semua.sort((a, b) => a.nomor_urut - b.nomor_urut);
}

/** Atur nomor urut seluruh pertanyaan tes dengan tombol naik/turun, lalu simpan sekaligus. */
export default function QuestionOrderModal({ token, testId, onClose, onSaved }: Props) {
  const req = useApi((signal) => fetchSemuaPertanyaan(token, testId, signal), [token, testId]);
  const [order, setOrder] = useState<QuestionDto[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const list = order ?? req.data ?? [];
  const changed = order !== null && order.some((q, i) => q.id !== req.data?.[i]?.id);

  function move(i: number, delta: number) {
    const j = i + delta;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await saveQuestionOrder(token, testId, list.map((q) => q.id));
      toast.success("Urutan pertanyaan berhasil diperbarui");
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  const arrow = "rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <Modal title="Atur Urutan Pertanyaan" description="Urutan ini dipakai saat orang tua/wali mengisi tes." onClose={onClose}>
      {req.error ? (
        <ErrorBanner message={req.error} onRetry={req.reload} />
      ) : req.loading && !req.data ? (
        <p className="text-sm text-slate-500">Memuat pertanyaan...</p>
      ) : list.length === 0 ? (
        <p className="text-sm text-slate-500">Belum ada pertanyaan.</p>
      ) : (
        <ol className="max-h-[55vh] space-y-1.5 overflow-y-auto pr-1">
          {list.map((q, i) => (
            <li key={q.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2">
              <span className="w-6 shrink-0 text-center text-xs font-semibold text-slate-500">{i + 1}</span>
              <span className={`min-w-0 flex-1 truncate text-xs ${q.aktif ? "text-slate-800" : "text-slate-400"}`} title={q.teks}>
                {q.teks}
              </span>
              <button type="button" className={arrow} disabled={i === 0 || saving} onClick={() => move(i, -1)} aria-label={`Naikkan pertanyaan ${i + 1}`}>
                <ChevronDownIcon className="h-4 w-4 rotate-180" />
              </button>
              <button
                type="button"
                className={arrow}
                disabled={i === list.length - 1 || saving}
                onClick={() => move(i, 1)}
                aria-label={`Turunkan pertanyaan ${i + 1}`}
              >
                <ChevronDownIcon className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ol>
      )}

      {error && <ErrorBanner className="mt-3" message={error} />}

      <div className="mt-5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={() => void save()}
          disabled={!changed || saving}
          className="rounded-lg bg-[#3159DB] py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : "Simpan Urutan"}
        </button>
      </div>
    </Modal>
  );
}
