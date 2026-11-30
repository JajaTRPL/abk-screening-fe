import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon } from "../../../../components/ui/Icons";
import type { Kategori } from "../../../../lib/testsApi";

export interface QuestionFilterValue {
  domainId: number | "";
  status: "" | "aktif" | "nonaktif";
}

export const EMPTY_FILTER: QuestionFilterValue = { domainId: "", status: "" };

const selectClass =
  "w-full appearance-none rounded-lg border border-slate-200 bg-white py-2 pr-9 pl-3 text-sm text-slate-700 outline-none transition focus:border-[#3159DB] focus:ring-4 focus:ring-[#3159DB]/15";

function SelectBox({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative mt-1.5">
      <select {...props} className={selectClass}>
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

/** Tombol "Filter" yang membuka panel Filter Pertanyaan (domain + status), diterapkan lewat tombol. */
export default function QuestionFilter({
  value,
  onApply,
  domains,
  showDomain,
}: {
  value: QuestionFilterValue;
  onApply: (v: QuestionFilterValue) => void;
  domains: Kategori[];
  /** Domain hanya relevan untuk tes Level 1. */
  showDomain: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLDivElement>(null);
  const activeCount = (value.domainId !== "" ? 1 : 0) + (value.status ? 1 : 0);

  // Tutup saat klik di luar panel atau menekan Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    if (!open) setDraft(value);
    setOpen((o) => !o);
  }

  function apply(v: QuestionFilterValue) {
    onApply(v);
    setOpen(false);
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`flex items-center gap-2 rounded-lg border bg-white py-1.5 pr-2.5 pl-3 text-xs font-medium outline-none transition focus:border-[#3159DB] ${
          activeCount ? "border-[#3159DB] text-[#3159DB]" : "border-slate-200 text-slate-600 hover:bg-slate-50"
        }`}
      >
        Filter
        {activeCount > 0 && (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#3159DB] px-1 text-[10px] font-semibold text-white">
            {activeCount}
          </span>
        )}
        <ChevronDownIcon className={`h-3.5 w-3.5 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Filter Pertanyaan"
          className="absolute top-full left-0 z-30 mt-2 w-[min(18rem,calc(100vw-2rem))] rounded-xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/10"
        >
          <h3 className="text-sm font-semibold text-slate-900">Filter Pertanyaan</h3>

          <div className="mt-4 space-y-4">
            {showDomain && (
              <label className="block text-xs font-medium text-slate-700">
                Domain
                <SelectBox
                  value={draft.domainId}
                  onChange={(e) => setDraft({ ...draft, domainId: e.target.value ? Number(e.target.value) : "" })}
                >
                  <option value="">Semua Domain</option>
                  {domains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nama}
                    </option>
                  ))}
                </SelectBox>
              </label>
            )}
            <label className="block text-xs font-medium text-slate-700">
              Status
              <SelectBox
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as QuestionFilterValue["status"] })}
              >
                <option value="">Semua Status</option>
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </SelectBox>
            </label>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft(EMPTY_FILTER);
                apply(EMPTY_FILTER);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => apply(draft)}
              className="rounded-lg bg-[#3159DB] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#2849b8]"
            >
              Terapkan Filter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
