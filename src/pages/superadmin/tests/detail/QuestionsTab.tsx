import { useEffect, useState } from "react";
import ActiveBadge from "../../../../components/ui/ActiveBadge";
import DataTable, { LinkButton, type Column } from "../../../../components/ui/DataTable";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card } from "../../../../components/ui/Form";
import { SearchIcon } from "../../../../components/ui/Icons";
import Modal from "../../../../components/ui/Modal";
import Pagination from "../../../../components/ui/Pagination";
import StartButton from "../../../../components/ui/StartButton";
import { errorMessage } from "../../../../lib/api";
import { notifyCorner as toast } from "../../../../lib/notify";
import { serverPager } from "../../../../lib/serverPager";
import { deleteQuestion, fetchKategori, fetchQuestions, type QuestionDto } from "../../../../lib/testsApi";
import { useApi } from "../../../../lib/useApi";
import QuestionFilter, { EMPTY_FILTER, type QuestionFilterValue } from "./QuestionFilter";
import QuestionForm from "./QuestionForm";
import QuestionOrderModal from "./QuestionOrderModal";
import type { TabProps } from "./TestDetailScreen";

const PER_PAGE = 5;

export default function QuestionsTab({ token, test, onChanged }: TabProps) {
  const [filter, setFilter] = useState<QuestionFilterValue>(EMPTY_FILTER);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<QuestionDto | "new" | null>(null);
  const [deleting, setDeleting] = useState<QuestionDto | null>(null);
  const [busy, setBusy] = useState(false);
  const [ordering, setOrdering] = useState(false);

  const { status, domainId } = filter;
  const filtered = status !== "" || domainId !== "";

  // Pencarian ditunda 300 ms agar tidak memanggil API di setiap ketukan.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, loading, error, reload } = useApi(
    (signal) => fetchQuestions(token, test.id, { page, limit: PER_PAGE, kategori_id: domainId, status, search }, signal),
    [token, test.id, page, domainId, status, search],
  );
  // Daftar domain dipakai untuk filter dan dropdown form (Level 1).
  const { data: domains } = useApi((signal) => fetchKategori(token, signal), [token]);

  const rows = data?.items ?? [];
  const pager = serverPager(data?.pagination, rows.length);

  async function hapus(q: QuestionDto) {
    setBusy(true);
    try {
      await deleteQuestion(token, test.id, q.id);
      toast.success("Pertanyaan berhasil dihapus permanen");
      setDeleting(null);
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else reload();
      onChanged();
    } catch (err) {
      toast.error("Pertanyaan gagal dihapus. Terjadi kesalahan saat memproses penghapusan", errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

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
      key: "teks",
      header: "Preview Pertanyaan",
      card: "title",
      cell: (q) => (
        <span className="line-clamp-2 font-normal text-slate-600 lg:line-clamp-1 lg:max-w-md" title={q.teks}>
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
    {
      key: "domain",
      header: "Domain",
      // Level 2 menelusuri satu domain, jadi bila pertanyaan tidak membawa domain, pakai domain tes.
      cell: (q) => <span className="font-semibold text-slate-900 lg:whitespace-nowrap">{q.kategori?.nama ?? test.domain?.nama ?? "-"}</span>,
    },
    { key: "status", header: "Status", card: "badge", cell: (q) => <ActiveBadge aktif={q.aktif} /> },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (q) => (
        <span className="inline-flex gap-3">
          <LinkButton onClick={() => setEditing(q)}>Edit</LinkButton>
          <LinkButton danger onClick={() => setDeleting(q)}>
            Hapus
          </LinkButton>
        </span>
      ),
    },
  ];

  return (
    <>
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <QuestionFilter
          value={filter}
          onApply={(v) => {
            setFilter(v);
            setPage(1);
          }}
          domains={domains ?? []}
          showDomain={test.level === 1}
        />
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 sm:max-w-xs">
          <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari pertanyaan..."
            aria-label="Cari pertanyaan"
            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
          />
        </label>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOrdering(true)}
            disabled={(data?.pagination.total ?? 0) < 2}
            title={(data?.pagination.total ?? 0) < 2 ? "Butuh minimal 2 pertanyaan" : undefined}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Atur Urutan
          </button>
          <StartButton label="Tambah Pertanyaan" onClick={() => setEditing("new")} />
        </div>
      </Card>

      <Card className="mt-4 p-2 sm:p-4">
        {error ? (
          <ErrorBanner message={error} onRetry={reload} />
        ) : (
          <div className={loading && data ? "opacity-60 transition" : ""}>
            <DataTable
              rows={rows}
              columns={columns}
              rowKey={(q) => String(q.id)}
              empty={loading ? "Memuat pertanyaan..." : search || filtered ? "Tidak ada pertanyaan yang cocok." : "Belum ada pertanyaan."}
            />
          </div>
        )}
        <Pagination {...pager} unit="data" onChange={setPage} />
      </Card>

      {ordering && (
        <QuestionOrderModal
          token={token}
          testId={test.id}
          onClose={() => setOrdering(false)}
          onSaved={() => {
            setOrdering(false);
            reload();
            onChanged();
          }}
        />
      )}

      {deleting && (
        <Modal title="Hapus Pertanyaan?" onClose={() => setDeleting(null)}>
          <p className="line-clamp-1 text-sm font-medium text-slate-800" title={deleting.teks}>
            &ldquo;{deleting.teks}&rdquo;
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            Penghapusan bersifat permanen dan tidak dapat dibatalkan. Pertanyaan yang sudah digunakan dalam riwayat jawaban tidak
            dapat dihapus.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => setDeleting(null)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              onClick={() => void hapus(deleting)}
              disabled={busy}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              {busy ? "Menghapus..." : "Hapus Pertanyaan"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
