import { useState } from "react";
import ExportButton, { RowCheckbox } from "../../../components/school/ExportButton";
import { SessionStatusBadge } from "../../../components/school/SessionBadges";
import DataTable, { LinkButton, SortHeader, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { CalendarIcon, ChevronDownIcon, SearchIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination, { usePagination } from "../../../components/ui/Pagination";
import { errorMessage } from "../../../lib/api";
import { downloadSessionsCsv } from "../../../lib/exportCsv";
import { MAKS_SESI_EKSPOR, eksporBanyakSesiZip } from "../../../lib/exportPdf";
import { formatTanggal, tanggalSesi } from "../../../lib/school";
import { SESSION_STATUS, fetchSesiList, type SchoolAuth, type SesiDto, type SessionStatus } from "../../../lib/schoolApi";
import { useApi } from "../../../lib/useApi";

const PER_PAGE = 10;
/** Backend belum mendukung cari/filter tanggal/urutkan, jadi daftar diambil sekaligus (maks. 100) lalu diolah di sini. */
const FETCH_LIMIT = 100;

const isoTanggal = (s: SesiDto) => s.tanggal_pelaksanaan.slice(0, 10);

interface Props {
  token: SchoolAuth;
  onOpen: (sessionId: number) => void;
  /** Judul & subjudul halaman; bawaan untuk menu Hasil Skrining akun sekolah. */
  title?: string;
  subtitle?: string;
  breadcrumb?: React.ReactNode;
  /** Tampilkan filter status sesi (bawaan: ya). */
  statusFilter?: boolean;
}

export default function ResultsListScreen({
  token,
  onOpen,
  title = "Hasil Sesi Skrining",
  subtitle = "Laporan detail performa & indikasi awal siswa hasil skrining.",
  breadcrumb,
  statusFilter = true,
}: Props) {
  const [status, setStatus] = useState<SessionStatus | "">("");
  const [query, setQuery] = useState("");
  const [tanggal, setTanggal] = useState("");
  const [asc, setAsc] = useState<boolean | null>(null);
  /** Sesi yang dicentang, tetap tersimpan saat pindah halaman. */
  const [selected, setSelected] = useState<Map<number, SesiDto>>(new Map());
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const { data, loading, error, reload } = useApi(
    (signal) => fetchSesiList(token, { page: 1, limit: FETCH_LIMIT, status }, signal),
    [token, status],
  );
  const q = query.trim().toLowerCase();
  const filtered = (data?.items ?? [])
    .filter((s) => !q || s.kode.toLowerCase().includes(q) || s.nama.toLowerCase().includes(q) || s.tes.nama.toLowerCase().includes(q))
    .filter((s) => !tanggal || isoTanggal(s) === tanggal)
    // Bawaan: sesi yang terakhir dibuat di atas. Klik kolom Tanggal untuk urut tanggal.
    .sort((a, b) => (asc === null ? b.id - a.id : (asc ? 1 : -1) * isoTanggal(a).localeCompare(isoTanggal(b)) || b.id - a.id));
  const pager = usePagination(filtered, PER_PAGE);
  const rows = pager.slice;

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
      // Tanpa pilihan: semua sesi yang tampil sesuai cari/tanggal/status.
      let sesi = selected.size ? [...selected.values()] : filtered;
      sesi = sesi.sort((a, b) => b.tanggal_pelaksanaan.localeCompare(a.tanggal_pelaksanaan) || b.id - a.id);
      // Akun sekolah: ZIP berisi satu PDF per sesi dari backend (maks. 10 sesi). Super admin: CSV di browser.
      if (typeof token === "string") {
        if (sesi.length === 0) throw new Error("Tidak ada sesi untuk diekspor.");
        if (sesi.length > MAKS_SESI_EKSPOR)
          throw new Error(`Maksimal ${MAKS_SESI_EKSPOR} sesi sekali ekspor. Centang sesi yang ingin diekspor (saat ini ${sesi.length}).`);
        await eksporBanyakSesiZip(token, sesi.map((x) => x.id));
        return;
      }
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
    { key: "tanggal", header: <SortHeader label="Tanggal" active={asc !== null} onClick={() => setAsc((v) => (v === null ? false : !v))} />, cell: (s) => <span className="whitespace-nowrap text-slate-600">{formatTanggal(tanggalSesi(s.tanggal_pelaksanaan))}</span> },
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
                    pager.setPage(1);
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
            {/* Tombol "Pilih Tanggal" membuka pemilih tanggal bawaan browser dari input tersembunyi. */}
            <label className="relative inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs transition hover:bg-slate-50">
              <CalendarIcon className="h-4 w-4 text-slate-500" />
              <span className={tanggal ? "text-slate-700" : "text-slate-500"}>{tanggal ? formatTanggal(tanggalSesi(tanggal)) : "Pilih Tanggal"}</span>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => {
                  setTanggal(e.target.value);
                  pager.setPage(1);
                }}
                onClick={(e) => e.currentTarget.showPicker?.()}
                aria-label="Pilih tanggal"
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
            {tanggal && (
              <button onClick={() => setTanggal("")} className="text-xs font-medium text-[#3159DB] hover:underline">
                Hapus tanggal
              </button>
            )}
            <label className="flex w-full items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 sm:w-72">
              <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  pager.setPage(1);
                }}
                placeholder="Cari kode sesi atau tes..."
                aria-label="Cari sesi"
                className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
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
        {filtered.length > 0 && <Pagination {...pager} unit="data" onChange={pager.setPage} />}
      </Card>
    </>
  );
}
