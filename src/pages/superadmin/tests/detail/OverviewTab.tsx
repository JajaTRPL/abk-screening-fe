import { useState } from "react";
import ActiveBadge from "../../../../components/ui/ActiveBadge";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card, FormActions } from "../../../../components/ui/Form";
import { useToast } from "../../../../components/ui/Toast";
import { errorMessage } from "../../../../lib/api";
import { COLORS, COLOR_ORDER, testLevelLabel } from "../../../../lib/superadmin";
import { updateTestOverview } from "../../../../lib/testsApi";
import TestInfoFields, { hasTestInfoError, type TestInfo } from "../TestInfoFields";
import type { TabProps } from "./TestDetailScreen";

export default function OverviewTab({ token, test, onChanged }: TabProps) {
  const toast = useToast();
  const [draft, setDraft] = useState<TestInfo | null>(null);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const perDomain = test.persebaran_soal.filter((c) => c.jumlah_soal > 0);

  function startEdit() {
    setDraft({ nama: test.nama, level: test.level, deskripsi: test.deskripsi, aktif: test.aktif, domainId: test.domain?.id ?? null });
    setTouched(false);
    setServerError(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setServerError(null);
    if (!draft || hasTestInfoError(draft, false) || saving) return;
    setSaving(true);
    try {
      await updateTestOverview(token, test.id, {
        nama: draft.nama.trim(),
        deskripsi: draft.deskripsi.trim(),
        aktif: draft.aktif,
      });
      toast.success("Perubahan tes skrining berhasil disimpan.");
      onChanged();
      setDraft(null);
    } catch (err) {
      setServerError(errorMessage(err));
      toast.error("Perubahan tes skrining gagal disimpan.", errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Detail Ringkasan Tes</h2>
          {!draft && (
            <button onClick={startEdit} className="text-sm font-medium text-brand-500 hover:underline">
              Edit
            </button>
          )}
        </div>

        {draft ? (
          <form onSubmit={save} noValidate className="mt-4 space-y-4">
            <TestInfoFields
              value={draft}
              onChange={setDraft}
              showErrors={touched}
              statusHint="Tes aktif dapat digunakan untuk pelaksanaan skrining"
            />
            {serverError && <ErrorBanner message={serverError} />}
            <FormActions
              onCancel={() => setDraft(null)}
              disabled={saving}
              submitLabel={saving ? "Menyimpan..." : "Simpan Perubahan"}
              align="start"
            />
          </form>
        ) : (
          <dl className="mt-4 space-y-3 text-sm">
            <Item label="Nama Tes" value={test.nama} />
            <Item label="Level" value={testLevelLabel(test.level)} />
            {test.domain && <Item label="Domain" value={test.domain.nama} />}
            <Item label="Deskripsi" value={test.deskripsi || "-"} />
            <Item label="Jumlah Pertanyaan Aktif" value={`${test.jumlah_pertanyaan_aktif} Soal`} />
            <div>
              <dt className="text-xs text-slate-400">Status</dt>
              <dd className="mt-1">
                <ActiveBadge aktif={test.aktif} />
              </dd>
            </div>
          </dl>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="font-semibold text-slate-900">Persebaran Soal per Domain</h2>
        {perDomain.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">Belum ada pertanyaan. Tambahkan di tab Pertanyaan.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {perDomain.map((c, i) => (
              <li key={c.kategori_id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-800">{c.nama_domain}</span>
                  <span className="shrink-0 text-xs text-slate-500">{c.jumlah_soal} Soal</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${COLORS[COLOR_ORDER[i % COLOR_ORDER.length]].bar}`}
                      style={{ width: `${c.persentase}%` }}
                    />
                  </div>
                  <span className="w-9 text-right text-xs text-slate-500">{Math.round(c.persentase)}%</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="mt-0.5 text-slate-800">{value}</dd>
    </div>
  );
}
