import { useState } from "react";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Field, FormActions, inputClass } from "../../../../components/ui/Form";
import Modal from "../../../../components/ui/Modal";
import { errorMessage } from "../../../../lib/api";
import { createRange, updateRange, type ScoreRangeDto } from "../../../../lib/testsApi";

interface Props {
  token: string;
  testId: number;
  /** null = tambah rentang baru. */
  range: ScoreRangeDto | null;
  /** Rentang lain di tes yang sama, untuk cek tumpang tindih. */
  others: ScoreRangeDto[];
  onClose: () => void;
  onSaved: () => void;
}

/** Cek rentang: min ≤ max dan tidak tumpang tindih; batas atas kosong = tanpa batas. */
function validateRange(min: string, max: string, others: ScoreRangeDto[]): string | null {
  if (min.trim() === "") return "Isi skor minimum.";
  const lo = Number(min);
  const hi = max.trim() === "" ? Infinity : Number(max);
  if (Number.isNaN(lo) || Number.isNaN(hi)) return "Skor harus berupa angka.";
  if (lo < 0 || hi < 0) return "Skor tidak boleh negatif.";
  if (lo > hi) return "Skor minimum tidak boleh lebih besar dari maksimum.";
  const clash = others.find((o) => Math.max(lo, o.skor_min) <= Math.min(hi, o.skor_max ?? Infinity));
  return clash ? `Bertabrakan dengan rentang ${clash.rentang_label} (${clash.kategori}).` : null;
}

export default function RangeFormModal({ token, testId, range, others, onClose, onSaved }: Props) {
  const isNew = range === null;
  const [min, setMin] = useState(range ? String(range.skor_min) : "");
  const [max, setMax] = useState(range?.skor_max != null ? String(range.skor_max) : "");
  const [kategori, setKategori] = useState(range?.kategori ?? "");
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const rangeError = validateRange(min, max, others);
  const labelError = kategori.trim().length < 3 ? "Kategori hasil minimal 3 karakter." : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setServerError(null);
    if (rangeError || labelError || saving) return;
    setSaving(true);
    const input = { kategori: kategori.trim(), skor_min: Number(min), skor_max: max.trim() === "" ? null : Number(max) };
    try {
      if (range) await updateRange(token, testId, range.id, input);
      else await createRange(token, testId, input);
      onSaved();
    } catch (err) {
      setServerError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={isNew ? "Tambah Rentang" : "Edit Rentang Skor"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Rentang Skor" required error={touched ? rangeError : null} hint="Kosongkan skor maksimum untuk rentang terbuka (≥ minimum).">
          <div className="flex items-center gap-2">
            <input type="number" min={0} value={min} onChange={(e) => setMin(e.target.value)} placeholder="Min" aria-label="Skor minimum" className={inputClass} />
            <span className="text-slate-400">–</span>
            <input type="number" min={0} value={max} onChange={(e) => setMax(e.target.value)} placeholder="Maks" aria-label="Skor maksimum" className={inputClass} />
          </div>
        </Field>
        <Field label="Kategori Hasil" htmlFor="rg-label" required error={touched ? labelError : null}>
          <input id="rg-label" value={kategori} maxLength={100} onChange={(e) => setKategori(e.target.value)} placeholder="Contoh: Ringan" className={inputClass} />
        </Field>
        {isNew && <p className="text-xs text-slate-400">Deskripsi dan rekomendasi dapat diisi di tab Interpretasi.</p>}
        {serverError && <ErrorBanner message={serverError} />}
        <FormActions onCancel={onClose} disabled={saving} submitLabel={saving ? "Menyimpan..." : isNew ? "Simpan" : "Simpan Perubahan"} />
      </form>
    </Modal>
  );
}
