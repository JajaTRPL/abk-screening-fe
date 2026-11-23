import { useRef, useState } from "react";
import StatCard from "../../../components/school/StatCard";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { ArrowRightIcon, FolderIcon, UsersIcon } from "../../../components/ui/Icons";
import { ConfirmDialog } from "../../../components/ui/Modal";
import PageHeader from "../../../components/ui/PageHeader";
import { ApiError } from "../../../lib/auth";
import { errorMessage } from "../../../lib/api";
import { createSiswa, deleteKelas, fetchKelas, type JenisKelamin, type KelasDto } from "../../../lib/schoolApi";
import { useApi } from "../../../lib/useApi";
import { KelasFormModal, SiswaFormModal } from "./StudentForms";

interface Props {
  token: string;
  onOpenClass: (kelas: KelasDto) => void;
}

type Notice = { ok: boolean; text: string } | null;

export default function StudentsScreen({ token, onOpenClass }: Props) {
  const { data, loading, error, reload } = useApi((signal) => fetchKelas(token, signal), [token]);
  const [addingSiswa, setAddingSiswa] = useState(false);
  const [editingKelas, setEditingKelas] = useState<KelasDto | "new" | null>(null);
  const [deletingKelas, setDeletingKelas] = useState<KelasDto | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const kelas = data ?? [];
  const totalSiswa = kelas.reduce((n, k) => n + k.jumlah_siswa, 0);

  async function hapusKelas(k: KelasDto) {
    setDeletingKelas(null);
    try {
      await deleteKelas(token, k.id);
      setNotice({ ok: true, text: `Kelas ${k.nama} dihapus.` });
      reload();
    } catch (err) {
      setNotice({ ok: false, text: errorMessage(err) });
    }
  }

  return (
    <>
      <PageHeader
        title="Kelola Siswa"
        subtitle="Kelola kelas dan data siswa yang terdaftar di sekolah."
        action={
          <div className="flex flex-wrap gap-4">
            <ImportButton
              token={token}
              kelas={kelas}
              onResult={(n) => {
                setNotice(n);
                reload();
              }}
            />
            <button
              onClick={() => setEditingKelas("new")}
              className="rounded-lg border border-brand-300 bg-white px-7 py-3 font-semibold text-brand-600 transition hover:bg-brand-50"
            >
              Tambah Kelas
            </button>
            <button
              onClick={() => setAddingSiswa(true)}
              className="rounded-lg bg-brand-500 px-7 py-3 font-semibold text-white transition hover:bg-brand-600"
            >
              Tambah Siswa
            </button>
          </div>
        }
      />

      {notice && (
        <p className={`mt-6 whitespace-pre-line rounded-lg px-4 py-3 text-sm ${notice.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
          {notice.text}
        </p>
      )}
      {error && <ErrorBanner message={error} onRetry={reload} className="mt-6" />}

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <StatCard value={data ? totalSiswa : "–"} label="Total Siswa" caption="Siswa yang terdaftar di sekolah" tone="text-brand-500" icon={<UsersIcon className="h-7 w-7 text-brand-500" />} />
        <StatCard value={data ? kelas.length : "–"} label="Total Kelas" caption="Kelas yang terdaftar di sekolah" tone="text-emerald-600" icon={<FolderIcon className="h-7 w-7 text-emerald-600" />} />
      </div>

      <Card className="mt-10 p-4 sm:p-7">
        <h2 className="text-xl font-bold text-slate-900">Daftar Kelas</h2>
        {kelas.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            {loading ? "Memuat kelas..." : "Belum ada kelas. Tambahkan kelas terlebih dahulu, lalu tambahkan siswa."}
          </p>
        ) : (
          <ul className="mt-6 space-y-5">
            {kelas.map((k) => (
              <li key={k.id} className="flex items-stretch gap-3">
                <button
                  onClick={() => onOpenClass(k)}
                  className="flex min-w-0 flex-1 items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-6 py-6 text-left transition hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <span className="min-w-0">
                    <span className="block text-lg font-bold text-slate-900">Kelas {k.nama}</span>
                    <span className="mt-1 block text-slate-500">
                      {k.jumlah_siswa} siswa · TA {k.tahun_ajaran}
                    </span>
                  </span>
                  <ArrowRightIcon className="h-5 w-5 shrink-0 text-brand-500" />
                </button>
                <div className="flex flex-col justify-center gap-2">
                  <button onClick={() => setEditingKelas(k)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50">
                    Ubah
                  </button>
                  <button
                    onClick={() => setDeletingKelas(k)}
                    disabled={k.jumlah_siswa > 0}
                    title={k.jumlah_siswa > 0 ? "Kelas yang masih memiliki siswa tidak dapat dihapus" : undefined}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
                  >
                    Hapus
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {addingSiswa && (
        <SiswaFormModal
          token={token}
          siswa={null}
          kelasList={kelas}
          onClose={() => setAddingSiswa(false)}
          onSaved={(s) => {
            setAddingSiswa(false);
            setNotice({ ok: true, text: `${s.nama} berhasil ditambahkan ke kelas ${s.kelas.nama}.` });
            reload();
          }}
        />
      )}
      {editingKelas && (
        <KelasFormModal
          token={token}
          kelas={editingKelas === "new" ? null : editingKelas}
          onClose={() => setEditingKelas(null)}
          onSaved={(k) => {
            setEditingKelas(null);
            setNotice({ ok: true, text: `Kelas ${k.nama} tersimpan.` });
            reload();
          }}
        />
      )}
      {deletingKelas && (
        <ConfirmDialog
          title={`Hapus kelas ${deletingKelas.nama}?`}
          message="Kelas yang dihapus tidak dapat dikembalikan."
          confirmLabel="Ya, Hapus"
          onCancel={() => setDeletingKelas(null)}
          onConfirm={() => void hapusKelas(deletingKelas)}
        />
      )}
    </>
  );
}

/** "2017-03-14" atau "14/03/2017" → "2017-03-14"; selain itu null. */
function parseTanggal(v: string): string | null {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (iso) return iso[0];
  const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  return null;
}

/**
 * Impor dari file CSV (Excel → Simpan Sebagai → CSV) dengan kolom
 * Nama, NISN, Kelas, Jenis Kelamin (L/P), Tanggal Lahir (YYYY-MM-DD atau DD/MM/YYYY).
 * Baris judul otomatis dilewati. Kelas harus sudah dibuat; dicocokkan berdasarkan nama kelas.
 */
function ImportButton({ token, kelas, onResult }: { token: string; kelas: KelasDto[]; onResult: (n: Notice) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handle(file: File) {
    const text = await file.text();
    const rows = text
      .split(/\r?\n/)
      .map((line) => line.split(/[;,\t]/).map((v) => v.trim().replace(/^"|"$/g, "")))
      .filter((r) => r.length >= 5 && /^\d{10}$/.test(r[1]));
    if (rows.length === 0) {
      onResult({ ok: false, text: "Tidak ada baris yang valid. Gunakan kolom: Nama, NISN (10 digit), Kelas, Jenis Kelamin (L/P), Tanggal Lahir." });
      return;
    }

    // Nama kelas yang sama di beberapa tahun ajaran: pakai tahun ajaran terbaru.
    const byNama = new Map<string, KelasDto>();
    for (const k of [...kelas].sort((a, b) => a.tahun_ajaran.localeCompare(b.tahun_ajaran))) {
      byNama.set(k.nama.toUpperCase(), k);
    }

    setBusy(true);
    let added = 0;
    const gagal: string[] = [];
    for (const [nama, nisn, kelasNama, jk, tgl] of rows) {
      const k = byNama.get(kelasNama.toUpperCase().replace(/^KELAS\s*/, ""));
      const tanggal = parseTanggal(tgl);
      if (!k) {
        gagal.push(`${nama}: kelas "${kelasNama}" belum dibuat`);
        continue;
      }
      if (!tanggal) {
        gagal.push(`${nama}: tanggal lahir "${tgl}" tidak dikenali`);
        continue;
      }
      try {
        const jenis: JenisKelamin = /^p/i.test(jk) ? "P" : "L";
        await createSiswa(token, { nama, nisn, kelas_id: k.id, jenis_kelamin: jenis, tanggal_lahir: tanggal });
        added++;
      } catch (err) {
        gagal.push(`${nama}: ${err instanceof ApiError ? err.message : errorMessage(err)}`);
      }
    }
    setBusy(false);

    const detail = gagal.slice(0, 5).join("\n");
    const lebih = gagal.length > 5 ? `\n…dan ${gagal.length - 5} baris lain.` : "";
    onResult({
      ok: added > 0,
      text: `${added} siswa berhasil diimpor${gagal.length ? `, ${gagal.length} dilewati:\n${detail}${lebih}` : "."}`,
    });
  }

  return (
    <>
      <button
        onClick={() => input.current?.click()}
        disabled={busy}
        className="rounded-lg border border-slate-200 bg-white px-7 py-3 font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
      >
        {busy ? "Mengimpor..." : "Impor Excel"}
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
