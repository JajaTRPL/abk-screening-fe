import { useState } from "react";
import { Field, inputClass } from "../../../components/ui/Form";
import Modal from "../../../components/ui/Modal";
import { errorMessage } from "../../../lib/api";
import {
  JENIS_KELAMIN,
  createKelas,
  createSiswa,
  tahunAjaranSekarang,
  updateKelas,
  updateSiswa,
  type JenisKelamin,
  type KelasDto,
  type SiswaDto,
} from "../../../lib/schoolApi";

function FormButtons({ onClose, saving }: { onClose: () => void; saving: boolean }) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
        Batal
      </button>
      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:opacity-60"
      >
        {saving ? "Menyimpan..." : "Simpan"}
      </button>
    </div>
  );
}

/** Tambah (kelas = null) atau ubah kelas. Tingkat 1–6 (SD). */
export function KelasFormModal({
  token,
  kelas,
  onClose,
  onSaved,
}: {
  token: string;
  kelas: KelasDto | null;
  onClose: () => void;
  onSaved: (k: KelasDto, message: string) => void;
}) {
  const [nama, setNama] = useState(kelas?.nama ?? "");
  const [tingkat, setTingkat] = useState(kelas?.tingkat ?? 1);
  const [tahunAjaran, setTahunAjaran] = useState(kelas?.tahun_ajaran ?? tahunAjaranSekarang());
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ta = /^(\d{4})\/(\d{4})$/.exec(tahunAjaran);
  const errors = {
    nama:
      nama.trim().length === 0
        ? "Nama kelas wajib diisi."
        : nama.trim().length > 20
          ? "Nama kelas maksimal 20 karakter."
          : null,
    tahunAjaran:
      !ta || Number(ta[2]) !== Number(ta[1]) + 1
        ? "Tahun ajaran harus berformat YYYY/YYYY dengan tahun berurutan, contoh 2026/2027."
        : null,
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.nama || errors.tahunAjaran) return;
    setSaving(true);
    setError(null);
    try {
      const input = { nama: nama.trim(), tingkat, tahun_ajaran: tahunAjaran };
      const res = kelas ? await updateKelas(token, kelas.id, input) : await createKelas(token, input);
      onSaved(res.data, res.message);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={kelas ? "Ubah Kelas" : "Tambah Kelas"} description="Kelas dipakai untuk mengelompokkan siswa." onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Nama Kelas" htmlFor="kls-nama" required error={touched ? errors.nama : null} hint="Contoh: 5A">
          <input id="kls-nama" value={nama} maxLength={20} onChange={(e) => setNama(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Tingkat" htmlFor="kls-tingkat" required>
          <select id="kls-tingkat" value={tingkat} onChange={(e) => setTingkat(Number(e.target.value))} className={inputClass}>
            {[1, 2, 3, 4, 5, 6].map((t) => (
              <option key={t} value={t}>
                Kelas {t}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tahun Ajaran" htmlFor="kls-ta" required error={touched ? errors.tahunAjaran : null}>
          <input id="kls-ta" value={tahunAjaran} maxLength={9} onChange={(e) => setTahunAjaran(e.target.value.trim())} className={inputClass} />
        </Field>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <FormButtons onClose={onClose} saving={saving} />
      </form>
    </Modal>
  );
}

/** Tambah (siswa = null) atau ubah data siswa. */
export function SiswaFormModal({
  token,
  siswa,
  kelasList,
  defaultKelasId,
  onClose,
  onSaved,
}: {
  token: string;
  siswa: SiswaDto | null;
  kelasList: KelasDto[];
  defaultKelasId?: number;
  onClose: () => void;
  onSaved: (s: SiswaDto, message: string) => void;
}) {
  const [nama, setNama] = useState(siswa?.nama ?? "");
  const [nisn, setNisn] = useState(siswa?.nisn ?? "");
  const [tanggalLahir, setTanggalLahir] = useState(siswa?.tanggal_lahir ?? "");
  const [jk, setJk] = useState<JenisKelamin>(siswa?.jenis_kelamin ?? "L");
  const [kelasId, setKelasId] = useState<number | "">(siswa?.kelas.id ?? defaultKelasId ?? kelasList[0]?.id ?? "");
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errors = {
    nama:
      nama.trim().length === 0
        ? "Nama siswa wajib diisi."
        : nama.trim().length < 3
          ? "Nama siswa minimal 3 karakter."
          : null,
    nisn: !/^\d{10}$/.test(nisn) ? "NISN harus terdiri dari 10 digit angka." : null,
    tanggalLahir: !tanggalLahir
      ? "Tanggal lahir harus berformat YYYY-MM-DD dan merupakan tanggal yang valid."
      : tanggalLahir > new Date().toISOString().slice(0, 10)
        ? "Tanggal lahir tidak boleh di masa depan."
        : null,
    // Tidak ada padanan di backend: kelas belum dibuat sama sekali.
    kelas: kelasId === "" ? "Kelas tidak ditemukan. Tambahkan kelas terlebih dahulu." : null,
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.nama || errors.nisn || errors.tanggalLahir || kelasId === "") return;
    setSaving(true);
    setError(null);
    try {
      const input = { nama: nama.trim(), nisn, tanggal_lahir: tanggalLahir, jenis_kelamin: jk, kelas_id: kelasId };
      const res = siswa ? await updateSiswa(token, siswa.id, input) : await createSiswa(token, input);
      onSaved(res.data, res.message);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal
      title={siswa ? "Ubah Data Siswa" : "Tambah Siswa"}
      description="Siswa yang terdaftar dapat dipilih orang tua/wali saat skrining."
      onClose={onClose}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Nama Lengkap" htmlFor="stu-nama" required error={touched ? errors.nama : null}>
          <input id="stu-nama" value={nama} maxLength={150} onChange={(e) => setNama(e.target.value)} className={inputClass} />
        </Field>
        <Field label="NISN" htmlFor="stu-nisn" required error={touched ? errors.nisn : null}>
          <input
            id="stu-nisn"
            value={nisn}
            inputMode="numeric"
            maxLength={10}
            onChange={(e) => setNisn(e.target.value.replace(/\D/g, ""))}
            className={inputClass}
          />
        </Field>
        <Field label="Tanggal Lahir" htmlFor="stu-tgl" required error={touched ? errors.tanggalLahir : null}>
          <input
            id="stu-tgl"
            type="date"
            value={tanggalLahir}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setTanggalLahir(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Kelas" htmlFor="stu-kelas" required error={touched ? errors.kelas : null}>
          <select
            id="stu-kelas"
            value={kelasId}
            onChange={(e) => setKelasId(e.target.value ? Number(e.target.value) : "")}
            className={inputClass}
          >
            {kelasList.length === 0 && <option value="">Belum ada kelas</option>}
            {kelasList.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama} ({k.tahun_ajaran})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Jenis Kelamin" htmlFor="stu-jk">
          <select id="stu-jk" value={jk} onChange={(e) => setJk(e.target.value as JenisKelamin)} className={inputClass}>
            {(Object.keys(JENIS_KELAMIN) as JenisKelamin[]).map((k) => (
              <option key={k} value={k}>
                {JENIS_KELAMIN[k]}
              </option>
            ))}
          </select>
        </Field>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <FormButtons onClose={onClose} saving={saving} />
      </form>
    </Modal>
  );
}
