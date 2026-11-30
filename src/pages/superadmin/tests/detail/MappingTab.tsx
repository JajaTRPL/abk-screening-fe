import { useState } from "react";
import DataTable, { LinkButton, type Column } from "../../../../components/ui/DataTable";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card, Field, inputClass } from "../../../../components/ui/Form";
import { SearchIcon } from "../../../../components/ui/Icons";
import Modal from "../../../../components/ui/Modal";
import { errorMessage } from "../../../../lib/api";
import { notifyCorner as toast } from "../../../../lib/notify";
import { fetchLevel2Options, fetchMapping, fetchScoring, saveMapping, type DomainRule, type MappingRow } from "../../../../lib/testsApi";
import { useApi } from "../../../../lib/useApi";
import { SelectBox, kondisiTeks } from "./DomainScoring";
import type { TabProps } from "./TestDetailScreen";

/** Kondisi pemicu dari aturan Penilaian (ya/tidak → "Ya, Tidak Tahu"); bila belum ada aturan, pakai ambang domain. */
function kondisi(row: MappingRow, rule: DomainRule | undefined) {
  if (rule) return kondisiTeks(rule);
  return row.kondisi_pemicu.replace(/>=\s*/g, "≥");
}

/** Pemetaan domain Level 1 ke tes Level 2 yang diberikan bila domain memenuhi kondisi pemicu. */
export default function MappingTab({ token, test }: TabProps) {
  const [editing, setEditing] = useState<MappingRow | null>(null);
  const [query, setQuery] = useState("");
  const { data, loading, error, reload } = useApi((signal) => fetchMapping(token, test.id, signal), [token, test.id]);
  const { data: scoring } = useApi((signal) => fetchScoring(token, test.id, signal), [token, test.id]);
  const rules = new Map((scoring?.level === 1 ? scoring.aturan : []).map((r) => [r.domain_id, r]));

  const q = query.trim().toLowerCase();
  const rows = (data ?? []).filter((d) => !q || d.nama.toLowerCase().includes(q));

  const columns: Column<MappingRow>[] = [
    { key: "domain", header: "Domain Level 1", card: "title", cell: (d) => <span className="font-semibold text-slate-900">{d.nama}</span> },
    {
      key: "pemicu",
      header: "Kondisi Pemicu",
      cell: (d) => <span className="whitespace-nowrap text-slate-600">{kondisi(d, rules.get(d.id))}</span>,
    },
    {
      key: "tes",
      header: "Instrumen Level 2",
      cell: (d) =>
        !d.target_tes ? (
          <span className="text-slate-500">Tidak ada instrumen lanjutan yang dipetakan</span>
        ) : !d.target_tes.siap_digunakan ? (
          // Instrumen sudah dipetakan tapi belum bisa dipakai (nonaktif / belum ada pertanyaan aktif).
          <span className="font-medium text-orange-500" title={`${d.target_tes.nama}${d.target_tes.catatan ? ` — ${d.target_tes.catatan}` : ""}`}>
            Belum Dikonfigurasi
          </span>
        ) : (
          <span title={d.target_tes.nama} className="line-clamp-2 text-slate-600 lg:line-clamp-1 lg:max-w-md">
            {d.target_tes.nama}
          </span>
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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Pemetaan Skrining Lanjutan</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Atur pemetaan domain Level 1 ke instrumen lanjutan Level 2 berdasarkan kondisi pemicu.
          </p>
        </div>
        <label className="flex w-full items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 sm:w-64">
          <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari berdasarkan domain..."
            aria-label="Cari domain"
            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
          />
        </label>
      </div>

      {error && <ErrorBanner className="mt-4" message={error} onRetry={reload} />}

      <div className="mt-4">
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(d) => String(d.id)}
          empty={loading ? "Memuat pemetaan..." : q ? "Tidak ada domain yang cocok." : "Belum ada domain."}
        />
      </div>

      {editing && (
        <MappingModal
          token={token}
          testId={test.id}
          row={editing}
          kondisiLabel={kondisi(editing, rules.get(editing.id))}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </Card>
  );
}

const NONE = "none";

function MappingModal({
  token,
  testId,
  row,
  kondisiLabel,
  onClose,
  onSaved,
}: {
  token: string;
  testId: number;
  row: MappingRow;
  kondisiLabel: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const initial = row.target_tes ? String(row.target_tes.id) : "";
  const [target, setTarget] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { data: options, error } = useApi((signal) => fetchLevel2Options(token, testId, row.id, signal), [token, testId, row.id]);

  const canSave = target !== "" && target !== initial && !saving;
  const readOnly = `${inputClass.replace("bg-white", "bg-slate-100").replace("text-slate-900", "text-slate-700")} cursor-not-allowed`;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    setServerError(null);
    setSaving(true);
    try {
      await saveMapping(token, testId, row.id, target === NONE ? null : Number(target));
      toast.success(`Pemetaan ${row.nama} berhasil disimpan`);
      onSaved();
    } catch (err) {
      setServerError(errorMessage(err));
      toast.error(`Pemetaan ${row.nama} gagal disimpan. Periksa kembali data yang dimasukkan`, errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title="Edit Pemetaan" onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        <Field label="Domain Level 1" htmlFor="map-domain">
          <input id="map-domain" value={row.nama} disabled className={readOnly} />
        </Field>
        <Field label="Kondisi Pemicu" htmlFor="map-kondisi">
          <input id="map-kondisi" value={kondisiLabel} disabled className={readOnly} />
        </Field>
        <Field label="Instrumen Level 2" htmlFor="map-target">
          <SelectBox id="map-target" value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="" disabled>
              Pilih instrumen level 2
            </option>
            {/* Hanya untuk melepas pemetaan yang sudah ada. */}
            {initial && (
              <option value={NONE} className="text-slate-900">
                Tidak ada instrumen lanjutan
              </option>
            )}
            {(options ?? []).map((o) => (
              <option key={o.id} value={o.id} disabled={!o.dapat_dipilih && String(o.id) !== target} className="text-slate-900">
                {o.nama}
                {!o.aktif ? " (nonaktif)" : ""}
                {!o.dapat_dipilih ? ` — ${o.alasan_tidak_dapat_dipilih ?? "tidak dapat dipilih"}` : ""}
              </option>
            ))}
          </SelectBox>
        </Field>
        {(error || serverError) && <ErrorBanner message={(error ?? serverError)!} />}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={!canSave}
            className="rounded-lg bg-[#3159DB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            {saving ? "Menyimpan..." : "Simpan Pemetaan"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
