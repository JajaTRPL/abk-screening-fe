import { useEffect, useState } from "react";
import StatCard from "../../../components/school/StatCard";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import DataTable, { LinkButton, type Column } from "../../../components/ui/DataTable";
import { ArrowRightIcon, FolderIcon, PlusIcon, SearchIcon, UsersIcon } from "../../../components/ui/Icons";
import { ConfirmDialog } from "../../../components/ui/Modal";
import PageHeader from "../../../components/ui/PageHeader";
import { errorMessage } from "../../../lib/api";
import Pagination from "../../../components/ui/Pagination";
import { JENIS_KELAMIN, deleteKelas, fetchKelas, fetchSiswa, type KelasDto, type SiswaDto } from "../../../lib/schoolApi";
import { serverPager } from "../../../lib/serverPager";
import { useApi } from "../../../lib/useApi";
import { KelasFormModal } from "./StudentForms";

interface Props {
  token: string;
  /** Pesan sukses dari halaman sebelumnya, mis. setelah menambah siswa. */
  initialNotice?: string;
  onOpenClass: (kelas: KelasDto) => void;
  onOpenStudent: (siswa: SiswaDto) => void;
  onAddStudent: (kelasList: KelasDto[]) => void;
  onImport: () => void;
}

type Notice = { ok: boolean; text: string } | null;

const btnPrimary = "rounded-lg bg-[#3159DB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8]";

export default function StudentsScreen({ token, initialNotice, onOpenClass, onOpenStudent, onAddStudent, onImport }: Props) {
  const { data, loading, error, reload } = useApi((signal) => fetchKelas(token, signal), [token]);
  const [editingKelas, setEditingKelas] = useState<KelasDto | "new" | null>(null);
  const [deletingKelas, setDeletingKelas] = useState<KelasDto | null>(null);
  const [notice, setNotice] = useState<Notice>(initialNotice ? { ok: true, text: initialNotice } : null);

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
              <button onClick={tambahSiswa} className={`inline-flex items-center gap-1.5 ${btnPrimary}`}>
                <PlusIcon className="h-4 w-4" />
                Tambah Siswa
              </button>
            </div>
          )
        }
      />

      {notice && (
        <p className={`mt-4 whitespace-pre-line rounded-lg px-4 py-3 text-sm ${notice.ok ? "bg-emerald-50 text-emerald-800" : "bg-orange-50 text-orange-800"}`}>
          {notice.text}
        </p>
      )}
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

      {!kosong && <StudentSearch token={token} onOpenStudent={onOpenStudent} />}

      {(!kosong || kelas.length > 0) && (
        <Card className="mt-4 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">Daftar Kelas</h2>
            <button onClick={() => setEditingKelas("new")} className="inline-flex items-center gap-1 text-xs font-semibold text-[#3159DB] hover:underline">
              <PlusIcon className="h-3.5 w-3.5" />
              Tambah Kelas
            </button>
          </div>
          {kelas.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">{loading ? "Memuat kelas..." : "Belum ada kelas."}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {kelas.map((k) => (
                <li key={k.id} className="group relative rounded-xl bg-slate-50 transition hover:bg-[#EAF0FE]/60">
                  <button onClick={() => onOpenClass(k)} className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left">
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-slate-900">Kelas {k.nama}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {k.jumlah_siswa} siswa · TA {k.tahun_ajaran}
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

/** Pencarian siswa lintas kelas; hasilnya tampil di bawah kotak cari. */
function StudentSearch({ token, onOpenStudent }: { token: string; onOpenStudent: (s: SiswaDto) => void }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, loading } = useApi(
    async (signal) => (search ? fetchSiswa(token, { search, page, limit: 10 }, signal) : null),
    [token, search, page],
  );
  const rows = data?.items ?? [];

  const columns: Column<SiswaDto>[] = [
    {
      key: "nama",
      header: "Nama Lengkap",
      card: "title",
      cell: (c) => (
        <button onClick={() => onOpenStudent(c)} className="text-left font-semibold text-[#3159DB] hover:underline">
          {c.nama}
        </button>
      ),
    },
    { key: "nisn", header: "NISN", cell: (c) => <span className="text-slate-600">{c.nisn}</span> },
    { key: "kelas", header: "Kelas", cell: (c) => <span className="text-slate-600">{c.kelas.nama}</span> },
    { key: "jk", header: "Jenis Kelamin", cell: (c) => <span className="text-slate-600">{JENIS_KELAMIN[c.jenis_kelamin]}</span> },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (c) => <LinkButton onClick={() => onOpenStudent(c)}>Lihat Detail</LinkButton>,
    },
  ];

  return (
    <Card className="mt-4 p-4">
      <label className="flex max-w-sm items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
        <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama siswa atau NISN..."
          aria-label="Cari siswa"
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate-400"
        />
      </label>
      {search && (
        <div className="mt-4">
          <DataTable rows={rows} columns={columns} rowKey={(c) => String(c.id)} empty={loading ? "Mencari siswa..." : "Tidak ada siswa yang cocok."} />
          {rows.length > 0 && <Pagination {...serverPager(data?.pagination, rows.length)} unit="siswa" onChange={setPage} />}
        </div>
      )}
    </Card>
  );
}
