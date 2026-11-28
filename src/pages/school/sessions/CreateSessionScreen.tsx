import { useState } from "react";
import { Card } from "../../../components/ui/Form";
import { ClipboardIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import { errorMessage } from "../../../lib/api";
import { toDateTimeInput } from "../../../lib/school";
import { createSesi } from "../../../lib/schoolApi";

interface Props {
  token: string;
  onCancel: () => void;
  /** `message` = pesan sukses dari backend, ditampilkan di halaman pantau. */
  onCreated: (sessionId: number, message: string) => void;
}

const DEFAULT_DURASI_MS = 2 * 60 * 60 * 1000;

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#3159DB] focus:bg-white focus:ring-4 focus:ring-[#3159DB]/15";

export default function CreateSessionScreen({ token, onCancel, onCreated }: Props) {
  const [nama, setNama] = useState("");
  const [mulai, setMulai] = useState(() => toDateTimeInput(new Date()));
  const [selesai, setSelesai] = useState(() => toDateTimeInput(new Date(Date.now() + DEFAULT_DURASI_MS)));
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // <input type="datetime-local"> memberi waktu lokal tanpa zona; new Date() membacanya sebagai waktu perangkat.
  const tMulai = mulai ? new Date(mulai) : null;
  const tSelesai = selesai ? new Date(selesai) : null;

  const errors = {
    nama: nama.trim().length < 3 ? "Nama sesi minimal 3 karakter." : null,
    mulai: !tMulai ? "Waktu mulai wajib diisi." : null,
    selesai: !tSelesai
      ? "Waktu selesai wajib diisi."
      : tMulai && tSelesai <= tMulai
        ? "Waktu selesai harus setelah waktu mulai."
        : tSelesai <= new Date()
          ? "Waktu selesai harus di masa depan."
          : null,
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.nama || errors.mulai || errors.selesai || !tMulai || !tSelesai) return;
    setSaving(true);
    setServerError(null);
    try {
      const res = await createSesi(token, { nama: nama.trim(), waktu_mulai: tMulai, waktu_selesai: tSelesai });
      onCreated(res.data.id, res.message);
    } catch (err) {
      setServerError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader title="Buat Sesi Skrining" subtitle="Lengkapi rincian detail sesi untuk siswa Anda." />

      <Card className="mt-6 max-w-2xl space-y-5 p-5 sm:p-6">
        <h2 className="text-sm font-bold text-slate-900">Detail Informasi Sesi</h2>

        <div>
          <p className="text-xs font-semibold text-slate-600">Instrumen Skrining</p>
          <p className="mt-2 flex items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900">
            <ClipboardIcon className="h-4 w-4 shrink-0 text-slate-500" />
            Skrining Awal (instrumen Level 1 aktif dari Super Admin)
          </p>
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
          {touched && errors.nama ? (
            <p className="mt-1.5 text-xs text-red-600">{errors.nama}</p>
          ) : (
            <p className="mt-1.5 text-xs text-slate-400">Contoh: Skrining Semester Ganjil TA 2026/2027</p>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="ses-mulai" className="text-xs font-semibold text-slate-600">
              Waktu Mulai
            </label>
            <input
              id="ses-mulai"
              type="datetime-local"
              value={mulai}
              onChange={(e) => setMulai(e.target.value)}
              className={`${inputClass} mt-2`}
            />
            {touched && errors.mulai ? (
              <p className="mt-1.5 text-xs text-red-600">{errors.mulai}</p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-400">Waktu yang sudah lewat berarti sesi langsung dibuka.</p>
            )}
          </div>
          <div>
            <label htmlFor="ses-selesai" className="text-xs font-semibold text-slate-600">
              Waktu Selesai
            </label>
            <input
              id="ses-selesai"
              type="datetime-local"
              value={selesai}
              onChange={(e) => setSelesai(e.target.value)}
              className={`${inputClass} mt-2`}
            />
            {touched && errors.selesai ? (
              <p className="mt-1.5 text-xs text-red-600">{errors.selesai}</p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-400">Orang tua/wali tidak bisa bergabung setelah waktu ini.</p>
            )}
          </div>
        </div>

        {serverError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>}
      </Card>

      <div className="mt-6 flex gap-3">
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">
          Batal
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#3159DB] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : "Buat Sesi"}
        </button>
      </div>
    </form>
  );
}
