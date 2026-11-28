import { useEffect, useState } from "react";
import ExportButton, { RowCheckbox } from "../../../components/school/ExportButton";
import { SessionStatusBadge } from "../../../components/school/SessionBadges";
import DataTable, { LinkButton, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { ChevronDownIcon, SearchIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination from "../../../components/ui/Pagination";
import { errorMessage } from "../../../lib/api";
import { downloadSessionsCsv } from "../../../lib/exportCsv";
import { formatTanggal } from "../../../lib/school";
import { SESSION_STATUS, fetchSesiList, type SchoolAuth, type SesiDto, type SessionStatus } from "../../../lib/schoolApi";
import { serverPager } from "../../../lib/serverPager";
import { useApi } from "../../../lib/useApi";

const PER_PAGE = 10;

interface Props {
  token: SchoolAuth;
  onOpen: (sessionId: number) => void;
  /** Judul & subjudul halaman; bawaan untuk menu Hasil Skrining akun sekolah. */
  title?: string;
  subtitle?: string;
  breadcrumb?: React.ReactNode;
  /** Tampilkan filter status sesi (dipakai di detail sekolah super admin). */
  statusFilter?: boolean;
}

export default function ResultsListScreen({
  token,
  onOpen,
  title = "Hasil Sesi Skrining",
  subtitle = "Laporan detail performa & indikasi awal siswa hasil skrining.",
  breadcrumb,
  statusFilter,
}: Props) {
  const [status, setStatus] = useState<SessionStatus | "">("");
  /** Tanggal dalam format input date (YYYY-MM-DD). */
  const [tanggal, setTanggal] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  /** Sesi yang dicentang, tetap tersimpan saat pindah halaman. */
  const [selected, setSelected] = useState<Map<number, SesiDto>>(new Map());
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Pencarian ditunda 300 ms agar tidak memanggil API di setiap ketukan.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, loading, error, reload } = useApi(
    (signal) => fetchSesiList(token, { page, limit: PER_PAGE, search, tanggal, status }, signal),
    [token, page, search, tanggal, status],
  );
  const rows = data?.items ?? [];

  function toggle(rowsToSet: SesiDto[], on: boolean) {
    setSelected((prev) => {
      const next = new Map(prev);
      for (const s of rowsToSet) {
        if (on) next.set(s.id, s);
        else next.delete(s.id);
      }
      return next;
    });
  }

  /** Tanpa pilihan: semua sesi yang cocok dengan filter. Dengan pilihan: hanya sesi yang dicentang. */
  async function exportCsv() {
    setExporting(true);
    setExportError(null);
    try {
      let sesi = [...selected.values()];
      if (sesi.length === 0) {
        for (let p = 1; ; p++) {
          const res = await fetchSesiList(token, { page: p, limit: 100, search, tanggal, status });
          sesi.push(...res.items);
          if (p >= res.pagination.totalPages) break;
        }
      }
      sesi = sesi.sort((a, b) => b.waktu_mulai.localeCompare(a.waktu_mulai));
      await downloadSessionsCsv(token, sesi, `hasil-skrining-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err) {
      setExportError(errorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  const pageSelected = rows.filter((s) => selected.has(s.id)).length;

  const columns: Column<SesiDto>[] = [
    {
      key: "pilih",
      header: (
        <RowCheckbox
          label="Pilih semua sesi di halaman ini"
          checked={rows.length > 0 && pageSelected === rows.length}
          indeterminate={pageSelected > 0}
          onChange={(on) => toggle(rows, on)}
        />
      ),
      card: "hidden",
      className: "w-10",
      cell: (s) => <RowCheckbox label={`Pilih sesi ${s.kode}`} checked={selected.has(s.id)} onChange={(on) => toggle([s], on)} />,
    },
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
      <PageHeader breadcrumb={breadcrumb} title={title} subtitle={subtitle} />

      <Card className="mt-6 flex min-h-[4.25rem] flex-wrap items-center gap-3 p-4">
        {selected.size > 0 ? (
          <>
            <span className="text-sm font-semibold text-slate-900">{selected.size} sesi dipilih</span>
            <div className="ml-auto flex gap-2">
              <button
                onClick={() => setSelected(new Map())}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Batal
              </button>
              <ExportButton primary busy={exporting} onClick={exportCsv} />
            </div>
          </>
        ) : (
          <>
            {statusFilter && (
              <div className="relative">
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as SessionStatus | "");
                    setPage(1);
                  }}
                  aria-label="Filter status sesi"
                  className="appearance-none rounded-lg border border-slate-200 bg-white py-2 pr-8 pl-3 text-sm text-slate-700 outline-none focus:border-[#3159DB]"
                >
                  <option value="">Semua Status</option>
                  {(Object.keys(SESSION_STATUS) as SessionStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {SESSION_STATUS[s].label}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              </div>
            )}
            <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
              <input
                type="date"
                value={tanggal}
                onChange={(e) => {
                  setTanggal(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter tanggal"
                className="bg-transparent text-slate-700 outline-none"
              />
              {tanggal && (
                <button onClick={() => setTanggal("")} className="text-xs text-slate-400 hover:text-slate-600">
                  Reset
                </button>
              )}
            </label>
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm sm:max-w-xs">
              <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari kode atau nama sesi..."
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate-400"
              />
            </label>
            <div className="ml-auto">
              <ExportButton busy={exporting} onClick={exportCsv} />
            </div>
          </>
        )}
      </Card>

      {exportError && <ErrorBanner message={exportError} className="mt-4" />}

      <Card className="mt-4 p-3 sm:p-5">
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
