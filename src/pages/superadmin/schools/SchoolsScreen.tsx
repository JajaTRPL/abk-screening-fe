import { useEffect, useState } from "react";
import ActiveBadge from "../../../components/ui/ActiveBadge";
import DataTable, { LinkButton, SortHeader, type Column } from "../../../components/ui/DataTable";
import { Card } from "../../../components/ui/Form";
import { ChevronDownIcon, SearchIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination from "../../../components/ui/Pagination";
import StartButton from "../../../components/ui/StartButton";
import { formatTanggal } from "../../../lib/school";
import type { SchoolAccount } from "../../../lib/superadmin";
import { fetchSchools, type SchoolQuery } from "../../../lib/superadminApi";
import { useApi } from "../../../lib/useApi";
import SchoolFormModal from "./SchoolFormModal";

const PER_PAGE = 10;

type SortKey = SchoolQuery["sortBy"];

export default function SchoolsScreen({ token }: { token: string }) {
  const [status, setStatus] = useState<"" | "aktif" | "nonaktif">("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: "created_at", asc: false });
  // null = modal tertutup, "new" = tambah, objek = edit
  const [editing, setEditing] = useState<SchoolAccount | "new" | null>(null);

  // Pencarian ditunda 300 ms agar tidak memanggil API di setiap ketukan.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, loading, error, reload } = useApi(
    (signal) =>
      fetchSchools(
        token,
        { page, limit: PER_PAGE, search, status, sortBy: sort.key, sortOrder: sort.asc ? "asc" : "desc" },
        signal,
      ),
    [token, page, search, status, sort.key, sort.asc],
  );

  const rows = data?.items ?? [];
  const total = data?.pagination.total ?? 0;
  const pages = data?.pagination.totalPages ?? 1;
  const from = total === 0 ? 0 : (page - 1) * PER_PAGE + 1;

  const toggleSort = (key: SortKey) => {
    setSort((s) => ({ key, asc: s.key === key ? !s.asc : key === "nama" }));
    setPage(1);
  };

  const columns: Column<SchoolAccount>[] = [
    {
      key: "nama",
      header: <SortHeader label="Nama Sekolah" active={sort.key === "nama"} onClick={() => toggleSort("nama")} />,
      card: "title",
      cell: (s) => <span className="font-semibold text-slate-900">{s.nama}</span>,
    },
    { key: "status", header: "Status", card: "badge", cell: (s) => <ActiveBadge aktif={s.aktif} /> },
    { key: "sesi", header: "Total Sesi", cell: (s) => <span className="text-slate-600">{s.totalSesi} Sesi</span> },
    {
      key: "tanggal",
      header: <SortHeader label="Tanggal Ditambahkan" active={sort.key === "created_at"} onClick={() => toggleSort("created_at")} />,
      cell: (s) => <span className="whitespace-nowrap text-slate-600">{formatTanggal(s.ditambahkan)}</span>,
    },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right",
      cell: (s) => <LinkButton onClick={() => setEditing(s)}>Edit</LinkButton>,
    },
  ];

  return (
    <>
      <PageHeader
        title="Kelola Sekolah"
        subtitle="Kelola akun dan data sekolah yang terdaftar."
        action={<StartButton label="Tambah Sekolah" onClick={() => setEditing("new")} />}
      />

      <Card className="mt-6 flex flex-wrap gap-2 p-3">
        <div className="relative">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as typeof status);
            setPage(1);
          }}
          aria-label="Filter status"
          className="appearance-none rounded-lg border border-slate-200 bg-white py-1.5 pl-3 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-brand-500"
        >
          <option value="">Semua Status</option>
          <option value="aktif">Aktif</option>
          <option value="nonaktif">Nonaktif</option>
        </select>
        <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
        </div>
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 sm:max-w-sm">
          <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama sekolah..."
            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
          />
        </label>
      </Card>

      <Card className="mt-4 p-2 sm:p-4">
        {error ? (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            <span>{error}</span>
            <button onClick={reload} className="font-semibold underline">Coba lagi</button>
          </div>
        ) : (
          <div className={loading && data ? "opacity-60 transition" : ""}>
            <DataTable
              rows={rows}
              columns={columns}
              rowKey={(s) => String(s.id)}
              empty={loading ? "Memuat data sekolah..." : "Tidak ada sekolah yang cocok."}
            />
          </div>
        )}
        <Pagination
          page={page}
          pages={pages}
          from={from}
          to={from === 0 ? 0 : from + rows.length - 1}
          total={total}
          unit="data"
          onChange={setPage}
        />
      </Card>

      {editing && (
        <SchoolFormModal
          token={token}
          school={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </>
  );
}
