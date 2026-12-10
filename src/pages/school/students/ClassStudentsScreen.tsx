import { useEffect, useState } from "react";
import DataTable, { LinkButton, SortHeader, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { ArrowLeftIcon, SearchIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination, { usePagination } from "../../../components/ui/Pagination";
import { JENIS_KELAMIN, fetchAllSiswa, fetchKelas, type KelasDto, type SiswaDto } from "../../../lib/schoolApi";
import { notifyCorner as toast } from "../../../lib/notify";
import { useApi } from "../../../lib/useApi";

interface Props {
  token: string;
  kelasId: number;
  kelasNama: string;
  /** Pesan sukses dari halaman sebelumnya, mis. setelah mengubah siswa. */
  initialNotice?: string;
  onBack: () => void;
  onImport: () => void;
  onOpenStudent: (siswa: SiswaDto) => void;
  onAddStudent: (kelasList: KelasDto[]) => void;
  onEditStudent: (siswa: SiswaDto, kelasList: KelasDto[]) => void;
}

const PER_PAGE = 10;

export default function ClassStudentsScreen({ token, kelasId, kelasNama, initialNotice, onBack, onImport, onOpenStudent, onAddStudent, onEditStudent }: Props) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");

  // Pesan dari halaman sebelumnya (mis. siswa berhasil diubah) tampil sebagai toast.
  useEffect(() => {
    if (initialNotice) toast.success(initialNotice);
  }, [initialNotice]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  // Backend mengurutkan nama A–Z tanpa pilihan urutan; siswa satu kelas diambil semua lalu diurutkan di sini
  // agar siswa yang baru ditambahkan tampil paling atas.
  const { data, loading, error, reload } = useApi(
    (signal) => fetchAllSiswa(token, signal, { kelas_id: kelasId, search }),
    [token, kelasId, search],
  );
  const [asc, setAsc] = useState<boolean | null>(null);
  // Daftar kelas untuk pilihan kelas di form tambah/ubah.
  const kelasReq = useApi((signal) => fetchKelas(token, signal), [token]);

  const sorted = [...(data ?? [])].sort((a, b) => (asc === null ? b.id - a.id : (asc ? 1 : -1) * a.nama.localeCompare(b.nama, "id")));
  const pager = usePagination(sorted, PER_PAGE);
  const rows = pager.slice;

  const columns: Column<SiswaDto>[] = [
    {
      key: "nama",
      header: (
        <SortHeader
          label="Nama Lengkap"
          active={asc !== null}
          onClick={() => {
            setAsc((v) => (v === null ? true : !v));
            pager.setPage(1);
          }}
        />
      ),
      card: "title",
      cell: (c) => (
        <button onClick={() => onOpenStudent(c)} className="text-left font-semibold text-[#3159DB] hover:underline">
          {c.nama}
        </button>
      ),
    },
    { key: "nisn", header: "NISN", cell: (c) => <span className="text-slate-600">{c.nisn}</span> },
    { key: "jk", header: "Jenis Kelamin", cell: (c) => <span className="text-slate-600">{JENIS_KELAMIN[c.jenis_kelamin]}</span> },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (c) => <LinkButton onClick={() => onEditStudent(c, kelasReq.data ?? [])}>Edit</LinkButton>,
    },
  ];

  return (
    <>
      <button onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        Kembali ke Kelola Siswa
      </button>
      <PageHeader
        title={`Kelas ${kelasNama}`}
        subtitle={data ? `${data.length} siswa` : "Memuat siswa..."}
        action={
          <div className="flex flex-wrap gap-2">
            <button onClick={onImport} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">
              Impor Excel
            </button>
            <button
              onClick={() => onAddStudent(kelasReq.data ?? [])}
              className="rounded-lg bg-[#3159DB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8]"
            >
              Tambah Siswa
            </button>
          </div>
        }
      />

      <Card className="mt-6 p-4">
        <label className="flex max-w-xs items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
          <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama siswa atau NISN..."
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate-400"
          />
        </label>
      </Card>

      <Card className="mt-4 p-3 sm:p-5">
        {error ? (
          <ErrorBanner message={error} onRetry={reload} />
        ) : (
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(c) => String(c.id)}
            empty={loading ? "Memuat siswa..." : search ? "Tidak ada siswa yang cocok." : "Belum ada siswa di kelas ini."}
          />
        )}
        {sorted.length > 0 && <Pagination {...pager} unit="data" onChange={pager.setPage} />}
      </Card>
    </>
  );
}
