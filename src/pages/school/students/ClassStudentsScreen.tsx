import { useEffect, useState } from "react";
import DataTable, { LinkButton, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { SearchIcon } from "../../../components/ui/Icons";
import { ConfirmDialog } from "../../../components/ui/Modal";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination from "../../../components/ui/Pagination";
import { errorMessage } from "../../../lib/api";
import { formatTanggalPanjang } from "../../../lib/school";
import { JENIS_KELAMIN, deleteSiswa, fetchKelas, fetchSiswa, type SiswaDto } from "../../../lib/schoolApi";
import { serverPager } from "../../../lib/serverPager";
import { useApi } from "../../../lib/useApi";
import { SiswaFormModal } from "./StudentForms";

interface Props {
  token: string;
  kelasId: number;
  kelasNama: string;
  onBack: () => void;
}

const PER_PAGE = 20;

export default function ClassStudentsScreen({ token, kelasId, kelasNama, onBack }: Props) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<SiswaDto | "new" | null>(null);
  const [deleting, setDeleting] = useState<SiswaDto | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, loading, error, reload } = useApi(
    (signal) => fetchSiswa(token, { kelas_id: kelasId, page, limit: PER_PAGE, search }, signal),
    [token, kelasId, page, search],
  );
  // Daftar kelas untuk pilihan pindah kelas di form ubah.
  const kelasReq = useApi((signal) => fetchKelas(token, signal), [token]);

  const rows = data?.items ?? [];
  const pager = serverPager(data?.pagination, rows.length);

  async function hapus(s: SiswaDto) {
    setDeleting(null);
    try {
      await deleteSiswa(token, s.id);
      setNotice({ ok: true, text: `${s.nama} dihapus.` });
      reload();
    } catch (err) {
      setNotice({ ok: false, text: errorMessage(err) });
    }
  }

  const columns: Column<SiswaDto & { no: number }>[] = [
    { key: "no", header: "No", card: "hidden", cell: (c) => <span className="text-slate-500">{c.no}</span> },
    { key: "nama", header: "Nama Siswa", card: "title", cell: (c) => <span className="font-semibold text-slate-900">{c.nama}</span> },
    { key: "nisn", header: "NISN", cell: (c) => <span className="text-slate-600">{c.nisn}</span> },
    { key: "jk", header: "Jenis Kelamin", cell: (c) => <span className="text-slate-600">{JENIS_KELAMIN[c.jenis_kelamin]}</span> },
    { key: "lahir", header: "Tanggal Lahir", cell: (c) => <span className="whitespace-nowrap text-slate-600">{formatTanggalPanjang(c.tanggal_lahir)}</span> },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (c) => (
        <span className="inline-flex gap-4">
          <LinkButton onClick={() => setEditing(c)}>Ubah</LinkButton>
          <button onClick={() => setDeleting(c)} className="text-sm font-semibold text-red-600 hover:underline">
            Hapus
          </button>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        breadcrumb={
          <>
            <button onClick={onBack} className="hover:text-slate-600">Kelola Siswa</button>
            <span className="mx-1.5">&gt;</span>
            <span>Kelas {kelasNama}</span>
          </>
        }
        title={`Kelas ${kelasNama}`}
        subtitle={data ? `${data.pagination.total} siswa ditemukan di kelas ini.` : "Memuat siswa..."}
        action={
          <button
            onClick={() => setEditing("new")}
            className="rounded-lg bg-brand-500 px-7 py-3 font-semibold text-white transition hover:bg-brand-600"
          >
            Tambah Siswa
          </button>
        }
      />

      {notice && (
        <p className={`mt-6 rounded-lg px-4 py-3 text-sm ${notice.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
          {notice.text}
        </p>
      )}

      <Card className="mt-10 p-3 sm:p-7">
        <label className="mb-6 flex max-w-sm items-center gap-3 rounded-lg bg-slate-50 px-4 py-3">
          <SearchIcon className="h-5 w-5 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama atau NISN..."
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate-400"
          />
        </label>
        {error ? (
          <ErrorBanner message={error} onRetry={reload} />
        ) : (
          <DataTable
            rows={rows.map((c, i) => ({ ...c, no: pager.from + i }))}
            columns={columns}
            rowKey={(c) => String(c.id)}
            empty={loading ? "Memuat siswa..." : "Tidak ada siswa yang cocok."}
          />
        )}
        <Pagination {...pager} unit="siswa" onChange={setPage} />
      </Card>

      {editing && (
        <SiswaFormModal
          token={token}
          siswa={editing === "new" ? null : editing}
          kelasList={kelasReq.data ?? []}
          defaultKelasId={kelasId}
          onClose={() => setEditing(null)}
          onSaved={(s) => {
            setEditing(null);
            setNotice({ ok: true, text: `Data ${s.nama} tersimpan.` });
            reload();
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Hapus ${deleting.nama}?`}
          message="Siswa yang sudah pernah mengikuti skrining tidak dapat dihapus."
          confirmLabel="Ya, Hapus"
          onCancel={() => setDeleting(null)}
          onConfirm={() => void hapus(deleting)}
        />
      )}
    </>
  );
}
