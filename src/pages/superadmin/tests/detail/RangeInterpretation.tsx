import { useState } from "react";
import DataTable, { LinkButton, type Column } from "../../../../components/ui/DataTable";
import { Card } from "../../../../components/ui/Form";
import { SearchIcon } from "../../../../components/ui/Icons";
import Pagination, { usePagination } from "../../../../components/ui/Pagination";
import type { Level2InterpretationItem } from "../../../../lib/testsApi";
import { ConfirmDialog } from "../../../../components/ui/Modal";
import { Clamp, NarrativeModal } from "./DomainInterpretation";

const PER_PAGE = 6;

interface Props {
  items: Level2InterpretationItem[];
  loading: boolean;
  onSave: (id: number, deskripsi: string, rekomendasi: string) => Promise<void>;
  /** Mengosongkan deskripsi & rekomendasi baris ini. */
  onReset: (id: number) => Promise<void>;
}

/** Kategori hasil tes Level 2: deskripsi & rekomendasi tiap rentang skor. */
export default function RangeInterpretation({ items, loading, onSave, onReset }: Props) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Level2InterpretationItem | null>(null);
  const [resetting, setResetting] = useState<Level2InterpretationItem | null>(null);

  const q = query.trim().toLowerCase();
  const rows = q ? items.filter((r) => r.kategori.toLowerCase().includes(q)) : items;
  const pager = usePagination(rows, PER_PAGE);

  const columns: Column<Level2InterpretationItem>[] = [
    {
      key: "kategori",
      header: "Kategori Hasil",
      card: "title",
      className: "lg:w-52",
      cell: (r) => (
        <span className="text-slate-800" title={`Rentang ${r.rentang_label}`}>
          {r.kategori}
        </span>
      ),
    },
    { key: "deskripsi", header: "Deskripsi", className: "lg:max-w-64", cell: (r) => <Clamp text={r.deskripsi} /> },
    { key: "rekomendasi", header: "Rekomendasi", className: "lg:max-w-64", cell: (r) => <Clamp text={r.rekomendasi} /> },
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
        <h2 className="text-lg font-semibold text-slate-900">Kategori Hasil Level 2</h2>
        <label className="flex w-full items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 sm:w-64">
          <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              pager.setPage(1);
            }}
            placeholder="Cari berdasarkan kategori..."
            aria-label="Cari kategori"
            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
          />
        </label>
      </div>

      <div className="mt-4">
        <DataTable
          rows={pager.slice}
          columns={columns}
          rowKey={(r) => String(r.id)}
          empty={
            loading
              ? "Memuat kategori hasil..."
              : q
                ? "Tidak ada kategori yang cocok."
                : "Belum ada rentang penilaian. Tambahkan dulu di tab Penilaian."
          }
        />
      </div>
      {rows.length > 0 && <Pagination {...pager} unit="data" onChange={pager.setPage} />}

      {editing && (
        <NarrativeModal
          fields={[{ label: "Kategori Hasil (read-only)", value: editing.kategori }]}
          name={editing.kategori}
          deskripsi={editing.deskripsi}
          rekomendasi={editing.rekomendasi}
          onClose={() => setEditing(null)}
          onSave={async (d, r) => {
            await onSave(editing.id, d, r);
            setEditing(null);
          }}
        />
      )}
      {resetting && (
        <ConfirmDialog
          title="Kosongkan narasi interpretasi?"
          message={`Deskripsi dan rekomendasi untuk ${resetting.kategori} (rentang ${resetting.rentang_label}) akan dikosongkan. Hasil skrining yang sudah tersimpan tidak berubah.`}
          confirmLabel="Kosongkan"
          onCancel={() => setResetting(null)}
          onConfirm={() => {
            const r = resetting;
            setResetting(null);
            void onReset(r.id);
          }}
        />
      )}
    </Card>
  );
}
