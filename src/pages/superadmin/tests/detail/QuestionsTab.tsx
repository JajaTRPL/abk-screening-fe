import { useState } from "react";
import ActiveBadge from "../../../../components/ui/ActiveBadge";
import DataTable, { LinkButton, type Column } from "../../../../components/ui/DataTable";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card } from "../../../../components/ui/Form";
import Pagination from "../../../../components/ui/Pagination";
import StartButton from "../../../../components/ui/StartButton";
import { serverPager } from "../../../../lib/serverPager";
import { fetchKategori, fetchQuestions, type QuestionDto } from "../../../../lib/testsApi";
import { useApi } from "../../../../lib/useApi";
import QuestionForm from "./QuestionForm";
import type { TabProps } from "./TestDetailScreen";

const PER_PAGE = 10;

export default function QuestionsTab({ token, test, onChanged }: TabProps) {
  const [domainId, setDomainId] = useState<number | "">("");
  const [status, setStatus] = useState<"" | "aktif" | "nonaktif">("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<QuestionDto | "new" | null>(null);

  const { data, loading, error, reload } = useApi(
    (signal) => fetchQuestions(token, test.id, { page, limit: PER_PAGE, kategori_id: domainId, status }, signal),
    [token, test.id, page, domainId, status],
  );
  // Daftar domain dipakai untuk filter dan dropdown form (Level 1).
  const { data: domains } = useApi((signal) => fetchKategori(token, signal), [token]);

  const rows = data?.items ?? [];
  const pager = serverPager(data?.pagination, rows.length);

  if (editing) {
    return (
      <QuestionForm
        token={token}
        test={test}
        question={editing === "new" ? null : editing}
        domains={domains ?? []}
        onCancel={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          reload();
          onChanged();
        }}
      />
    );
  }

  const columns: Column<QuestionDto>[] = [
    { key: "no", header: "No", card: "hidden", cell: (q) => <span className="text-slate-500">{q.nomor_urut}</span> },
    {
      key: "domain",
      header: "Domain",
      cell: (q) => <span className="font-semibold text-slate-900 lg:whitespace-nowrap">{q.kategori?.nama ?? "-"}</span>,
    },
    {
      key: "teks",
      header: "Preview Pertanyaan",
      card: "title",
      cell: (q) => (
        <span className="line-clamp-2 font-normal text-slate-700 lg:line-clamp-1 lg:max-w-lg">
          <span className="font-semibold text-slate-900 lg:hidden">{q.nomor_urut}. </span>
          {q.teks}
          {q.kondisi_pemicu != null && (
            <span className="ml-2 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">
              Bercabang
            </span>
          )}
        </span>
      ),
    },
    { key: "status", header: "Status", card: "badge", cell: (q) => <ActiveBadge aktif={q.aktif} /> },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right",
      cell: (q) => <LinkButton onClick={() => setEditing(q)}>Edit</LinkButton>,
    },
  ];

  const selectClass =
    "rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:border-brand-500";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {test.level === 1 && (
            <select
              value={domainId}
              onChange={(e) => {
                setDomainId(e.target.value ? Number(e.target.value) : "");
                setPage(1);
              }}
              aria-label="Filter domain"
              className={selectClass}
            >
              <option value="">Semua Domain</option>
              {(domains ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nama}
                </option>
              ))}
            </select>
          )}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as typeof status);
              setPage(1);
            }}
            aria-label="Filter status"
            className={selectClass}
          >
            <option value="">Semua Status</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
        </div>
        <StartButton label="Tambah Pertanyaan" onClick={() => setEditing("new")} />
      </div>

      <Card className="mt-4 p-2 sm:p-4">
        {error ? (
          <ErrorBanner message={error} onRetry={reload} />
        ) : (
          <div className={loading && data ? "opacity-60 transition" : ""}>
            <DataTable
              rows={rows}
              columns={columns}
              rowKey={(q) => String(q.id)}
              empty={loading ? "Memuat pertanyaan..." : "Belum ada pertanyaan."}
            />
          </div>
        )}
        <Pagination {...pager} unit="data" onChange={setPage} />
      </Card>
    </>
  );
}
