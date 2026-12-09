import { useState } from "react";
import DataTable, { LinkButton, type Column } from "../../../../components/ui/DataTable";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card, Field, inputClass } from "../../../../components/ui/Form";
import { SearchIcon } from "../../../../components/ui/Icons";
import Modal, { ConfirmDialog } from "../../../../components/ui/Modal";
import Pagination, { usePagination } from "../../../../components/ui/Pagination";
import { errorMessage } from "../../../../lib/api";
import { notifyCorner as toast } from "../../../../lib/notify";
import type { Level1Condition, Level1InterpretationItem } from "../../../../lib/testsApi";

const PER_PAGE = 5;
const DOMAIN_UMUM = "Umum (Semua)";

interface Props {
  items: Level1InterpretationItem[];
  loading: boolean;
  /** ids = "<domainId>-<kondisi>" untuk semua domain; narasi yang sama disimpan ke tiap domain. */
  onSave: (ids: string[], deskripsi: string, rekomendasi: string) => Promise<void>;
  /** Mengosongkan deskripsi & rekomendasi kondisi ini di semua domain. */
  onReset: (ids: string[]) => Promise<void>;
}

/**
 * Satu baris = satu kategori hasil yang berlaku umum untuk semua domain Level 1.
 * Backend menyimpan narasi per domain, jadi baris ini merangkum dan menyimpan ke semua domain sekaligus.
 */
interface Row {
  kondisi: Level1Condition;
  label: string;
  terindikasi: boolean;
  ids: string[];
  deskripsi: string | null;
  rekomendasi: string | null;
  /** true bila narasi antar-domain belum seragam (mis. domain baru belum terisi). */
  berbeda: boolean;
}

const BELUM = <span className="text-slate-500">Belum dikonfigurasi</span>;

export function Clamp({ text }: { text: string | null }) {
  if (!text?.trim()) return BELUM;
  return (
    <span className="line-clamp-2 text-slate-600" title={text}>
      {text}
    </span>
  );
}

/** Teks bersama bila semua domain sama; bila berbeda, teks pertama yang terisi. */
function gabung(nilai: (string | null)[]) {
  const bersih = nilai.map((v) => v?.trim() || "");
  const unik = [...new Set(bersih)];
  return { teks: bersih.find(Boolean) || null, berbeda: unik.length > 1 };
}

function susunBaris(items: Level1InterpretationItem[]): Row[] {
  const urutan: Level1Condition[] = ["belum_memenuhi", "memenuhi"];
  return urutan.flatMap((kondisi) => {
    const semua = items.map((d) => d.kondisi.find((k) => k.kondisi === kondisi)).filter((k) => k !== undefined);
    if (semua.length === 0) return [];
    const d = gabung(semua.map((k) => k.deskripsi));
    const r = gabung(semua.map((k) => k.rekomendasi));
    return [
      {
        kondisi,
        label: semua[0].label_kondisi,
        terindikasi: semua[0].terindikasi,
        ids: semua.map((k) => k.id),
        deskripsi: d.teks,
        rekomendasi: r.teks,
        berbeda: d.berbeda || r.berbeda,
      },
    ];
  });
}

/** Kategori hasil tes Level 1: dua kategori umum (belum memenuhi / memenuhi ambang) untuk semua domain. */
export default function DomainInterpretation({ items, loading, onSave, onReset }: Props) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [resetting, setResetting] = useState<Row | null>(null);

  const all = susunBaris(items);
  const q = query.trim().toLowerCase();
  const rows = q ? all.filter((r) => DOMAIN_UMUM.toLowerCase().includes(q) || r.label.toLowerCase().includes(q)) : all;
  const pager = usePagination(rows, PER_PAGE);

  const columns: Column<Row>[] = [
    { key: "domain", header: "Domain", card: "title", cell: () => <span className="font-semibold text-slate-900">{DOMAIN_UMUM}</span> },
    {
      key: "kategori",
      header: "Kategori Hasil",
      className: "lg:w-44",
      cell: (r) => <span className={`font-medium ${r.terindikasi ? "text-orange-600" : "text-emerald-600"}`}>{r.label}</span>,
    },
    {
      key: "deskripsi",
      header: "Deskripsi",
      className: "lg:max-w-56",
      cell: (r) => (
        <>
          <Clamp text={r.deskripsi} />
          {r.berbeda && <span className="mt-0.5 block text-[11px] text-amber-600">Belum seragam di semua domain</span>}
        </>
      ),
    },
    { key: "rekomendasi", header: "Rekomendasi", className: "lg:max-w-56", cell: (r) => <Clamp text={r.rekomendasi} /> },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right",
      cell: (r) => (
        <span className="inline-flex gap-3">
          <LinkButton onClick={() => setEditing(r)}>Edit</LinkButton>
          {(r.deskripsi?.trim() || r.rekomendasi?.trim()) && (
            <LinkButton danger onClick={() => setResetting(r)}>
              Kosongkan
            </LinkButton>
          )}
        </span>
      ),
    },
  ];

  return (
    <Card className="p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Kategori Hasil Level 1</h2>
        <label className="flex w-full items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 sm:w-64">
          <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              pager.setPage(1);
            }}
            placeholder="Cari berdasarkan domain..."
            aria-label="Cari domain"
            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
          />
        </label>
      </div>

      <div className="mt-4">
        <DataTable
          rows={pager.slice}
          columns={columns}
          rowKey={(r) => r.kondisi}
          empty={
            loading
              ? "Memuat kategori hasil..."
              : q
                ? "Tidak ada kategori yang cocok."
                : "Belum ada pertanyaan aktif. Tambahkan dulu di tab Pertanyaan."
          }
        />
      </div>
      {rows.length > 0 && <Pagination {...pager} unit="item" onChange={pager.setPage} />}

      {editing && (
        <NarrativeModal
          fields={[
            { label: "Domain", value: DOMAIN_UMUM },
            { label: "Kategori Hasil", value: editing.label },
          ]}
          name={editing.label}
          deskripsi={editing.berbeda ? null : editing.deskripsi}
          rekomendasi={editing.berbeda ? null : editing.rekomendasi}
          initialDeskripsi={editing.deskripsi}
          initialRekomendasi={editing.rekomendasi}
          onClose={() => setEditing(null)}
          onSave={async (d, r) => {
            await onSave(editing.ids, d, r);
            setEditing(null);
          }}
        />
      )}
      {resetting && (
        <ConfirmDialog
          title="Kosongkan narasi interpretasi?"
          message={`Deskripsi dan rekomendasi kategori "${resetting.label}" akan dikosongkan untuk semua domain. Hasil skrining yang sudah tersimpan tidak berubah.`}
          confirmLabel="Kosongkan"
          onCancel={() => setResetting(null)}
          onConfirm={() => {
            const r = resetting;
            setResetting(null);
            void onReset(r.ids);
          }}
        />
      )}
    </Card>
  );
}

/** Pop-up edit deskripsi & rekomendasi; `fields` = info yang hanya ditampilkan (abu-abu). */
export function NarrativeModal({
  fields,
  name,
  deskripsi,
  rekomendasi,
  initialDeskripsi,
  initialRekomendasi,
  onClose,
  onSave,
}: {
  fields: { label: string; value: string }[];
  /** Dipakai di toast, mis. "Kategori hasil Somatik berhasil disimpan". */
  name: string;
  deskripsi: string | null;
  rekomendasi: string | null;
  /** Isi awal kolom bila berbeda dari pembanding `deskripsi`/`rekomendasi` (yang menentukan tombol Simpan aktif). */
  initialDeskripsi?: string | null;
  initialRekomendasi?: string | null;
  onClose: () => void;
  onSave: (d: string, r: string) => Promise<void>;
}) {
  const [d, setD] = useState((initialDeskripsi !== undefined ? initialDeskripsi : deskripsi) ?? "");
  const [r, setR] = useState((initialRekomendasi !== undefined ? initialRekomendasi : rekomendasi) ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changed = d.trim() !== (deskripsi ?? "").trim() || r.trim() !== (rekomendasi ?? "").trim();
  const canSave = changed && !saving;
  const readOnly = `${inputClass.replace("bg-white", "bg-slate-100").replace("text-slate-900", "text-slate-700")} cursor-not-allowed`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(d.trim(), r.trim());
      toast.success(`Kategori hasil ${name} berhasil disimpan`);
    } catch (err) {
      setError(errorMessage(err));
      toast.error(`Kategori hasil ${name} gagal disimpan. Periksa kembali data yang dimasukkan`, errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title="Edit Kategori Hasil" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {fields.map((f, i) => (
          <Field key={f.label} label={f.label} htmlFor={`kh-info-${i}`}>
            <input id={`kh-info-${i}`} value={f.value} disabled className={readOnly} />
          </Field>
        ))}
        <Field label="Deskripsi" htmlFor="kh-desk">
          <textarea
            id="kh-desk"
            rows={4}
            value={d}
            onChange={(e) => setD(e.target.value)}
            placeholder="Tuliskan deskripsi"
            className={`${inputClass} resize-none`}
          />
        </Field>
        <Field label="Rekomendasi" htmlFor="kh-rek">
          <textarea
            id="kh-rek"
            rows={4}
            value={r}
            onChange={(e) => setR(e.target.value)}
            placeholder="Tuliskan rekomendasi"
            className={`${inputClass} resize-none`}
          />
        </Field>
        {error && <ErrorBanner message={error} />}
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
