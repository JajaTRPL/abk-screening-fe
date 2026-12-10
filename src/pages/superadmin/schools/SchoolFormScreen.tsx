import { useEffect, useState } from "react";
import { Card, Field, Toggle } from "../../../components/ui/Form";
import { ChevronDownIcon, EyeIcon, EyeOffIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import { notifyCorner as toast } from "../../../lib/notify";
import { errorMessage } from "../../../lib/api";
import type { SchoolAccount } from "../../../lib/superadmin";
import { createSchool, updateSchool } from "../../../lib/superadminApi";
import { ALAMAT_MAX, PROVINSI, gabungAlamat, muatWilayah, pecahAlamat, type DataWilayah } from "../../../lib/wilayah";

interface Props {
  token: string;
  /** null = tambah sekolah baru. */
  school: SchoolAccount | null;
  onBack: () => void;
  onSaved: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const input =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#3159DB] focus:ring-4 focus:ring-[#3159DB]/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";

/** Dropdown dengan panah kustom; nilai lama yang tidak ada di daftar tetap ditampilkan agar tidak hilang. */
function Select({
  id,
  value,
  onChange,
  placeholder,
  options,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: string[];
  disabled?: boolean;
}) {
  const list = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`${input.replace("text-slate-900", value ? "text-slate-900" : "text-slate-400")} appearance-none pr-10`}
      >
        <option value="">{placeholder}</option>
        {list.map((o) => (
          <option key={o} value={o} className="text-slate-900">
            {o}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

export default function SchoolFormScreen({ token, school, onBack, onSaved }: Props) {
  const isNew = school === null;
  // Kolom wilayah dari backend lebih dulu; data lama tanpa kolom itu dipecah dari alamat gabungan.
  const pecah = pecahAlamat(school?.alamat);
  const awal = {
    jalan: pecah.jalan,
    provinsi: school?.provinsi || pecah.provinsi,
    kota: school?.kabupatenKota || pecah.kota,
    kecamatan: school?.kecamatan || pecah.kecamatan,
  };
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
  /** Id isian yang sudah ditinggalkan (blur); pesan error tampil per isian, karena tombol simpan nonaktif sampai valid. */
  const [dilihat, setDilihat] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [wilayah, setWilayah] = useState<DataWilayah>({});

  // Daftar kabupaten/kota & kecamatan mengikuti provinsi terpilih.
  useEffect(() => {
    let batal = false;
    setWilayah({});
    if (provinsi) void muatWilayah(provinsi).then((d) => !batal && setWilayah(d));
    return () => {
      batal = true;
    };
  }, [provinsi]);

  function pilihProvinsi(v: string) {
    setProvinsi(v);
    setKota("");
    setKecamatan("");
  }

  function pilihKota(v: string) {
    setKota(v);
    setKecamatan("");
  }

  const emailLower = email.trim().toLowerCase();
  const alamat = gabungAlamat({ jalan, kecamatan, kota, provinsi });
  // Aturan sama dengan validator backend (nama ≥ 3, NPSN 8 digit, password ≥ 6, alamat ≤ 255).
  const errors = {
    nama: nama.trim().length < 3 ? "Nama sekolah minimal 3 karakter." : null,
    npsn: !/^\d{8}$/.test(npsn) ? "NPSN harus terdiri dari 8 digit angka." : null,
    jalan: !jalan.trim() ? "Alamat lengkap wajib diisi." : alamat.length > ALAMAT_MAX ? `Alamat terlalu panjang (maks. ${ALAMAT_MAX} karakter termasuk wilayah).` : null,
    provinsi: !provinsi ? "Pilih provinsi." : null,
    kota: !kota ? "Pilih kabupaten/kota." : null,
    kecamatan: !kecamatan ? "Pilih kecamatan." : null,
    email: !EMAIL_RE.test(emailLower) ? "Format email tidak valid." : null,
    password: (isNew || password) && password.length < 6 ? "Password minimal 6 karakter." : null,
  };
  const valid = Object.values(errors).every((e) => !e);
  // Saat edit, tombol simpan aktif hanya bila ada perubahan.
  const berubah =
    isNew ||
    nama.trim() !== school.nama ||
    npsn !== (school.npsn ?? "") ||
    jalan !== awal.jalan ||
    provinsi !== awal.provinsi ||
    kota !== awal.kota ||
    kecamatan !== awal.kecamatan ||
    emailLower !== school.email.toLowerCase() ||
    password !== "" ||
    aktif !== school.aktif;
  const show = (e: string | null, id: string) => (touched || dilihat.has(id) ? e : null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!valid || saving) return;
    setSaving(true);
    try {
      const body = { nama: nama.trim(), npsn, alamat, provinsi, kabupaten_kota: kota, kecamatan, email: emailLower, password, aktif };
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
    <form
      onSubmit={submit}
      noValidate
      onBlurCapture={(e) => {
        const id = (e.target as HTMLElement).id;
        if (id && !dilihat.has(id)) setDilihat((prev) => new Set(prev).add(id));
      }}
    >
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

      <Card className="mt-6 p-5 sm:p-7">
        <h2 className="text-base font-bold text-slate-900">Informasi Sekolah</h2>
        <div className="mt-5 grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <Field label="Nama Sekolah" htmlFor="sch-nama" required error={show(errors.nama, "sch-nama")}>
            <input id="sch-nama" value={nama} maxLength={150} onChange={(e) => setNama(e.target.value)} placeholder="Masukkan nama sekolah..." className={input} />
          </Field>
          <Field label="NPSN" htmlFor="sch-npsn" required error={show(errors.npsn, "sch-npsn")}>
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
          <div className="sm:col-span-2">
            <Field label="Alamat Lengkap" htmlFor="sch-jalan" required error={show(errors.jalan, "sch-jalan")}>
              <input id="sch-jalan" value={jalan} onChange={(e) => setJalan(e.target.value)} placeholder="Masukkan alamat lengkap..." className={input} />
            </Field>
          </div>
        </div>
        <div className="mt-5 grid gap-x-4 gap-y-5 sm:grid-cols-3">
          <Field label="Provinsi" htmlFor="sch-prov" required error={show(errors.provinsi, "sch-prov")}>
            <Select id="sch-prov" value={provinsi} onChange={pilihProvinsi} placeholder="Pilih provinsi" options={PROVINSI} />
          </Field>
          <Field label="Kabupaten/Kota" htmlFor="sch-kota" required error={show(errors.kota, "sch-kota")}>
            <Select
              id="sch-kota"
              value={kota}
              onChange={pilihKota}
              placeholder="Pilih kabupaten/kota"
              options={Object.keys(wilayah)}
              disabled={!provinsi}
            />
          </Field>
          <Field label="Kecamatan" htmlFor="sch-kec" required error={show(errors.kecamatan, "sch-kec")}>
            <Select
              id="sch-kec"
              value={kecamatan}
              onChange={setKecamatan}
              placeholder="Pilih kecamatan"
              options={wilayah[kota] ?? []}
              disabled={!kota}
            />
          </Field>
        </div>

        <h2 className="mt-8 text-base font-bold text-slate-900">Informasi Akun Sekolah</h2>
        <div className="mt-5 grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <Field label="Email Sekolah" htmlFor="sch-email" required error={show(errors.email, "sch-email")}>
            <input id="sch-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Masukkan alamat email sekolah..." className={input} />
          </Field>
          <Field
            label={isNew ? "Password" : "Password Baru (opsional)"}
            htmlFor="sch-pw"
            required={isNew}
            hint={isNew ? undefined : "Kosongkan jika tidak ingin mengubah password."}
            error={show(errors.password, "sch-pw")}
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

        <div className="mt-6">
          <Toggle checked={aktif} onChange={setAktif} label="Status Sekolah" description={aktif ? "Aktif" : "Nonaktif, sekolah tidak dapat login"} />
        </div>

        <div className="mt-7 flex justify-end gap-3">
          <button type="button" onClick={onBack} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
            Batal
          </button>
          <button
            type="submit"
            disabled={saving || !valid || !berubah}
            title={!valid ? "Lengkapi semua isian wajib terlebih dahulu" : !berubah ? "Belum ada perubahan" : undefined}
            className="rounded-lg bg-[#3159DB] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            {saving ? "Menyimpan..." : isNew ? "Simpan Sekolah" : "Simpan Perubahan"}
          </button>
        </div>
      </Card>
    </form>
  );
}
