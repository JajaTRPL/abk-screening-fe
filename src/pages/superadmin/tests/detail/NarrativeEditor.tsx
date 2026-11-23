import { useState } from "react";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Field, inputClass } from "../../../../components/ui/Form";
import { errorMessage } from "../../../../lib/api";

interface Props {
  /** Id unik untuk label form. */
  id: string;
  deskripsi: string | null;
  rekomendasi: string | null;
  onSave: (deskripsi: string, rekomendasi: string) => Promise<void>;
}

/** Tampilan baca + edit (deskripsi & rekomendasi) yang menyimpan lewat API. */
export default function NarrativeEditor({ id, deskripsi, rekomendasi, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const [d, setD] = useState(deskripsi ?? "");
  const [r, setR] = useState(rekomendasi ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function start() {
    setD(deskripsi ?? "");
    setR(rekomendasi ?? "");
    setError(null);
    setEditing(true);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await onSave(d.trim(), r.trim());
      setEditing(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex justify-end">
        {editing ? (
          <div className="flex gap-2">
            <button
              onClick={() => setEditing(false)}
              disabled={saving}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="rounded-lg bg-brand-500 px-3 py-1 text-xs font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        ) : (
          <button onClick={start} className="text-sm font-medium text-brand-500 hover:underline">
            Edit
          </button>
        )}
      </div>

      {error && <ErrorBanner className="mt-2" message={error} />}

      {editing ? (
        <div className="mt-3 space-y-4">
          <Field label="Deskripsi" htmlFor={`desk-${id}`}>
            <textarea id={`desk-${id}`} rows={3} value={d} onChange={(e) => setD(e.target.value)} className={`${inputClass} resize-y`} />
          </Field>
          <Field label="Rekomendasi" htmlFor={`rek-${id}`}>
            <textarea id={`rek-${id}`} rows={2} value={r} onChange={(e) => setR(e.target.value)} className={`${inputClass} resize-y`} />
          </Field>
        </div>
      ) : (
        <dl className="mt-3 space-y-3 text-sm">
          <div>
            <dt className="text-xs text-slate-400">Deskripsi</dt>
            <dd className="mt-0.5 text-slate-700">{deskripsi || <em className="text-slate-400">Belum diisi</em>}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Rekomendasi</dt>
            <dd className="mt-0.5 text-slate-700">{rekomendasi || <em className="text-slate-400">Belum diisi</em>}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}
