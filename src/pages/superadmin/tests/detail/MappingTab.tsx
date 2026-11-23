import { useState } from "react";
import DataTable, { LinkButton, type Column } from "../../../../components/ui/DataTable";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card, FormActions, inputClass } from "../../../../components/ui/Form";
import { InfoIcon } from "../../../../components/ui/Icons";
import { errorMessage } from "../../../../lib/api";
import { fetchLevel2Options, fetchMapping, saveMapping, type MappingRow } from "../../../../lib/testsApi";
import { useApi } from "../../../../lib/useApi";
import type { TabProps } from "./TestDetailScreen";

/** Pemetaan domain Level 1 ke tes Level 2 yang diberikan bila domain memenuhi ambang. */
export default function MappingTab({ token, test }: TabProps) {
  const [editing, setEditing] = useState<MappingRow | null>(null);
  const { data, loading, error, reload } = useApi((signal) => fetchMapping(token, test.id, signal), [token, test.id]);

  const columns: Column<MappingRow>[] = [
    { key: "domain", header: "Domain Level 1", card: "title", cell: (d) => <span className="font-semibold text-slate-900">{d.nama}</span> },
    {
      key: "pemicu",
      header: "Kondisi Pemicu",
      cell: (d) => <span className="whitespace-nowrap text-slate-600">{d.kondisi_pemicu}</span>,
    },
    {
      key: "tes",
      header: "Instrumen Level 2",
      cell: (d) =>
        d.target_tes ? (
          <span title={d.target_tes.nama} className="line-clamp-2 text-slate-700 lg:line-clamp-1 lg:max-w-md">
            {d.target_tes.nama}
            {!d.target_tes.siap_digunakan && (
              <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                {d.target_tes.catatan ?? "Belum siap"}
              </span>
            )}
          </span>
        ) : (
          <em className="text-slate-400">Tidak ada instrumen lanjutan</em>
        ),
    },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right",
      cell: (d) => <LinkButton onClick={() => setEditing(d)}>Edit</LinkButton>,
    },
  ];

  return (
    <Card className="p-4 sm:p-6">
      <h2 className="text-lg font-semibold text-slate-900">Pemetaan Instrumen Lanjutan</h2>
      <p className="mt-0.5 text-sm text-slate-500">
        Atur pemetaan domain Level 1 ke instrumen lanjutan Level 2 berdasarkan kondisi pemicu.
      </p>

      {error && <ErrorBanner className="mt-4" message={error} onRetry={reload} />}

      {editing && (
        <MappingForm
          token={token}
          testId={test.id}
          row={editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      <div className="mt-4">
        <DataTable
          rows={data ?? []}
          columns={columns}
          rowKey={(d) => String(d.id)}
          empty={loading ? "Memuat pemetaan..." : "Belum ada domain."}
        />
      </div>

      <div className="mt-4 flex gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-xs text-blue-800">
        <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Kondisi pemicu mengikuti ambang di tab Penilaian. Satu instrumen Level 2 hanya dapat dipetakan ke satu
          domain.
        </p>
      </div>
    </Card>
  );
}

function MappingForm({
  token,
  testId,
  row,
  onCancel,
  onSaved,
}: {
  token: string;
  testId: number;
  row: MappingRow;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [target, setTarget] = useState(row.target_tes ? String(row.target_tes.id) : "");
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { data: options, error } = useApi((signal) => fetchLevel2Options(token, testId, row.id, signal), [token, testId, row.id]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    setSaving(true);
    try {
      await saveMapping(token, testId, row.id, target ? Number(target) : null);
      onSaved();
    } catch (err) {
      setServerError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-4 space-y-3 rounded-lg border border-brand-500/30 bg-brand-50/40 p-4">
      <label htmlFor="map-target" className="block text-xs font-medium text-slate-700">
        Instrumen Level 2 untuk domain {row.nama}
      </label>
      <select id="map-target" value={target} onChange={(e) => setTarget(e.target.value)} className={inputClass}>
        <option value="">Tidak ada instrumen lanjutan</option>
        {(options ?? []).map((o) => (
          <option key={o.id} value={o.id} disabled={!o.dapat_dipilih && String(o.id) !== target}>
            {o.nama}
            {!o.aktif ? " (nonaktif)" : ""}
            {!o.dapat_dipilih ? ` — ${o.alasan_tidak_dapat_dipilih ?? "tidak dapat dipilih"}` : ""}
          </option>
        ))}
      </select>
      {(error || serverError) && <ErrorBanner message={(error ?? serverError)!} />}
      <FormActions onCancel={onCancel} disabled={saving} submitLabel={saving ? "Menyimpan..." : "Simpan Pemetaan"} />
    </form>
  );
}
