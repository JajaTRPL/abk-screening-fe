import { useState } from "react";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Field, inputClass } from "../../../../components/ui/Form";
import Modal from "../../../../components/ui/Modal";
import { errorMessage } from "../../../../lib/api";
import { notifyCorner as toast } from "../../../../lib/notify";
import { useBlurred } from "../../../../lib/useBlurred";
import { createRange, updateRange, type ScoreRangeDto } from "../../../../lib/testsApi";
import { SelectBox } from "./DomainScoring";

interface Props {
  token: string;
  testId: number;
  /** null = tambah rentang baru. */
  range: ScoreRangeDto | null;
  /** Rentang lain di tes yang sama, untuk cek tumpang tindih. */
  others: ScoreRangeDto[];
  /** Satuan hasil (mis. "T-Score"), hanya ditampilkan. */
  keluaran: string;
  onClose: () => void;
  onSaved: () => void;
  /** Hanya saat edit: buka konfirmasi hapus rentang. */
  onDelete?: () => void;
}

/** Cek rentang: min ≤ max dan tidak tumpang tindih; batas atas kosong = tanpa batas. */
function validateRange(min: string, max: string, others: ScoreRangeDto[]): string | null {
  if (min.trim() === "") return "Isi nilai minimum.";
  const lo = Number(min);
  const hi = max.trim() === "" ? Infinity : Number(max);
  if (Number.isNaN(lo) || Number.isNaN(hi)) return "Nilai harus berupa angka.";
  if (lo < 0 || hi < 0) return "Nilai tidak boleh negatif.";
  if (lo > hi) return "Nilai minimum tidak boleh lebih besar dari maksimum.";
  const clash = others.find((o) => Math.max(lo, o.skor_min) <= Math.min(hi, o.skor_max ?? Infinity));
  return clash ? `Bertabrakan dengan rentang ${clash.rentang_label} (${clash.kategori}).` : null;
}

/** Kategori hasil T-Score (PROMIS) yang umum dipakai instrumen Level 2. */
const KATEGORI = ["Tidak ada hingga ringan", "Ringan", "Sedang", "Parah"];

export default function RangeFormModal({ token, testId, range, others, keluaran, onClose, onSaved, onDelete }: Props) {
  const isNew = range === null;
  const [min, setMin] = useState(range ? String(range.skor_min) : "");
  const [max, setMax] = useState(range?.skor_max != null ? String(range.skor_max) : "");
  const [kategori, setKategori] = useState(range?.kategori ?? "");
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const rangeError = validateRange(min, max, others);
  const labelError = kategori.trim() === "" ? "Pilih kategori hasil." : null;
  const blurred = useBlurred();
  // Saat edit, simpan aktif hanya bila ada perubahan.
  const berubah =
    isNew ||
    kategori.trim() !== range.kategori ||
    Number(min) !== range.skor_min ||
    (max.trim() === "" ? null : Number(max)) !== (range.skor_max ?? null);
  const canSave = !rangeError && !labelError && berubah && !saving;
  const showRange = touched || blurred.seen("rg-min") || blurred.seen("rg-max");
  const options = range && !KATEGORI.includes(range.kategori) ? [range.kategori, ...KATEGORI] : KATEGORI;
  const readOnly = `${inputClass.replace("bg-white", "bg-slate-100").replace("text-slate-900", "text-slate-700")} cursor-not-allowed`;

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
      toast.success(isNew ? "Rentang penilaian berhasil ditambahkan" : "Perubahan rentang penilaian berhasil disimpan");
      onSaved();
    } catch (err) {
      setServerError(errorMessage(err));
      toast.error(
        isNew ? "Rentang penilaian gagal ditambahkan. Periksa kembali data yang dimasukkan" : "Perubahan rentang penilaian gagal disimpan. Periksa kembali data yang dimasukkan",
        errorMessage(err),
      );
      setSaving(false);
    }
  }

  return (
    <Modal title={isNew ? "Tambah Rentang Domain" : "Edit Rentang Domain"} onClose={onClose}>
      <form onSubmit={submit} noValidate onBlurCapture={blurred.onBlurCapture} className="space-y-4">
        <Field label="Keluaran" htmlFor="rg-keluaran">
          <input id="rg-keluaran" value={keluaran} disabled className={readOnly} />
        </Field>
        <div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nilai Minimum" htmlFor="rg-min" required>
              <input id="rg-min" type="number" min={0} step="0.1" value={min} onChange={(e) => setMin(e.target.value)} placeholder="Masukkan nilai" className={inputClass} />
            </Field>
            <Field label="Nilai Maksimum" htmlFor="rg-max">
              <input id="rg-max" type="number" min={0} step="0.1" value={max} onChange={(e) => setMax(e.target.value)} placeholder="Masukkan nilai" className={inputClass} />
            </Field>
          </div>
          <p className={`mt-1.5 text-xs ${showRange && rangeError ? "text-red-600" : "text-slate-400"}`}>
            {showRange && rangeError ? rangeError : "Kosongkan nilai maksimum untuk rentang terbuka (mis. ≥ 70)."}
          </p>
        </div>
        <Field label="Kategori Hasil" htmlFor="rg-label" required error={touched || blurred.seen("rg-label") ? labelError : null}>
          <SelectBox id="rg-label" value={kategori} onChange={(e) => setKategori(e.target.value)}>
            <option value="" disabled>
              Pilih kategori hasil
            </option>
            {options.map((k) => (
              <option key={k} value={k} className="text-slate-900">
                {k}
              </option>
            ))}
          </SelectBox>
        </Field>
        {serverError && <ErrorBanner message={serverError} />}
        <div className="flex items-center gap-3 pt-2">
          {!isNew && onDelete && (
            <button type="button" onClick={onDelete} className="text-sm font-medium text-red-600 hover:underline">
              Hapus Rentang
            </button>
          )}
          <div className="ml-auto flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!canSave}
              className="rounded-lg bg-[#3159DB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
