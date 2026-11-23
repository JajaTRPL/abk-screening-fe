import { useState } from "react";
import { Card } from "../../../components/ui/Form";
import { ClipboardIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import { INSTRUMENT_NAME } from "../../../lib/dsm";
import { useStore } from "../../../store/context";

interface Props {
  onCancel: () => void;
  onCreated: (sessionId: string) => void;
}

/** Tanggal hari ini dalam format input date (YYYY-MM-DD, waktu lokal). */
function todayInput() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-4 py-3.5 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15";

export default function CreateSessionScreen({ onCancel, onCreated }: Props) {
  const { createSession } = useStore();
  const [nama, setNama] = useState("");
  const [tanggal, setTanggal] = useState(todayInput());
  const [touched, setTouched] = useState(false);

  const errors = {
    nama: nama.trim().length < 5 ? "Nama sesi minimal 5 karakter." : null,
    tanggal: !tanggal ? "Tanggal sesi wajib diisi." : null,
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.nama || errors.tanggal) return;
    const [y, m, d] = tanggal.split("-").map(Number);
    const session = createSession({ nama: nama.trim(), tanggal: new Date(y, m - 1, d) });
    onCreated(session.id);
  }

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader title="Buat Sesi Skrining" subtitle="Lengkapi rincian detail sesi untuk siswa Anda." />

      <Card className="mt-10 max-w-3xl space-y-7 p-6 sm:p-10">
        <h2 className="text-xl font-bold text-slate-900">Detail Informasi Sesi</h2>

        <div>
          <p className="font-medium text-slate-600">Instrumen Skrining</p>
          <p className="mt-2.5 flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3.5 font-semibold text-slate-900">
            <ClipboardIcon className="h-5 w-5 shrink-0 text-slate-600" />
            {INSTRUMENT_NAME}
          </p>
        </div>

        <div>
          <label htmlFor="ses-nama" className="font-medium text-slate-600">
            Nama Sesi Skrining
          </label>
          <input
            id="ses-nama"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Skrining Kelas 5 TA 2026/2027"
            className={`${inputClass} mt-2.5`}
          />
          {touched && errors.nama ? (
            <p className="mt-1.5 text-sm text-red-600">{errors.nama}</p>
          ) : (
            <p className="mt-1.5 text-sm text-slate-400">Contoh: Skrining Semester Ganjil TA 2026/2027</p>
          )}
        </div>

        <div>
          <label htmlFor="ses-tgl" className="font-medium text-slate-600">
            Tanggal Sesi
          </label>
          <input
            id="ses-tgl"
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className={`${inputClass} mt-2.5`}
          />
          {touched && errors.tanggal && <p className="mt-1.5 text-sm text-red-600">{errors.tanggal}</p>}
        </div>
      </Card>

      <div className="mt-10 flex gap-5">
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 bg-white px-7 py-3 font-semibold text-slate-600 transition hover:bg-slate-50">
          Kembali
        </button>
        <button type="submit" className="rounded-lg bg-brand-500 px-7 py-3 font-semibold text-white transition hover:bg-brand-600">
          Buat Sesi
        </button>
      </div>
    </form>
  );
}
