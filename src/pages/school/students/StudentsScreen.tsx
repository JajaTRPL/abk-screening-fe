import { useRef, useState } from "react";
import StatCard from "../../../components/school/StatCard";
import { Card, Field, inputClass } from "../../../components/ui/Form";
import { ArrowRightIcon, FolderIcon, UsersIcon } from "../../../components/ui/Icons";
import Modal from "../../../components/ui/Modal";
import PageHeader from "../../../components/ui/PageHeader";
import { JENIS_KELAMIN, type Child, type JenisKelamin } from "../../../lib/session";
import { useStore } from "../../../store/context";

interface Props {
  onOpenClass: (kelas: string) => void;
}

export default function StudentsScreen({ onOpenClass }: Props) {
  const { roster } = useStore();
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const classes = [...new Set(roster.map((c) => c.kelas))]
    .sort((a, b) => a.localeCompare(b, "id", { numeric: true }))
    .map((kelas) => ({ kelas, jumlah: roster.filter((c) => c.kelas === kelas).length }));

  return (
    <>
      <PageHeader
        title="Kelola Siswa"
        subtitle="Kelola data siswa yang terdaftar di sekolah."
        action={
          <div className="flex flex-wrap gap-4">
            <ImportButton onResult={setNotice} />
            <button
              onClick={() => setAdding(true)}
              className="rounded-lg bg-brand-500 px-7 py-3 font-semibold text-white transition hover:bg-brand-600"
            >
              Tambah Siswa
            </button>
          </div>
        }
      />

      {notice && (
        <p className={`mt-6 rounded-lg px-4 py-3 text-sm ${notice.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
          {notice.text}
        </p>
      )}

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <StatCard value={roster.length} label="Total Siswa" caption="Siswa yang terdaftar di sekolah" tone="text-brand-500" icon={<UsersIcon className="h-7 w-7 text-brand-500" />} />
        <StatCard value={classes.length} label="Total Kelas" caption="Kelas dengan siswa terdaftar" tone="text-emerald-600" icon={<FolderIcon className="h-7 w-7 text-emerald-600" />} />
      </div>

      <Card className="mt-10 p-4 sm:p-7">
        <h2 className="text-xl font-bold text-slate-900">Daftar Kelas</h2>
        {classes.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">Belum ada siswa terdaftar.</p>
        ) : (
          <ul className="mt-6 space-y-5">
            {classes.map((c) => (
              <li key={c.kelas}>
                <button
                  onClick={() => onOpenClass(c.kelas)}
                  className="flex w-full items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-6 py-6 text-left transition hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <span>
                    <span className="block text-lg font-bold text-slate-900">Kelas {c.kelas}</span>
                    <span className="mt-1 block text-slate-500">{c.jumlah} siswa</span>
                  </span>
                  <ArrowRightIcon className="h-5 w-5 text-brand-500" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {adding && (
        <AddStudentModal
          onClose={() => setAdding(false)}
          onAdded={(nama) => {
            setAdding(false);
            setNotice({ ok: true, text: `${nama} berhasil ditambahkan.` });
          }}
        />
      )}
    </>
  );
}

function AddStudentModal({ onClose, onAdded }: { onClose: () => void; onAdded: (nama: string) => void }) {
  const { addStudents } = useStore();
  const [nama, setNama] = useState("");
  const [nisn, setNisn] = useState("");
  const [kelas, setKelas] = useState("");
  const [jk, setJk] = useState<JenisKelamin>("L");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errors = {
    nama: nama.trim().length < 2 ? "Nama lengkap wajib diisi." : null,
    nisn: !/^\d{10}$/.test(nisn) ? "NISN terdiri dari 10 digit angka." : null,
    kelas: !/^\d{1,2}[A-Z]?$/.test(kelas) ? "Contoh penulisan kelas: 5A." : null,
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.nama || errors.nisn || errors.kelas) return;
    if (addStudents([{ nama: nama.trim(), nisn, kelas, jenisKelamin: jk }]) === 0) {
      setError("NISN ini sudah terdaftar.");
      return;
    }
    onAdded(nama.trim());
  }

  return (
    <Modal title="Tambah Siswa" description="Siswa yang ditambahkan dapat dipilih orang tua/wali saat skrining." onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Nama Lengkap" htmlFor="stu-nama" required error={touched ? errors.nama : null}>
          <input id="stu-nama" value={nama} onChange={(e) => setNama(e.target.value)} className={inputClass} />
        </Field>
        <Field label="NISN" htmlFor="stu-nisn" required error={touched ? errors.nisn : null}>
          <input
            id="stu-nisn"
            value={nisn}
            inputMode="numeric"
            maxLength={10}
            onChange={(e) => {
              setNisn(e.target.value.replace(/\D/g, ""));
              setError(null);
            }}
            className={inputClass}
          />
        </Field>
        <Field label="Kelas" htmlFor="stu-kelas" required error={touched ? errors.kelas : null}>
          <input id="stu-kelas" value={kelas} maxLength={3} onChange={(e) => setKelas(e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="5A" className={inputClass} />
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
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
            Batal
          </button>
          <button type="submit" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600">
            Simpan
          </button>
        </div>
      </form>
    </Modal>
  );
}

/**
 * Impor dari file CSV (Excel → Simpan Sebagai → CSV) dengan kolom
 * Nama, NISN, Kelas, Jenis Kelamin (L/P). Baris judul otomatis dilewati.
 */
function ImportButton({ onResult }: { onResult: (r: { ok: boolean; text: string }) => void }) {
  const { addStudents } = useStore();
  const input = useRef<HTMLInputElement>(null);

  async function handle(file: File) {
    const text = await file.text();
    const rows = text
      .split(/\r?\n/)
      .map((line) => line.split(/[;,\t]/).map((v) => v.trim().replace(/^"|"$/g, "")))
      .filter((r) => r.length >= 4 && /^\d{10}$/.test(r[1]));
    const children: Omit<Child, "id">[] = rows.map(([nama, nisn, kelas, jk]) => ({
      nama,
      nisn,
      kelas: kelas.toUpperCase().replace(/^KELAS\s*/, ""),
      jenisKelamin: /^p/i.test(jk) ? "P" : "L",
    }));
    if (children.length === 0) {
      onResult({ ok: false, text: "Tidak ada baris yang valid. Gunakan kolom: Nama, NISN (10 digit), Kelas, Jenis Kelamin (L/P)." });
      return;
    }
    const added = addStudents(children);
    const skipped = children.length - added;
    onResult({ ok: true, text: `${added} siswa berhasil diimpor${skipped ? `, ${skipped} dilewati karena NISN sudah terdaftar` : ""}.` });
  }

  return (
    <>
      <button
        onClick={() => input.current?.click()}
        className="rounded-lg border border-slate-200 bg-white px-7 py-3 font-semibold text-slate-600 transition hover:bg-slate-50"
      >
        Impor Excel
      </button>
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handle(file);
          e.target.value = "";
        }}
      />
    </>
  );
}
