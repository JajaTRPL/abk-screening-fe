import { useState } from "react";
import DataTable, { LinkButton, type Column } from "../../../../components/ui/DataTable";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card, Field, FormActions, inputClass } from "../../../../components/ui/Form";
import { InfoIcon } from "../../../../components/ui/Icons";
import Modal from "../../../../components/ui/Modal";
import { errorMessage } from "../../../../lib/api";
import { fetchScoring, saveDomainRule, type DomainRule } from "../../../../lib/testsApi";
import { useApi } from "../../../../lib/useApi";
import type { TabProps } from "./TestDetailScreen";

/** Penilaian tes Level 1: ambang tindak lanjut (skala) atau jawaban pemicu (ya/tidak) per domain. */
export default function DomainScoring({ token, test }: TabProps) {
  const [editing, setEditing] = useState<DomainRule | null>(null);
  const { data, loading, error, reload } = useApi((signal) => fetchScoring(token, test.id, signal), [token, test.id]);
  const rules = data?.level === 1 ? data.aturan : [];

  const columns: Column<DomainRule>[] = [
    { key: "domain", header: "Domain", card: "title", cell: (d) => <span className="font-semibold text-slate-900">{d.nama_domain}</span> },
    { key: "format", header: "Format jawaban", cell: (d) => <span className="text-slate-600">{d.format_jawaban}</span> },
    {
      key: "ambang",
      header: "Kondisi pemicu",
      cell: (d) => <span className="whitespace-nowrap font-medium text-slate-900">{d.kondisi_pemicu}</span>,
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
      <h2 className="text-lg font-semibold text-slate-900">Penilaian Level 1</h2>
      {error && <ErrorBanner className="mt-4" message={error} onRetry={reload} />}
      <div className="mt-4">
        <DataTable
          rows={rules}
          columns={columns}
          rowKey={(d) => String(d.id)}
          empty={loading ? "Memuat aturan penilaian..." : "Belum ada domain. Tambahkan pertanyaan di tab Pertanyaan."}
        />
      </div>

      <div className="mt-4 flex gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-xs text-blue-800">
        <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          {data?.level === 1 ? data.metode_penilaian : "Skor tertinggi pada domain dipakai sebagai skor domain."} Domain
          yang memenuhi kondisi pemicu ditindaklanjuti dengan instrumen Level 2 sesuai tab Pemetaan.
        </p>
      </div>

      {editing && (
        <DomainRuleModal
          token={token}
          testId={test.id}
          rule={editing}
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

function DomainRuleModal({
  token,
  testId,
  rule,
  onClose,
  onSaved,
}: {
  token: string;
  testId: number;
  rule: DomainRule;
  onClose: () => void;
  onSaved: () => void;
}) {
  const numeric = rule.tipe_aturan === "numerik";
  // Ambang numerik: pilih dari skor yang tersedia pada pilihan jawaban (selain 0).
  const choices = [...new Set(rule.opsi_tersedia.map((o) => o.skor))].filter((s) => s > 0).sort((a, b) => a - b);
  const [ambang, setAmbang] = useState(rule.ambang_batas);
  const [pemicu, setPemicu] = useState<string[]>(rule.opsi_tersedia.filter((o) => o.pemicu).map((o) => o.teks));
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const toggle = (teks: string) => setPemicu((p) => (p.includes(teks) ? p.filter((t) => t !== teks) : [...p, teks]));
  const invalid = !numeric && pemicu.length === 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    if (invalid || saving) return;
    setSaving(true);
    try {
      await saveDomainRule(token, testId, rule.domain_id, numeric ? { ambang_batas: ambang } : { nilai_pemicu: pemicu });
      onSaved();
    } catch (err) {
      setServerError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={`Penilaian ${rule.nama_domain}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Format Jawaban" hint="Format mengikuti pertanyaan di domain ini; ubah lewat tab Pertanyaan.">
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{rule.format_jawaban}</p>
        </Field>
        {numeric ? (
          <Field label="Ambang Tindak Lanjut" htmlFor="dom-ambang" required hint="Domain ditindaklanjuti bila skor tertinggi mencapai nilai ini.">
            <select id="dom-ambang" value={ambang} onChange={(e) => setAmbang(Number(e.target.value))} className={inputClass}>
              {(choices.includes(ambang) ? choices : [...choices, ambang].sort((a, b) => a - b)).map((s) => {
                const opt = rule.opsi_tersedia.find((o) => o.skor === s);
                return (
                  <option key={s} value={s}>
                    ≥ {s}
                    {opt ? ` (${opt.teks})` : ""}
                  </option>
                );
              })}
            </select>
          </Field>
        ) : (
          <Field label="Jawaban yang Memicu Tindak Lanjut" required error={invalid ? "Pilih minimal satu jawaban." : null}>
            <div className="space-y-2">
              {rule.opsi_tersedia.map((o) => (
                <label key={o.label} className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={pemicu.includes(o.teks)} onChange={() => toggle(o.teks)} className="h-4 w-4 accent-brand-500" />
                  {o.teks}
                </label>
              ))}
            </div>
          </Field>
        )}
        {serverError && <ErrorBanner message={serverError} />}
        <FormActions onCancel={onClose} disabled={saving || invalid} submitLabel={saving ? "Menyimpan..." : "Simpan Perubahan"} />
      </form>
    </Modal>
  );
}
