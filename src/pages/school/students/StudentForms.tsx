import { useState } from "react";
import { Card, Field } from "../../../components/ui/Form";
import { ArrowLeftIcon, ChevronDownIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import { useApi } from "../../../lib/useApi";
import Modal, { ConfirmDialog } from "../../../components/ui/Modal";
import { errorMessage } from "../../../lib/api";
import {
  JENIS_KELAMIN,
  createKelas,
  createSiswa,
  deleteSiswa,
  fetchKelas,
  tahunAjaranSekarang,
  updateKelas,
  updateSiswa,
  type JenisKelamin,
  type KelasDto,
  type SiswaDto,
} from "../../../lib/schoolApi";
import { normalisasiKelas, tingkatDari } from "../../../lib/importSiswa";

/** Pilihan tahun ajaran: tahun lalu, berjalan, dan berikutnya (+ nilai lama bila mengubah). */
function opsiTahunAjaran(lama?: string) {
  const y = Number(tahunAjaranSekarang().slice(0, 4));
  const opsi = [y - 1, y, y + 1].map((t) => `${t}/${t + 1}`);
  if (lama && !opsi.includes(lama)) opsi.unshift(lama);
  return opsi;
}

/** Tambah (kelas = null) atau ubah kelas. Tingkat (1–6) diambil dari angka di awal nama, mis. "5A" → 5. */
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
  const [tahunAjaran, setTahunAjaran] = useState(kelas?.tahun_ajaran ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const namaBersih = normalisasiKelas(nama);
  // Kelas lama dengan nama tanpa angka tetap memakai tingkat yang tersimpan.
  const tingkat = tingkatDari(namaBersih) ?? kelas?.tingkat ?? null;
  const errNama =
    nama.trim() === ""
      ? null
      : namaBersih.length > 20
        ? "Nama kelas maksimal 20 karakter."
        : tingkat === null
          ? "Awali dengan tingkat kelas 1–6, contoh: 5A."
          : null;
  const valid = namaBersih !== "" && !errNama && tingkat !== null && tahunAjaran !== "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || tingkat === null) return;
    setSaving(true);
    setError(null);
    try {
      const input = { nama: namaBersih, tingkat, tahun_ajaran: tahunAjaran };
      const res = kelas ? await updateKelas(token, kelas.id, input) : await createKelas(token, input);
      onSaved(res.data, res.message);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={kelas ? "Ubah Kelas" : "Tambah Kelas"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Nama/Tingkatan Kelas" htmlFor="kls-nama" required error={errNama}>
          <input id="kls-nama" value={nama} maxLength={26} placeholder="contoh: 5A" onChange={(e) => setNama(e.target.value)} className={pageInput} />
        </Field>
        <Field label="Tahun Ajaran" htmlFor="kls-ta" required>
          <SelectWrap>
            <select id="kls-ta" value={tahunAjaran} onChange={(e) => setTahunAjaran(e.target.value)} className={selectClass(tahunAjaran)}>
              <option value="" disabled>
                Pilih tahun ajaran
              </option>
              {opsiTahunAjaran(kelas?.tahun_ajaran).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </SelectWrap>
        </Field>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            Batal
          </button>
          <button
            type="submit"
            disabled={!valid || saving}
            className="rounded-lg bg-[#3159DB] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            {saving ? "Menyimpan..." : "Simpan Kelas"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

const pageInput =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#3159DB] focus:ring-4 focus:ring-[#3159DB]/15";

/** Select dengan panah kustom; teks abu-abu selama belum dipilih. */
const selectClass = (value: string | number) =>
  `${pageInput.replace("text-slate-900", value === "" ? "text-slate-400" : "text-slate-900")} appearance-none pr-10`;

function SelectWrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      {children}
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

/** Halaman tambah (siswa = null) atau ubah data siswa. */
export function StudentFormScreen({
  token,
  siswa,
  kelasList: initialKelas,
  defaultKelasId,
  backLabel,
  schoolName,
  onBack,
  onSaved,
  onDeleted,
}: {
  token: string;
  /** Nama sekolah untuk subjudul, mis. "SDN Sukamaju 01". */
  schoolName?: string;
  siswa: SiswaDto | null;
  /** Daftar kelas yang sudah dimuat halaman sebelumnya; dimuat ulang di sini agar selalu lengkap. */
  kelasList: KelasDto[];
  defaultKelasId?: number;
  /** Teks tautan kembali, mis. "Kembali ke Kelas 5A". */
  backLabel: string;
  onBack: () => void;
  onSaved: (s: SiswaDto, message: string) => void;
  /** Dipanggil setelah siswa dihapus (hanya mode ubah). */
  onDeleted?: (message: string) => void;
}) {
  const kelasReq = useApi((signal) => fetchKelas(token, signal), [token]);
  /** Kelas yang baru dibuat dari form ini, ditambahkan sebelum daftar dimuat ulang. */
  const [kelasTambahan, setKelasTambahan] = useState<KelasDto[]>([]);
  const kelasList = [
    ...(kelasReq.data ?? initialKelas),
    ...kelasTambahan.filter((k) => !(kelasReq.data ?? initialKelas).some((x) => x.id === k.id)),
  ];
  const [kelasBaruOpen, setKelasBaruOpen] = useState(false);
  /** Id kelas yang baru dibuat dari form ini, untuk keterangan di bawah pilihan kelas. */
  const [kelasBaruId, setKelasBaruId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [nama, setNama] = useState(siswa?.nama ?? "");
  const [nisn, setNisn] = useState(siswa?.nisn ?? "");
  const [tanggalLahir, setTanggalLahir] = useState(siswa?.tanggal_lahir ?? "");
  const [jk, setJk] = useState<JenisKelamin | "">(siswa?.jenis_kelamin ?? "");
  const [kelasId, setKelasId] = useState<number | "">(siswa?.kelas.id ?? defaultKelasId ?? "");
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
      ? "Tanggal lahir wajib diisi."
      : tanggalLahir > new Date().toISOString().slice(0, 10)
        ? "Tanggal lahir tidak boleh di masa depan."
        : null,
    kelas: kelasId === "" ? (kelasList.length === 0 ? "Belum ada kelas. Tambahkan kelas terlebih dahulu." : "Pilih kelas siswa.") : null,
    jk: jk === "" ? "Pilih jenis kelamin." : null,
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (Object.values(errors).some(Boolean) || kelasId === "" || jk === "") return;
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

  const err = (k: keyof typeof errors) => (touched ? errors[k] : null);

  // Nama kelas saja ("5A"); tahun ajaran ditambahkan hanya bila ada nama kelas yang sama di tahun lain.
  const labelKelas = (k: KelasDto) => (kelasList.filter((x) => x.nama === k.nama).length > 1 ? `${k.nama} (${k.tahun_ajaran})` : k.nama);
  const terpilih = kelasList.find((k) => k.id === kelasId);
  const kelasHint =
    terpilih && kelasBaruId === terpilih.id
      ? `Kelas ${terpilih.nama} baru ditambahkan dan langsung terpilih.`
      : siswa
        ? `Kelas siswa saat ini. Pilihan kelas: ${kelasList.map(labelKelas).join(", ")}.`
        : terpilih && defaultKelasId === terpilih.id
          ? `Kelas ${terpilih.nama} terisi otomatis dari halaman detail kelas.`
          : "Pilih kelas yang sudah ada, atau pilih + Tambah Kelas Baru.";

  return (
    <form onSubmit={submit} noValidate>
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        {backLabel}
      </button>
      <PageHeader
        title={siswa ? "Edit Data Siswa" : "Tambah Siswa"}
        subtitle={`Lengkapi data siswa yang terdaftar di ${schoolName || "sekolah Anda"}.`}
      />

      <Card className="mt-6 max-w-xl space-y-5 p-5 sm:p-6">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Data Siswa</h2>
          <p className="mt-0.5 text-xs text-slate-400">Semua field bertanda * wajib diisi.</p>
        </div>

        <Field label="Nama Lengkap" htmlFor="stu-nama" required error={err("nama")}>
          <input id="stu-nama" value={nama} maxLength={150} onChange={(e) => setNama(e.target.value)} placeholder="Masukkan nama lengkap siswa" className={pageInput} />
        </Field>
        <Field label="NISN" htmlFor="stu-nisn" required error={err("nisn")} hint="NISN terdiri dari 10 digit, termasuk nol di awal. Contoh: 0061234567.">
          <input
            id="stu-nisn"
            value={nisn}
            inputMode="numeric"
            maxLength={10}
            onChange={(e) => setNisn(e.target.value.replace(/\D/g, ""))}
            placeholder="Masukkan NISN 10 digit"
            className={pageInput}
          />
        </Field>
        <Field label="Tanggal Lahir" htmlFor="stu-tgl" required error={err("tanggalLahir")}>
          <input
            id="stu-tgl"
            type="date"
            value={tanggalLahir}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setTanggalLahir(e.target.value)}
            className={pageInput}
          />
        </Field>
        <Field
          label="Kelas"
          htmlFor="stu-kelas"
          required
          error={kelasBaruOpen ? null : err("kelas")}
          hint={kelasBaruOpen ? undefined : kelasHint}
        >
          <SelectWrap>
          <select
            id="stu-kelas"
            value={kelasBaruOpen ? "baru" : kelasId}
            onChange={(e) => {
              if (e.target.value === "baru") {
                setKelasBaruOpen(true);
                return;
              }
              setKelasBaruOpen(false);
              setKelasId(e.target.value ? Number(e.target.value) : "");
              setKelasBaruId(null);
            }}
            className={selectClass(kelasBaruOpen ? "baru" : kelasId)}
          >
            <option value="">{kelasList.length === 0 ? "Belum ada kelas" : "Pilih kelas"}</option>
            {kelasList.map((k) => (
              <option key={k.id} value={k.id} className="text-slate-900">
                {labelKelas(k)}
              </option>
            ))}
            <option value="baru">+ Tambah Kelas Baru</option>
          </select>
          </SelectWrap>
          {kelasBaruOpen && (
            <KelasBaruInline
              token={token}
              onCancel={() => setKelasBaruOpen(false)}
              onCreated={(k) => {
                setKelasTambahan((prev) => [...prev, k]);
                setKelasId(k.id);
                setKelasBaruId(k.id);
                setKelasBaruOpen(false);
                kelasReq.reload();
              }}
            />
          )}
        </Field>
        <Field label="Jenis Kelamin" htmlFor="stu-jk" required error={err("jk")} hint="Pilih Laki-laki atau Perempuan.">
          <SelectWrap>
          <select id="stu-jk" value={jk} onChange={(e) => setJk(e.target.value as JenisKelamin | "")} className={selectClass(jk)}>
            <option value="">Pilih jenis kelamin</option>
            {(Object.keys(JENIS_KELAMIN) as JenisKelamin[]).map((k) => (
              <option key={k} value={k} className="text-slate-900">
                {JENIS_KELAMIN[k]}
              </option>
            ))}
          </select>
          </SelectWrap>
        </Field>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      </Card>

      <div className="mt-6 flex max-w-xl gap-3">
        <button type="button" onClick={onBack} className="rounded-lg border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">
          Batal
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#3159DB] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : siswa ? "Simpan Perubahan" : "Simpan Siswa"}
        </button>
        {siswa && onDeleted && (
          <button type="button" onClick={() => setConfirmDelete(true)} className="ml-auto rounded-lg px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 sm:mr-0">
            Hapus Siswa
          </button>
        )}
      </div>

      {confirmDelete && siswa && onDeleted && (
        <ConfirmDialog
          title={`Hapus ${siswa.nama}?`}
          message="Siswa yang sudah pernah mengikuti skrining tidak dapat dihapus."
          confirmLabel="Ya, Hapus"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={async () => {
            setConfirmDelete(false);
            setError(null);
            try {
              const res = await deleteSiswa(token, siswa.id);
              onDeleted(res.message);
            } catch (e) {
              setError(errorMessage(e));
            }
          }}
        />
      )}
    </form>
  );
}

/** Panel kecil di bawah pilihan kelas untuk membuat kelas baru tanpa meninggalkan form siswa. */
function KelasBaruInline({ token, onCancel, onCreated }: { token: string; onCancel: () => void; onCreated: (k: KelasDto) => void }) {
  const [nama, setNama] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = nama.trim().replace(/^kelas\s*/i, "").replace(/\s+/g, "").toUpperCase();
  const tingkat = /^([1-6])(?!\d)/.exec(key)?.[1];

  async function tambah() {
    if (!key) return setError("Nama kelas wajib diisi.");
    if (key.length > 20) return setError("Nama kelas maksimal 20 karakter.");
    if (!tingkat) return setError("Nama kelas diawali tingkat 1–6, contoh: 6B.");
    setSaving(true);
    setError(null);
    try {
      const res = await createKelas(token, { nama: key, tingkat: Number(tingkat), tahun_ajaran: tahunAjaranSekarang() });
      onCreated(res.data);
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  }

  return (
    <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <label htmlFor="kls-baru" className="block text-xs font-medium text-slate-700">
        Nama Kelas Baru
      </label>
      <input
        id="kls-baru"
        autoFocus
        value={nama}
        maxLength={20}
        onChange={(e) => {
          setNama(e.target.value);
          setError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void tambah();
          }
        }}
        placeholder="Contoh: 6B"
        className={`${pageInput} mt-1.5`}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => void tambah()} disabled={saving} className="rounded-lg bg-[#3159DB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2849b8] disabled:opacity-60">
          {saving ? "Menambahkan..." : "Tambahkan Kelas"}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-white">
          Batal
        </button>
      </div>
      <p className="mt-2 text-[11px] text-slate-400">
        Setelah tersimpan, kelas {key || "baru"} langsung terpilih untuk siswa ini (tahun ajaran {tahunAjaranSekarang()}). Data siswa
        belum disimpan sampai Anda menekan Simpan Siswa.
      </p>
    </div>
  );
}
