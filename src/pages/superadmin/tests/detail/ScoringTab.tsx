import { useState } from "react";
import DataTable, { LinkButton, type Column } from "../../../../components/ui/DataTable";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card } from "../../../../components/ui/Form";
import { ConfirmDialog } from "../../../../components/ui/Modal";
import { errorMessage } from "../../../../lib/api";
import { notifyCorner as toast } from "../../../../lib/notify";
import { deleteRange, fetchScoring, type ScoreRangeDto } from "../../../../lib/testsApi";
import { scoringGroup } from "../../../../lib/level2Scoring";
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

  // Kelompok skoring mengikuti domain tes; domain di luar tabel memakai metode dari server.
  const group = scoringGroup(test.domain?.nama);
  const server = data?.level === 2 ? data.metode_penilaian : null;
  const metode = {
    rumus: group?.rumus ?? server?.rumus ?? "Raw Score = Total skor seluruh item",
    hasil: group?.hasil ?? server?.hasil_perhitungan ?? "Konversi raw score menjadi T-Score",
  };
  const keluaran = group?.keluaran ?? server?.keluaran ?? "T-Score";

  const columns: Column<ScoreRangeDto>[] = [
    { key: "keluaran", header: "Keluaran", cell: () => <span className="font-semibold text-slate-900">{keluaran}</span> },
    {
      key: "rentang",
      header: "Rentang Nilai",
      card: "title",
      cell: (r) => <span className="whitespace-nowrap text-slate-600">{r.rentang_label}</span>,
    },
    { key: "kategori", header: "Kategori Hasil", cell: (r) => <span className="font-semibold text-slate-900">{r.kategori}</span> },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (r) => <LinkButton onClick={() => setEditing(r)}>Edit</LinkButton>,
    },
  ];

  async function confirmDelete() {
    if (!deleting) return;
    setActionError(null);
    try {
      await deleteRange(token, test.id, deleting.id);
      toast.success("Rentang penilaian berhasil dihapus");
      setDeleting(null);
      reload();
    } catch (e) {
      setDeleting(null);
      setActionError(errorMessage(e));
    }
  }

  return (
    <Card className="p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Penilaian Level 2</h2>
        <button
          onClick={() => setEditing("new")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#3159DB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8]"
        >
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

      <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
        <p className="text-sm font-semibold text-slate-800">Metode Penilaian</p>
        <dl className="mt-1.5 space-y-1.5 text-xs">
          {[
            ...(group ? [["Kelompok Skoring", group.kelompok]] : []),
            ["Rumus", metode.rumus],
            ["Hasil Perhitungan", metode.hasil],
            ["Keluaran", keluaran],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-slate-400">{k}</dt>
              <dd className="text-slate-700">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      {editing && (
        <RangeFormModal
          token={token}
          testId={test.id}
          range={editing === "new" ? null : editing}
          others={ranges.filter((r) => r !== editing)}
          keluaran={keluaran}
          onDelete={
            editing === "new"
              ? undefined
              : () => {
                  setDeleting(editing);
                  setEditing(null);
                }
          }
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
