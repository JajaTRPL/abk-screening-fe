import { useState } from "react";
import { Card } from "../../../../components/ui/Form";
import { ChevronDownIcon } from "../../../../components/ui/Icons";
import type { Level1InterpretationItem } from "../../../../lib/testsApi";
import NarrativeEditor from "./NarrativeEditor";

interface Props {
  items: Level1InterpretationItem[];
  /** id = "<domainId>-<kondisi>". */
  onSave: (id: string, deskripsi: string, rekomendasi: string) => Promise<void>;
}

/** Interpretasi tes Level 1: akordeon per domain, tiap domain punya teks untuk 2 kondisi hasil. */
export default function DomainInterpretation({ items, onSave }: Props) {
  const [openId, setOpenId] = useState<number | null>(null);

  if (items.length === 0) {
    return <p className="mt-6 text-sm text-slate-400">Belum ada pertanyaan aktif. Tambahkan dulu di tab Pertanyaan.</p>;
  }

  return (
    <Card className="mt-4 p-4 sm:p-6">
      <ul className="divide-y divide-slate-200 border-b border-slate-200">
        {items.map((d) => {
          const open = openId === d.kategori_id;
          return (
            <li key={d.kategori_id}>
              <button
                onClick={() => setOpenId(open ? null : d.kategori_id)}
                aria-expanded={open}
                className="flex w-full items-center justify-between gap-3 px-2 py-4 text-left sm:px-5"
              >
                <span className="font-semibold text-slate-900">{d.nama_domain}</span>
                <ChevronDownIcon className={`h-5 w-5 shrink-0 text-slate-500 transition ${open ? "rotate-180" : ""}`} />
              </button>

              {open && (
                <div className="space-y-5 px-2 pb-5 sm:px-5">
                  {d.kondisi.map((k) => (
                    <div
                      key={k.id}
                      className={`rounded-xl border p-4 ${k.terindikasi ? "border-orange-200 bg-orange-50/30" : "border-slate-200"}`}
                    >
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          k.terindikasi ? "bg-orange-50 text-orange-700" : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {k.label_kondisi}
                      </span>
                      <NarrativeEditor id={k.id} deskripsi={k.deskripsi} rekomendasi={k.rekomendasi} onSave={(des, rek) => onSave(k.id, des, rek)} />
                    </div>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
