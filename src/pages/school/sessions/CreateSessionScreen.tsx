import { useState } from "react";
import { Card } from "../../../components/ui/Form";
import { ClipboardIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import { errorMessage } from "../../../lib/api";
import { createSesi, fetchTesPilihan } from "../../../lib/schoolApi";
import { useApi } from "../../../lib/useApi";
import { useBlurred } from "../../../lib/useBlurred";

interface Props {
  token: string;
  onCancel: () => void;
  /** `message` = pesan sukses dari backend, ditampilkan di halaman pantau. */
  onCreated: (sessionId: number, message: string) => void;
}

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#3159DB] focus:bg-white focus:ring-4 focus:ring-[#3159DB]/15";

export default function CreateSessionScreen({ token, onCancel, onCreated }: Props) {
  const [nama, setNama] = useState("");
  const [pilihanTes, setTesId] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const tes = useApi((signal) => fetchTesPilihan(token, signal), [token]);
  const daftarTes = tes.data ?? [];
  // Bila hanya ada satu tes Level 1 aktif, langsung dipakai tanpa perlu dipilih.
  const tesId = pilihanTes ?? (daftarTes.length === 1 ? daftarTes[0].id : null);

  const errors = {
    nama: nama.trim().length < 3 ? "Nama sesi minimal 3 karakter." : null,
    tes: tesId === null ? "Tes skrining wajib dipilih." : null,
  };
  const blurred = useBlurred();
  const valid = !errors.nama && !errors.tes;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.nama || errors.tes || tesId === null) return;
    setSaving(true);
    setServerError(null);
    try {
      const res = await createSesi(token, { nama: nama.trim(), tes_skrining_id: tesId });
      onCreated(res.data.id, res.message);
    } catch (err) {
      setServerError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate onBlurCapture={blurred.onBlurCapture}>
      <PageHeader title="Buat Sesi Skrining" subtitle="Lengkapi rincian detail sesi untuk siswa Anda." />

      <Card className="mt-6 max-w-2xl space-y-5 p-5 sm:p-6">
        <h2 className="text-sm font-bold text-slate-900">Detail Informasi Sesi</h2>

        <div>
          <label htmlFor="ses-tes" className="text-xs font-semibold text-slate-600">
            Tes Skrining Awal
          </label>
          <div className="relative mt-2">
            <ClipboardIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <select
              id="ses-tes"
              value={tesId ?? ""}
              onChange={(e) => setTesId(e.target.value ? Number(e.target.value) : null)}
              disabled={tes.loading || daftarTes.length === 0}
              className={`${inputClass} pl-9`}
            >
              <option value="">{tes.loading ? "Memuat tes..." : "Pilih tes skrining"}</option>
              {daftarTes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.jenjang ? `${t.nama} (${t.jenjang})` : t.nama}
                </option>
              ))}
            </select>
          </div>
          {tes.error ? (
            <p className="mt-1.5 text-xs text-red-600">{tes.error}</p>
          ) : !tes.loading && daftarTes.length === 0 ? (
            <p className="mt-1.5 text-xs text-red-600">Belum ada tes skrining awal yang aktif. Hubungi Super Admin.</p>
          ) : (touched || blurred.seen("ses-tes")) && errors.tes ? (
            <p className="mt-1.5 text-xs text-red-600">{errors.tes}</p>
          ) : (
            <p className="mt-1.5 text-xs text-slate-400">Tes tidak dapat diganti setelah sesi dibuat.</p>
          )}
        </div>

        <div>
          <label htmlFor="ses-nama" className="text-xs font-semibold text-slate-600">
            Nama Sesi Skrining
          </label>
          <input
            id="ses-nama"
            value={nama}
            maxLength={150}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Skrining Kelas 5 TA 2026/2027"
            className={`${inputClass} mt-2`}
          />
          {(touched || blurred.seen("ses-nama")) && errors.nama ? (
            <p className="mt-1.5 text-xs text-red-600">{errors.nama}</p>
          ) : (
            <p className="mt-1.5 text-xs text-slate-400">Contoh: Skrining Semester Ganjil TA 2026/2027</p>
          )}
        </div>

        <p className="rounded-lg bg-[#EAF0FE] px-3 py-2.5 text-xs text-[#3159DB]">
          Sesi langsung aktif setelah dibuat dan tetap terbuka sampai Anda mengakhirinya.
        </p>

        {serverError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>}
      </Card>

      <div className="mt-6 flex gap-3">
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">
          Batal
        </button>
        <button
          type="submit"
          disabled={saving || !valid}
          className="rounded-lg bg-[#3159DB] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
        >
          {saving ? "Menyimpan..." : "Buat Sesi"}
        </button>
      </div>
    </form>
  );
}
