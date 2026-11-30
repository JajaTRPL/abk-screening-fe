import { useEffect, useState } from "react";
import StatCard from "../../../components/school/StatCard";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { ArrowRightIcon, FolderIcon, UsersIcon } from "../../../components/ui/Icons";
import { ConfirmDialog } from "../../../components/ui/Modal";
import PageHeader from "../../../components/ui/PageHeader";
import { errorMessage } from "../../../lib/api";
import { notifyCorner as toast } from "../../../lib/notify";
import { deleteKelas, fetchKelas, type KelasDto } from "../../../lib/schoolApi";
import { useApi } from "../../../lib/useApi";
import { KelasFormModal } from "./StudentForms";

interface Props {
  token: string;
  /** Pesan sukses dari halaman sebelumnya, mis. setelah menambah siswa. */
  initialNotice?: string;
  onOpenClass: (kelas: KelasDto) => void;
  onAddStudent: (kelasList: KelasDto[]) => void;
  onImport: () => void;
}

const btnPrimary = "rounded-lg bg-[#3159DB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8]";

export default function StudentsScreen({ token, initialNotice, onOpenClass, onAddStudent, onImport }: Props) {
  const { data, loading, error, reload } = useApi((signal) => fetchKelas(token, signal), [token]);
  const [editingKelas, setEditingKelas] = useState<KelasDto | "new" | null>(null);
  const [deletingKelas, setDeletingKelas] = useState<KelasDto | null>(null);
  // Pesan dari halaman sebelumnya (mis. siswa berhasil ditambah) tampil sebagai toast.
  useEffect(() => {
    if (initialNotice) toast.success(initialNotice);
  }, [initialNotice]);
  const setNotice = (n: { ok: boolean; text: string }) => (n.ok ? toast.success(n.text) : toast.error(n.text));

  const kelas = data ?? [];
  const totalSiswa = kelas.reduce((n, k) => n + k.jumlah_siswa, 0);
  const kosong = !!data && totalSiswa === 0;

  /** Siswa butuh kelas; bila belum ada kelas, buka form kelas dulu. */
  function tambahSiswa() {
    if (kelas.length === 0) {
      setNotice({ ok: false, text: "Belum ada kelas. Tambahkan kelas terlebih dahulu sebelum menambah siswa." });
      setEditingKelas("new");
      return;
    }
    onAddStudent(kelas);
  }

  async function hapusKelas(k: KelasDto) {
    setDeletingKelas(null);
    try {
      const res = await deleteKelas(token, k.id);
      setNotice({ ok: true, text: res.message });
      reload();
    } catch (err) {
      setNotice({ ok: false, text: errorMessage(err) });
    }
  }

  const importButton = (
    <button onClick={onImport} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">
      Impor Excel
    </button>
  );

  return (
    <>
      <PageHeader
        title="Kelola Siswa"
        subtitle="Kelola data siswa yang terdaftar di sekolah."
        action={
          !kosong && (
            <div className="flex flex-wrap gap-2">
              {importButton}
              <button onClick={tambahSiswa} className={btnPrimary}>
                Tambah Siswa
              </button>
            </div>
          )
        }
      />

      {error && <ErrorBanner message={error} onRetry={reload} className="mt-4" />}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <StatCard value={data ? totalSiswa : "–"} label="Total Siswa" caption="Siswa yang terdaftar di sekolah" tone="text-[#3159DB]" icon={<UsersIcon className="h-5 w-5 text-[#3159DB]" />} />
        <StatCard value={data ? kelas.length : "–"} label="Total Kelas" caption="Kelas dengan siswa terdaftar" tone="text-emerald-600" icon={<FolderIcon className="h-5 w-5 text-emerald-600" />} />
      </div>

      {kosong && (
        <Card className="mt-4 flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF0FE] text-[#3159DB]">
            <UsersIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-sm font-bold text-slate-900">Belum Ada Data Siswa</h2>
          <p className="mt-1 max-w-sm text-xs text-slate-500">Tambahkan siswa secara manual atau daftarkan siswa melalui file Excel.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {importButton}
            <button onClick={tambahSiswa} className={btnPrimary}>
              Tambah Siswa
            </button>
          </div>
        </Card>
      )}

      {(!kosong || kelas.length > 0) && (
        <Card className="mt-4 p-4 sm:p-5">
          <h2 className="text-sm font-bold text-slate-900">Daftar Kelas</h2>
          {kelas.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">{loading ? "Memuat kelas..." : "Belum ada kelas."}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {kelas.map((k) => (
                <li key={k.id} className="group relative rounded-xl bg-slate-50 transition hover:bg-[#EAF0FE]/60">
                  <button onClick={() => onOpenClass(k)} className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left">
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-slate-900">Kelas {k.nama}</span>
                      <span className="mt-0.5 block text-xs text-slate-500" title={`Tahun ajaran ${k.tahun_ajaran}`}>
                        {k.jumlah_siswa} siswa
                      </span>
                    </span>
                    <ArrowRightIcon className="h-4 w-4 shrink-0 text-[#3159DB]" />
                  </button>
                  <span className="absolute top-1/2 right-11 flex -translate-y-1/2 gap-1 text-xs opacity-100 transition sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                    <button onClick={() => setEditingKelas(k)} className="rounded px-2 py-1 font-medium text-slate-500 hover:bg-white hover:text-slate-800">
                      Ubah
                    </button>
                    <button
                      onClick={() => setDeletingKelas(k)}
                      disabled={k.jumlah_siswa > 0}
                      title={k.jumlah_siswa > 0 ? "Kelas yang masih memiliki siswa tidak dapat dihapus" : undefined}
                      className="rounded px-2 py-1 font-medium text-red-600 hover:bg-white disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
                    >
                      Hapus
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {editingKelas && (
        <KelasFormModal
          token={token}
          kelas={editingKelas === "new" ? null : editingKelas}
          onClose={() => setEditingKelas(null)}
          onSaved={(_, message) => {
            setEditingKelas(null);
            setNotice({ ok: true, text: message });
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
