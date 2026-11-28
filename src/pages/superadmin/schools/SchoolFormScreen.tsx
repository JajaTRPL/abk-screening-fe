import { useState } from "react";
import { Card, Field, Toggle } from "../../../components/ui/Form";
import { EyeIcon, EyeOffIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import { useToast } from "../../../components/ui/Toast";
import { errorMessage } from "../../../lib/api";
import type { SchoolAccount } from "../../../lib/superadmin";
import { createSchool, updateSchool } from "../../../lib/superadminApi";
import { ALAMAT_MAX, PROVINSI, gabungAlamat, pecahAlamat } from "../../../lib/wilayah";

interface Props {
  token: string;
  /** null = tambah sekolah baru. */
  school: SchoolAccount | null;
  onBack: () => void;
  onSaved: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const input =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#3159DB] focus:ring-4 focus:ring-[#3159DB]/15";

export default function SchoolFormScreen({ token, school, onBack, onSaved }: Props) {
  const toast = useToast();
  const isNew = school === null;
  const awal = pecahAlamat(school?.alamat);
  const [nama, setNama] = useState(school?.nama ?? "");
  const [npsn, setNpsn] = useState(school?.npsn ?? "");
  const [jalan, setJalan] = useState(awal.jalan);
  const [provinsi, setProvinsi] = useState(awal.provinsi);
  const [kota, setKota] = useState(awal.kota);
  const [kecamatan, setKecamatan] = useState(awal.kecamatan);
  const [email, setEmail] = useState(school?.email ?? "");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [aktif, setAktif] = useState(school?.aktif ?? true);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  const emailLower = email.trim().toLowerCase();
  const alamat = gabungAlamat({ jalan, kecamatan, kota, provinsi });
  // Aturan sama dengan validator backend (nama ≥ 3, NPSN 8 digit, password ≥ 6, alamat ≤ 255).
  const errors = {
    nama: nama.trim().length < 3 ? "Nama sekolah minimal 3 karakter." : null,
    npsn: !/^\d{8}$/.test(npsn) ? "NPSN harus terdiri dari 8 digit angka." : null,
    jalan: !jalan.trim() ? "Alamat lengkap wajib diisi." : alamat.length > ALAMAT_MAX ? `Alamat terlalu panjang (maks. ${ALAMAT_MAX} karakter termasuk wilayah).` : null,
    provinsi: !provinsi ? "Pilih provinsi." : null,
    kota: !kota.trim() ? "Kabupaten/kota wajib diisi." : kota.includes(",") ? "Jangan gunakan tanda koma." : null,
    kecamatan: !kecamatan.trim() ? "Kecamatan wajib diisi." : kecamatan.includes(",") ? "Jangan gunakan tanda koma." : null,
    email: !EMAIL_RE.test(emailLower) ? "Format email tidak valid." : null,
    password: (isNew || password) && password.length < 6 ? "Password minimal 6 karakter." : null,
  };
  const valid = Object.values(errors).every((e) => !e);
  const show = (e: string | null) => (touched ? e : null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!valid || saving) return;
    setSaving(true);
    try {
      const body = { nama: nama.trim(), npsn, alamat, email: emailLower, password, aktif };
      if (school) await updateSchool(token, school.id, body);
      else await createSchool(token, body);
      toast.success(isNew ? "Sekolah berhasil ditambahkan." : "Perubahan sekolah berhasil disimpan.");
      onSaved();
    } catch (err) {
      toast.error(isNew ? "Gagal menambahkan sekolah" : "Gagal menyimpan perubahan sekolah", errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        breadcrumb={
          <span className="flex items-center gap-1.5 text-xs">
            <button type="button" onClick={onBack} className="font-medium text-[#3159DB] hover:underline">
              Kelola Sekolah
            </button>
            <span>&gt;</span>
            <span className="text-slate-600">{isNew ? "Tambah Sekolah" : "Edit Sekolah"}</span>
          </span>
        }
        title={isNew ? "Tambah Sekolah" : "Edit Sekolah"}
        subtitle="Lengkapi identitas sekolah dan informasi akun sekolah."
      />

      <Card className="mt-6 p-5 sm:p-6">
        <h2 className="text-sm font-bold text-slate-900">Informasi Sekolah</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Nama Sekolah" htmlFor="sch-nama" required error={show(errors.nama)}>
            <input id="sch-nama" value={nama} maxLength={150} onChange={(e) => setNama(e.target.value)} placeholder="Masukkan nama sekolah..." className={input} />
          </Field>
          <Field label="NPSN" htmlFor="sch-npsn" required error={show(errors.npsn)}>
            <input
              id="sch-npsn"
              value={npsn}
              inputMode="numeric"
              maxLength={8}
              onChange={(e) => setNpsn(e.target.value.replace(/\D/g, ""))}
              placeholder="Masukkan nomor NPSN..."
              className={input}
            />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Alamat Lengkap" htmlFor="sch-jalan" required error={show(errors.jalan)} hint="Nama jalan, nomor, RT/RW.">
            <input id="sch-jalan" value={jalan} onChange={(e) => setJalan(e.target.value)} placeholder="Masukkan alamat lengkap..." className={input} />
          </Field>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Provinsi" htmlFor="sch-prov" required error={show(errors.provinsi)}>
            <select id="sch-prov" value={provinsi} onChange={(e) => setProvinsi(e.target.value)} className={input}>
              <option value="">Pilih provinsi</option>
              {PROVINSI.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Kabupaten/Kota" htmlFor="sch-kota" required error={show(errors.kota)}>
            <input id="sch-kota" value={kota} onChange={(e) => setKota(e.target.value)} placeholder="Contoh: Kota Yogyakarta" className={input} />
          </Field>
          <Field label="Kecamatan" htmlFor="sch-kec" required error={show(errors.kecamatan)}>
            <input id="sch-kec" value={kecamatan} onChange={(e) => setKecamatan(e.target.value)} placeholder="Contoh: Gondokusuman" className={input} />
          </Field>
        </div>

        <h2 className="mt-7 text-sm font-bold text-slate-900">Informasi Akun Sekolah</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Email Sekolah" htmlFor="sch-email" required error={show(errors.email)}>
            <input id="sch-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Masukkan alamat email sekolah..." className={input} />
          </Field>
          <Field
            label={isNew ? "Password" : "Password Baru (opsional)"}
            htmlFor="sch-pw"
            required={isNew}
            hint={isNew ? "Minimal 6 karakter." : "Kosongkan jika tidak ingin mengubah password."}
            error={show(errors.password)}
          >
            <div className="relative">
              <input
                id="sch-pw"
                type={showPw ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isNew ? "Masukkan password..." : "Masukkan password baru..."}
                className={`${input} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? "Sembunyikan password" : "Tampilkan password"}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
              >
                {showPw ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          </Field>
        </div>

        <div className="mt-5 max-w-sm">
          <Toggle checked={aktif} onChange={setAktif} label="Status Sekolah" description={aktif ? "Aktif" : "Nonaktif, sekolah tidak dapat login"} />
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onBack} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#3159DB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : isNew ? "Simpan Sekolah" : "Simpan Perubahan"}
          </button>
        </div>
      </Card>
    </form>
  );
}
