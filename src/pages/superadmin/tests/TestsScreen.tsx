import { useState } from "react";
import ActiveBadge from "../../../components/ui/ActiveBadge";
import DataTable, { LinkButton, SortHeader, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination from "../../../components/ui/Pagination";
import StartButton from "../../../components/ui/StartButton";
import { serverPager } from "../../../lib/serverPager";
import { testLevelLabel } from "../../../lib/superadmin";
import { fetchTests, type TestListItem, type TestListQuery } from "../../../lib/testsApi";
import { useApi } from "../../../lib/useApi";
import TestFormModal from "./TestFormModal";

const PER_PAGE = 10;

type SortKey = Extract<TestListQuery["sortBy"], "nama" | "level">;

interface Props {
  token: string;
  onOpen: (id: number) => void;
}

export default function TestsScreen({ token, onOpen }: Props) {
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: "level", asc: true });
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);

  const { data, loading, error, reload } = useApi(
    (signal) =>
      fetchTests(token, { page, limit: PER_PAGE, sortBy: sort.key, sortOrder: sort.asc ? "asc" : "desc" }, signal),
    [token, page, sort.key, sort.asc],
  );
  const rows = data?.items ?? [];
  const pager = serverPager(data?.pagination, rows.length);

  const toggleSort = (key: SortKey) => {
    setSort((s) => ({ key, asc: s.key === key ? !s.asc : true }));
    setPage(1);
  };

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
      key: "domain",
      header: "Domain",
      cell: (t) => <span className="whitespace-nowrap text-slate-600">{t.domain?.nama ?? "Lintas domain"}</span>,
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
      className: "text-right",
      cell: (t) => <LinkButton onClick={() => onOpen(t.id)}>Lihat Detail</LinkButton>,
    },
  ];

  return (
    <>
      <PageHeader
        title="Tes Skrining"
        subtitle="Kelola tes skrining yang tersedia untuk sekolah."
        action={<StartButton label="Buat Tes Skrining" onClick={() => setCreating(true)} />}
      />

      <Card className="mt-6 p-2 sm:p-4">
        {error ? (
          <ErrorBanner message={error} onRetry={reload} />
        ) : (
          <div className={loading && data ? "opacity-60 transition" : ""}>
            <DataTable
              rows={rows}
              columns={columns}
              rowKey={(t) => String(t.id)}
              empty={loading ? "Memuat tes skrining..." : "Belum ada tes skrining."}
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
    </>
  );
}
