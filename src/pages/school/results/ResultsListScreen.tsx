import { useMemo, useState } from "react";
import { SessionStatusBadge } from "../../../components/school/SessionBadges";
import DataTable, { LinkButton, type Column } from "../../../components/ui/DataTable";
import { Card } from "../../../components/ui/Form";
import { SearchIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination, { usePagination } from "../../../components/ui/Pagination";
import { formatTanggal } from "../../../lib/school";
import type { ScreeningSession } from "../../../lib/session";
import { useStore } from "../../../store/context";

export default function ResultsListScreen({ onOpen }: { onOpen: (sessionId: string) => void }) {
  const { sessions } = useStore();
  /** Tanggal dalam format input date (YYYY-MM-DD). */
  const [tanggal, setTanggal] = useState("");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions
      .filter(
        (s) =>
          (!tanggal || toInputDate(s.tanggal) === tanggal) &&
          (!q || s.nama.toLowerCase().includes(q) || s.kode.toLowerCase().includes(q) || s.instrumen.toLowerCase().includes(q)),
      )
      .sort((a, b) => b.tanggal.getTime() - a.tanggal.getTime());
  }, [sessions, tanggal, query]);
  const pager = usePagination(rows, 10);

  const columns: Column<ScreeningSession>[] = [
    { key: "kode", header: "ID Sesi", cell: (s) => <span className="font-bold text-slate-900">{s.kode}</span> },
    { key: "nama", header: "Nama Sesi Skrining", card: "title", cell: (s) => <span className="text-slate-700 lg:font-normal">{s.nama}</span> },
    { key: "tanggal", header: "Tanggal", cell: (s) => <span className="whitespace-nowrap text-slate-600">{formatTanggal(s.tanggal)}</span> },
    { key: "peserta", header: "Peserta", cell: (s) => <span className="whitespace-nowrap text-slate-600">{s.students.length} Siswa</span> },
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
            onChange={(e) => setTanggal(e.target.value)}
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
            placeholder="Cari kode sesi atau tes..."
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate-400"
          />
        </label>
      </Card>

      <Card className="mt-10 p-3 sm:p-7">
        <DataTable rows={pager.slice} columns={columns} rowKey={(s) => s.id} empty="Tidak ada sesi yang cocok." />
        <Pagination {...pager} unit="data" onChange={pager.setPage} />
      </Card>
    </>
  );
}

function toInputDate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
