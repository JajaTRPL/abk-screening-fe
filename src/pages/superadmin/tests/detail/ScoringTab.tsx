import { useState } from "react";
import DataTable, { LinkButton, type Column } from "../../../../components/ui/DataTable";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card } from "../../../../components/ui/Form";
import { InfoIcon, PlusIcon } from "../../../../components/ui/Icons";
import { ConfirmDialog } from "../../../../components/ui/Modal";
import { errorMessage } from "../../../../lib/api";
import { deleteRange, fetchScoring, type ScoreRangeDto } from "../../../../lib/testsApi";
import { useApi } from "../../../../lib/useApi";
import DomainScoring from "./DomainScoring";
import RangeFormModal from "./RangeFormModal";
import type { TabProps } from "./TestDetailScreen";

/** Level 1 dinilai per domain (ambang tindak lanjut); Level 2 memakai rentang skor total. */
export default function ScoringTab(props: TabProps) {
  return props.test.level === 1 ? <DomainScoring {...props} /> : <RangeScoring {...props} />;
}

function RangeScoring({ token, test, onChanged }: TabProps) {
  const [editing, setEditing] = useState<ScoreRangeDto | "new" | null>(null);
  const [deleting, setDeleting] = useState<ScoreRangeDto | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, loading, error, reload } = useApi((signal) => fetchScoring(token, test.id, signal), [token, test.id]);
  const ranges = data?.level === 2 ? [...data.rentang].sort((a, b) => a.skor_min - b.skor_min) : [];

  const columns: Column<ScoreRangeDto>[] = [
    {
      key: "rentang",
      header: "Rentang Skor",
      card: "title",
      cell: (r) => <span className="whitespace-nowrap font-semibold text-slate-900">{r.rentang_label}</span>,
    },
    { key: "kategori", header: "Kategori Hasil", cell: (r) => <span className="font-medium text-slate-800">{r.kategori}</span> },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (r) => (
        <span className="inline-flex gap-3">
          <LinkButton onClick={() => setEditing(r)}>Edit</LinkButton>
          <LinkButton danger onClick={() => setDeleting(r)}>Hapus</LinkButton>
        </span>
      ),
    },
  ];

  async function confirmDelete() {
    if (!deleting) return;
    setActionError(null);
    try {
      await deleteRange(token, test.id, deleting.id);
      setDeleting(null);
      reload();
    } catch (e) {
      setDeleting(null);
      setActionError(errorMessage(e));
    }
  }

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-900">Konfigurasi Penilaian</h2>
          <p className="mt-0.5 text-sm text-slate-500">Atur rentang skor dan kategori hasil untuk tes ini.</p>
        </div>
        <button
          onClick={() => setEditing("new")}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <PlusIcon />
          Tambah Rentang
        </button>
      </div>

      {(error || actionError) && <ErrorBanner className="mt-4" message={(error ?? actionError)!} onRetry={error ? reload : undefined} />}

      <div className="mt-4">
        <DataTable
          rows={ranges}
          columns={columns}
          rowKey={(r) => String(r.id)}
          empty={loading ? "Memuat rentang penilaian..." : "Belum ada rentang penilaian."}
        />
      </div>

      <div className="mt-4 flex gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-xs text-blue-800">
        <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          {data?.level === 2
            ? `${data.metode_penilaian.rumus}. ${data.metode_penilaian.hasil_perhitungan}.`
            : "Skor mentah dihitung dari total skor seluruh butir."}{" "}
          Pastikan rentang tidak tumpang tindih. Batas atas boleh dikosongkan untuk rentang terbuka (mis. ≥ 70).
        </p>
      </div>

      {editing && (
        <RangeFormModal
          token={token}
          testId={test.id}
          range={editing === "new" ? null : editing}
          others={ranges.filter((r) => r !== editing)}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
            onChanged();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Hapus Rentang Penilaian"
          message={`Rentang ${deleting.rentang_label} (${deleting.kategori}) beserta interpretasinya akan dihapus. Tindakan ini tidak dapat dibatalkan.`}
          onCancel={() => setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}
    </Card>
  );
}
