import { useEffect, useState } from "react";
import { SessionStatusBadge } from "../../../components/school/SessionBadges";
import DataTable, { LinkButton, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { SearchIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination from "../../../components/ui/Pagination";
import { formatTanggal } from "../../../lib/school";
import { fetchSesiList, type SesiDto } from "../../../lib/schoolApi";
import { serverPager } from "../../../lib/serverPager";
import { useApi } from "../../../lib/useApi";

const PER_PAGE = 10;

export default function ResultsListScreen({ token, onOpen }: { token: string; onOpen: (sessionId: number) => void }) {
  /** Tanggal dalam format input date (YYYY-MM-DD). */
  const [tanggal, setTanggal] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Pencarian ditunda 300 ms agar tidak memanggil API di setiap ketukan.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, loading, error, reload } = useApi(
    (signal) => fetchSesiList(token, { page, limit: PER_PAGE, search, tanggal }, signal),
    [token, page, search, tanggal],
  );
  const rows = data?.items ?? [];

  const columns: Column<SesiDto>[] = [
    { key: "kode", header: "ID Sesi", cell: (s) => <span className="font-bold text-slate-900">{s.kode}</span> },
    { key: "nama", header: "Nama Sesi Skrining", card: "title", cell: (s) => <span className="text-slate-700 lg:font-normal">{s.nama}</span> },
    { key: "tanggal", header: "Tanggal", cell: (s) => <span className="whitespace-nowrap text-slate-600">{formatTanggal(new Date(s.waktu_mulai))}</span> },
    { key: "peserta", header: "Peserta", cell: (s) => <span className="whitespace-nowrap text-slate-600">{s.jumlah_peserta} Siswa</span> },
    { key: "status", header: "Status", card: "badge", cell: (s) => <SessionStatusBadge status={s.status} /> },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (s) => <LinkButton onClick={() => onOpen(s.id)}>Lihat Hasil</LinkButton>,
    },
  ];

  return (
    <>
      <PageHeader title="Hasil Sesi Skrining" subtitle="Laporan detail performa & indikasi awal siswa hasil skrining." />

      <Card className="mt-10 flex flex-wrap gap-5 p-5">
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5">
          <span className="sr-only">Pilih Tanggal</span>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => {
              setTanggal(e.target.value);
              setPage(1);
            }}
            aria-label="Pilih tanggal"
            className="bg-transparent text-slate-700 outline-none"
          />
          {tanggal && (
            <button onClick={() => setTanggal("")} className="text-sm text-slate-400 hover:text-slate-600">
              Reset
            </button>
          )}
        </label>
        <label className="flex min-w-0 flex-1 items-center gap-3 rounded-lg bg-slate-50 px-4 py-2.5 sm:max-w-sm">
          <SearchIcon className="h-5 w-5 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode atau nama sesi..."
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate-400"
          />
        </label>
      </Card>

      <Card className="mt-10 p-3 sm:p-7">
        {error ? (
          <ErrorBanner message={error} onRetry={reload} />
        ) : (
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(s) => String(s.id)}
            empty={loading ? "Memuat sesi..." : "Tidak ada sesi yang cocok."}
          />
        )}
        <Pagination {...serverPager(data?.pagination, rows.length)} unit="data" onChange={setPage} />
      </Card>
    </>
  );
}
