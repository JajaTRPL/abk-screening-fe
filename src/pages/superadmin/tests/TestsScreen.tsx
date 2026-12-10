import { useEffect, useState } from "react";
import ActiveBadge from "../../../components/ui/ActiveBadge";
import DataTable, { LinkButton, SortHeader, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import FilterSelect from "../../../components/ui/FilterSelect";
import { Card } from "../../../components/ui/Form";
import { SearchIcon } from "../../../components/ui/Icons";
import Modal from "../../../components/ui/Modal";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination from "../../../components/ui/Pagination";
import StartButton from "../../../components/ui/StartButton";
import { notifyCorner as toast } from "../../../lib/notify";
import { errorMessage } from "../../../lib/api";
import { serverPager } from "../../../lib/serverPager";
import { testLevelLabel } from "../../../lib/superadmin";
import { deleteTest, fetchTests, type TestListItem, type TestListQuery } from "../../../lib/testsApi";
import { useApi } from "../../../lib/useApi";
import TestFormModal from "./TestFormModal";

const PER_PAGE = 10;

type SortKey = Extract<TestListQuery["sortBy"], "nama" | "level" | "created_at">;

interface Props {
  token: string;
  onOpen: (id: number) => void;
}

export default function TestsScreen({ token, onOpen }: Props) {
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: "created_at", asc: false }); // terbaru di atas
  const [level, setLevel] = useState<1 | 2 | "">("");
  const [status, setStatus] = useState<"aktif" | "nonaktif" | "">("");
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<TestListItem | null>(null);
  const [busy, setBusy] = useState(false);

  // Pencarian ditunda 300 ms agar tidak memanggil API di setiap ketukan.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, loading, error, reload } = useApi(
    (signal) => fetchTests(token, { page, limit: PER_PAGE, search, level, status, sortBy: sort.key, sortOrder: sort.asc ? "asc" : "desc" }, signal),
    [token, page, search, level, status, sort.key, sort.asc],
  );
  const rows = data?.items ?? [];
  const pager = serverPager(data?.pagination, rows.length);

  const toggleSort = (key: SortKey) => {
    setSort((s) => ({ key, asc: s.key === key ? !s.asc : true }));
    setPage(1);
  };

  async function hapus(t: TestListItem) {
    setBusy(true);
    try {
      await deleteTest(token, t.id);
      toast.success("Tes skrining berhasil dihapus permanen");
      setDeleting(null);
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast.error("Tes skrining gagal dihapus. Terjadi kesalahan saat memproses penghapusan", errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<TestListItem>[] = [
    {
      key: "nama",
      header: <SortHeader label="Nama Tes" active={sort.key === "nama"} onClick={() => toggleSort("nama")} />,
      card: "title",
      cell: (t) => (
        <span title={t.nama} className="line-clamp-2 font-semibold text-slate-900 lg:line-clamp-1 lg:max-w-md">
          {t.nama}
        </span>
      ),
    },
    {
      key: "level",
      header: <SortHeader label="Level" active={sort.key === "level"} onClick={() => toggleSort("level")} />,
      cell: (t) => <span className="whitespace-nowrap text-slate-600">{testLevelLabel(t.level)}</span>,
    },
    {
      key: "jumlah",
      header: "Jumlah Pertanyaan",
      cell: (t) => <span className="whitespace-nowrap text-slate-600">{t.jumlah_pertanyaan} Pertanyaan</span>,
    },
    { key: "status", header: "Status", card: "badge", cell: (t) => <ActiveBadge aktif={t.aktif} /> },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (t) => (
        <span className="inline-flex gap-3">
          <LinkButton onClick={() => onOpen(t.id)}>Detail</LinkButton>
          <LinkButton danger onClick={() => setDeleting(t)}>
            Hapus
          </LinkButton>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Tes Skrining"
        subtitle="Kelola tes skrining yang tersedia untuk sekolah."
        action={<StartButton label="Buat Tes Skrining" onClick={() => setCreating(true)} />}
      />

      <Card className="mt-6 flex flex-wrap gap-2 p-3">
        <FilterSelect
          label="Filter level"
          value={String(level)}
          onChange={(v) => {
            setLevel(v === "" ? "" : (Number(v) as 1 | 2));
            setPage(1);
          }}
          options={[["", "Semua Level"], ["1", "Level 1"], ["2", "Level 2"]]}
        />
        <FilterSelect
          label="Filter status"
          value={status}
          onChange={(v) => {
            setStatus(v as typeof status);
            setPage(1);
          }}
          options={[["", "Semua Status"], ["aktif", "Aktif"], ["nonaktif", "Nonaktif"]]}
        />
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 sm:max-w-sm">
          <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama tes..."
            aria-label="Cari tes skrining"
            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
          />
        </label>
      </Card>

      <Card className="mt-4 p-2 sm:p-4">
        {error ? (
          <ErrorBanner message={error} onRetry={reload} />
        ) : (
          <div className={loading && data ? "opacity-60 transition" : ""}>
            <DataTable
              rows={rows}
              columns={columns}
              rowKey={(t) => String(t.id)}
              empty={loading ? "Memuat tes skrining..." : search || level || status ? "Tidak ada tes yang cocok." : "Belum ada tes skrining."}
            />
          </div>
        )}
        <Pagination {...pager} unit="data" onChange={setPage} />
      </Card>

      {creating && (
        <TestFormModal
          token={token}
          onClose={() => setCreating(false)}
          onSaved={(id) => {
            setCreating(false);
            onOpen(id);
          }}
        />
      )}

      {deleting && (
        <Modal title="Hapus Tes Skrining?" onClose={() => setDeleting(null)}>
          <p className="truncate text-sm font-semibold text-slate-800" title={deleting.nama}>
            {deleting.nama}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            Penghapusan bersifat permanen dan tidak dapat dibatalkan. Seluruh konfigurasi tes skrining terkait akan ikut terhapus.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button onClick={() => setDeleting(null)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
              Batal
            </button>
            <button
              onClick={() => void hapus(deleting)}
              disabled={busy}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              {busy ? "Menghapus..." : "Hapus Tes"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
