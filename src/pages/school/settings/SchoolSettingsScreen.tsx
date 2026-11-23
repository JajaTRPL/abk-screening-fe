import { useState } from "react";
import { Card } from "../../../components/ui/Form";
import { LogoutIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import { schoolInitials, type School } from "../../../lib/school";

interface Props {
  school: School;
  onSave: (school: School) => void;
  onLogout: () => void;
}

const inputClass =
  "mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/15";

export default function SchoolSettingsScreen({ school, onSave, onLogout }: Props) {
  const [nama, setNama] = useState(school.nama);
  const [npsn, setNpsn] = useState(school.npsn);
  const [alamat, setAlamat] = useState(school.alamat);
  const [saved, setSaved] = useState(false);

  const dirty = nama.trim() !== school.nama || npsn !== school.npsn || alamat.trim() !== school.alamat;
  const valid = nama.trim().length >= 3 && /^\d{8}$/.test(npsn);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    onSave({ ...school, nama: nama.trim(), npsn, alamat: alamat.trim() });
    setSaved(true);
  }

  const edit = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    set(e.target.value);
    setSaved(false);
  };

  return (
    <>
      <PageHeader title="Pengaturan Sekolah" subtitle="Kelola informasi sekolah dan detail akun pengguna." />

      <form onSubmit={submit} className="mt-10">
        <Card className="space-y-6 p-6 sm:p-7">
          <h2 className="text-xl font-bold text-slate-900">Informasi Sekolah</h2>

          <div>
            <label htmlFor="nama-sekolah" className="font-medium text-slate-600">
              Nama Sekolah
            </label>
            <input id="nama-sekolah" value={nama} onChange={edit(setNama)} className={inputClass} />
          </div>

          <div>
            <label htmlFor="npsn" className="font-medium text-slate-600">
              NPSN
            </label>
            <input
              id="npsn"
              value={npsn}
              inputMode="numeric"
              maxLength={8}
              onChange={edit((v) => setNpsn(v.replace(/\D/g, "")))}
              className={inputClass}
            />
            {npsn.length > 0 && npsn.length !== 8 && <p className="mt-1.5 text-sm text-red-600">NPSN terdiri dari 8 digit angka.</p>}
          </div>

          <div>
            <label htmlFor="alamat" className="font-medium text-slate-600">
              Alamat / Informasi Sekolah
            </label>
            <input id="alamat" value={alamat} onChange={edit(setAlamat)} className={inputClass} />
          </div>

          {(dirty || saved) && (
            <div className="flex items-center justify-end gap-3">
              {saved && !dirty && <span className="text-sm text-emerald-600">Perubahan tersimpan.</span>}
              {dirty && (
                <button
                  type="submit"
                  disabled={!valid}
                  className="rounded-lg bg-brand-500 px-6 py-2.5 font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  Simpan Perubahan
                </button>
              )}
            </div>
          )}
        </Card>
      </form>

      <Card className="mt-8 p-6 sm:p-7">
        <h2 className="text-xl font-bold text-slate-900">Akun</h2>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-600">
              {schoolInitials(school.nama)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-slate-900">{school.nama}</p>
              <p className="truncate text-slate-500">{school.email}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-5 py-2.5 font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <LogoutIcon className="h-5 w-5" />
            Keluar
          </button>
        </div>
      </Card>
    </>
  );
}
