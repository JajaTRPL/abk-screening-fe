import { useState } from "react";
import DataTable, { LinkButton, type Column } from "../../../../components/ui/DataTable";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card, Field, inputClass } from "../../../../components/ui/Form";
import { ChevronDownIcon, SearchIcon } from "../../../../components/ui/Icons";
import Modal from "../../../../components/ui/Modal";
import { errorMessage } from "../../../../lib/api";
import { notifyCorner as toast } from "../../../../lib/notify";
import { fetchKategori, fetchScoring, saveDomainRule, type DomainRule } from "../../../../lib/testsApi";
import { useApi } from "../../../../lib/useApi";
import type { TabProps } from "./TestDetailScreen";

/** Baris tabel: domain yang sudah punya aturan, atau domain yang belum bisa dinilai (belum ada pertanyaan/pilihan). */
type Row = { id: number; nama: string; urutan: number; rule: DomainRule | null };

const BELUM = <span className="font-medium text-orange-500">Belum Dikonfigurasi</span>;

/** "Skala 0-4" → "Skala 0–4" agar sesuai gaya tampilan. */
const rapikanFormat = (f: string) => f.replace(/(\d)-(\d)/g, "$1–$2");

/** Penilaian tes Level 1: ambang tindak lanjut (skala) atau jawaban pemicu (ya/tidak) per domain. */
export default function DomainScoring({ token, test }: TabProps) {
  const [editing, setEditing] = useState<DomainRule | null>(null);
  const [query, setQuery] = useState("");
  const { data, loading, error, reload } = useApi((signal) => fetchScoring(token, test.id, signal), [token, test.id]);
  const { data: domains } = useApi((signal) => fetchKategori(token, signal), [token]);
  const rules = data?.level === 1 ? data.aturan : [];

  // Semua domain ditampilkan; domain tanpa aturan (belum ada pertanyaan) ditandai "Belum Dikonfigurasi".
  const byId = new Map(rules.map((r) => [r.domain_id, r]));
  const all: Row[] = [
    ...rules.map((r) => ({ id: r.domain_id, nama: r.nama_domain, urutan: domains?.find((d) => d.id === r.domain_id)?.urutan ?? 0, rule: r })),
    ...(domains ?? []).filter((d) => !byId.has(d.id)).map((d) => ({ id: d.id, nama: d.nama, urutan: d.urutan, rule: null })),
  ].sort((a, b) => a.urutan - b.urutan || a.id - b.id);
  const q = query.trim().toLowerCase();
  const rows = q ? all.filter((r) => r.nama.toLowerCase().includes(q)) : all;

  const siap = (r: Row) => r.rule !== null && r.rule.opsi_tersedia.length > 0;

  const columns: Column<Row>[] = [
    { key: "domain", header: "Domain", card: "title", cell: (r) => <span className="font-semibold text-slate-900 lg:whitespace-nowrap">{r.nama}</span> },
    {
      key: "format",
      header: "Format Jawaban",
      cell: (r) => (siap(r) ? <span className="text-slate-600">{rapikanFormat(r.rule!.format_jawaban)}</span> : BELUM),
    },
    {
      key: "ambang",
      header: "Kondisi Pemicu Tindak Lanjut",
      cell: (r) =>
        siap(r) ? <span className="whitespace-nowrap font-semibold text-slate-900">{kondisiTeks(r.rule!)}</span> : BELUM,
    },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right",
      cell: (r) => (
        <LinkButton
          onClick={() =>
            siap(r)
              ? setEditing(r.rule)
              : toast.info(`${r.nama} belum dapat dinilai`, "Tambahkan pertanyaan beserta pilihan jawabannya di tab Pertanyaan terlebih dahulu.")
          }
        >
          Edit
        </LinkButton>
      ),
    },
  ];

  return (
    <Card className="p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Penilaian</h2>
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
          rowKey={(r) => String(r.id)}
          empty={loading ? "Memuat aturan penilaian..." : q ? "Tidak ada domain yang cocok." : "Belum ada domain."}
        />
      </div>

      <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
        <p className="text-sm font-semibold text-slate-800">Metode Penilaian</p>
        <p className="mt-0.5 text-xs text-slate-500">
          {data?.level === 1 ? data.metode_penilaian : "Skor tertinggi dari seluruh pertanyaan dalam masing-masing domain digunakan sebagai skor domain."}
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

type Format = "numerik" | "kategorikal";
const FORMAT_LABEL: Record<Format, string> = { numerik: "Skala 0-4", kategorikal: "Ya/Tidak/Tidak Tahu" };

export function SelectBox({ value, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        value={value}
        {...props}
        className={`${inputClass.replace("text-slate-900", value === "" ? "text-slate-400" : "text-slate-900")} appearance-none pr-10`}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

/** Skala 0–4: "≥0" … "≥3", lalu "4" (skor maksimal). */
const SKALA_OPTIONS = [0, 1, 2, 3, 4].map((v) => ({ value: v, label: v === 4 ? "4" : `≥${v}` }));

/** Pilihan jawaban ya/tidak unik (teks + skor) dari domain ini. */
function yaTidakOptions(rule: DomainRule) {
  const urutan = (t: string) => ["ya", "tidak", "tidak tahu"].indexOf(t.toLowerCase()) + 1 || 9;
  return rule.opsi_tersedia
    .filter((o, i, arr) => arr.findIndex((x) => x.teks.toLowerCase() === o.teks.toLowerCase()) === i)
    .sort((x, y) => urutan(x.teks) - urutan(y.teks));
}

/** Teks kondisi untuk tabel: kategorikal = jawaban yang memicu, numerik = "≥n". */
export function kondisiTeks(rule: DomainRule) {
  if (rule.tipe_aturan === "kategorikal") {
    const t = yaTidakOptions(rule).filter((o) => o.skor >= rule.ambang_batas).map((o) => o.teks);
    return t.length ? t.join(", ") : "-";
  }
  return rule.ambang_batas >= 4 ? "4" : `≥${rule.ambang_batas}`;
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
  const [format, setFormat] = useState<Format | "">(rule.tipe_aturan);
  const [ambang, setAmbang] = useState<number | "">(rule.ambang_batas);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const kategorikal = rule.tipe_aturan === "kategorikal";
  const yaTidak = yaTidakOptions(rule);
  /**
   * Ya/Tidak disimpan sebagai ambang skor: jawaban yang skornya ≥ ambang ikut memicu. Mencentang
   * satu jawaban ikut mencentang jawaban berskor sama/lebih tinggi; menghapus centang menaikkan ambang.
   */
  function toggle(skor: number, checked: boolean) {
    if (checked) setAmbang(Math.min(skor, ambang === "" ? skor : ambang));
    else {
      const higher = yaTidak.map((o) => o.skor).filter((s) => s > skor);
      setAmbang(higher.length ? Math.min(...higher) : "");
    }
  }
  // Format mengikuti pertanyaan di domain ini; backend tidak mengubah format dari tab Penilaian.
  const formatError = format !== "" && format !== rule.tipe_aturan ? "Format jawaban mengikuti pertanyaan di domain ini. Ubah lewat tab Pertanyaan." : null;
  const changed = ambang !== rule.ambang_batas;
  const canSave = format === rule.tipe_aturan && ambang !== "" && changed && !saving;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    if (!canSave) return;
    setSaving(true);
    try {
      await saveDomainRule(token, testId, rule.domain_id, { ambang_batas: Number(ambang) });
      toast.success(`Penilaian ${rule.nama_domain} berhasil disimpan`);
      onSaved();
    } catch (err) {
      setServerError(errorMessage(err));
      toast.error(`Penilaian ${rule.nama_domain} gagal disimpan. Periksa kembali data yang dimasukkan`, errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title="Edit Ambang Domain" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Nama Domain" htmlFor="dom-nama" required>
          <input id="dom-nama" value={rule.nama_domain} disabled className={`${inputClass.replace("bg-white", "bg-slate-100").replace("text-slate-900", "text-slate-500")} cursor-not-allowed`} />
        </Field>
        <Field label="Format Jawaban" htmlFor="dom-format" required error={formatError}>
          <SelectBox id="dom-format" value={format} onChange={(e) => setFormat(e.target.value as Format | "")}>
            <option value="" disabled>
              Pilih format jawaban
            </option>
            {(Object.keys(FORMAT_LABEL) as Format[]).map((f) => (
              <option key={f} value={f} className="text-slate-900">
                {FORMAT_LABEL[f]}
              </option>
            ))}
          </SelectBox>
        </Field>
        {kategorikal ? (
          <fieldset>
            <legend className="mb-1.5 block text-sm font-medium text-slate-700">
              Kondisi Pemicu Tindak Lanjut <span className="text-red-500">*</span>
            </legend>
            <div className="space-y-1">
              {yaTidak.map((o) => (
                <label key={o.teks} className="flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={ambang !== "" && o.skor >= ambang}
                    onChange={(e) => toggle(o.skor, e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-[#3159DB]"
                  />
                  {o.teks}
                </label>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              {ambang === "" ? <span className="text-red-500">Pilih minimal satu jawaban pemicu.</span> : "Jawaban dengan skor yang sama ikut tercentang bersamaan."}
            </p>
          </fieldset>
        ) : (
          <Field
            label="Kondisi Pemicu Tindak Lanjut"
            htmlFor="dom-ambang"
            required
            hint="Domain ditindaklanjuti bila skor tertinggi di domain ini memenuhi kondisi."
          >
            <SelectBox id="dom-ambang" value={ambang} onChange={(e) => setAmbang(e.target.value ? Number(e.target.value) : "")}>
              <option value="" disabled>
                Pilih kondisi pemicu tindak lanjut
              </option>
              {SKALA_OPTIONS.map((o) => (
                <option key={o.value} value={o.value} className="text-slate-900">
                  {o.label}
                </option>
              ))}
            </SelectBox>
          </Field>
        )}
        {serverError && <ErrorBanner message={serverError} />}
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
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
