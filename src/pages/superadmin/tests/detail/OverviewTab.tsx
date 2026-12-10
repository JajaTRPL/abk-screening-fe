import { useState } from "react";
import ActiveBadge from "../../../../components/ui/ActiveBadge";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card, FormActions } from "../../../../components/ui/Form";
import { notifyCorner as toast } from "../../../../lib/notify";
import { errorMessage } from "../../../../lib/api";
import { testLevelLabel } from "../../../../lib/superadmin";
import { updateTestOverview } from "../../../../lib/testsApi";
import { useBlurred } from "../../../../lib/useBlurred";
import TestInfoFields, { hasTestInfoError, type TestInfo } from "../TestInfoFields";
import DomainDonut from "./DomainDonut";
import type { TabProps } from "./TestDetailScreen";

export default function OverviewTab({ token, test, onChanged }: TabProps) {
  const [draft, setDraft] = useState<TestInfo | null>(null);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const blurred = useBlurred();
  // Simpan aktif hanya bila valid dan ada perubahan.
  const valid = !!draft && !hasTestInfoError(draft, false);
  const berubah =
    !!draft && (draft.nama.trim() !== test.nama || draft.deskripsi.trim() !== (test.deskripsi ?? "") || draft.aktif !== test.aktif);

  const perDomain = test.persebaran_soal.filter((c) => c.jumlah_soal > 0);

  function startEdit() {
    setDraft({ nama: test.nama, level: test.level, deskripsi: test.deskripsi, aktif: test.aktif, domainId: test.domain?.id ?? null });
    setTouched(false);
    blurred.reset();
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
      toast.success("Perubahan tes skrining berhasil disimpan");
      onChanged();
      setDraft(null);
    } catch (err) {
      setServerError(errorMessage(err));
      toast.error("Perubahan tes skrining gagal disimpan. Periksa kembali data yang dimasukkan", errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid items-stretch gap-4 lg:grid-cols-2">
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
          <form onSubmit={save} noValidate onBlurCapture={blurred.onBlurCapture} className="mt-4 space-y-4">
            <TestInfoFields
              value={draft}
              onChange={setDraft}
              showErrors={(id) => touched || blurred.seen(id)}
              statusHint="Tes aktif dapat digunakan untuk pelaksanaan skrining"
            />
            {serverError && <ErrorBanner message={serverError} />}
            <FormActions
              onCancel={() => setDraft(null)}
              disabled={saving || !valid || !berubah}
              submitLabel={saving ? "Menyimpan..." : "Simpan Perubahan"}
              align="start"
            />
          </form>
        ) : (
          <dl className="mt-4 space-y-3 text-sm">
            <Item label="Nama Tes" value={test.nama} />
            <Item label="Level" value={testLevelLabel(test.level)} />
            {test.domain && <Item label="Nama Domain" value={test.domain.nama} />}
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
          <div className="mt-4">
            <DomainDonut slices={perDomain.map((c) => ({ id: c.kategori_id, label: c.nama_domain, value: c.jumlah_soal }))} />
          </div>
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
