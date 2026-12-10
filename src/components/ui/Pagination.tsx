import { useEffect, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";

/** Potong daftar per halaman; kembali ke halaman 1 bila isi daftar berubah. */
export function usePagination<T>(items: T[], perPage: number) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / perPage));

  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);

  const current = Math.min(page, pages);
  const start = (current - 1) * perPage;
  return {
    page: current,
    pages,
    setPage,
    slice: items.slice(start, start + perPage),
    from: items.length === 0 ? 0 : start + 1,
    to: Math.min(start + perPage, items.length),
    total: items.length,
  };
}

/** Nomor halaman yang ditampilkan: selalu halaman pertama, terakhir, dan tetangga halaman aktif; sisanya jadi "…". */
function pageItems(page: number, pages: number): (number | null)[] {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1);
  const keep = new Set(
    [1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages),
  );
  const out: (number | null)[] = [];
  let prev = 0;
  for (const n of [...keep].sort((a, b) => a - b)) {
    if (n - prev === 2) out.push(n - 1);
    else if (n - prev > 2) out.push(null);
    out.push(n);
    prev = n;
  }
  return out;
}

interface Props {
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
  unit: string;
  onChange: (page: number) => void;
  /** Opsional: tampilkan pilihan jumlah item per halaman. */
  perPage?: number;
  perPageOptions?: number[];
  onPerPageChange?: (n: number) => void;
}

export default function Pagination({
  page,
  pages,
  from,
  to,
  total,
  unit,
  onChange,
  perPage,
  perPageOptions = [10, 25, 50],
  onPerPageChange,
}: Props) {
  const btn =
    "flex h-7 min-w-7 items-center justify-center rounded-md border px-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-3 text-xs text-slate-500">
      <span>
        Menampilkan {from}-{to} dari {total} {unit}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        {perPage !== undefined && onPerPageChange && (
          <select
            value={perPage}
            onChange={(e) => onPerPageChange(Number(e.target.value))}
            aria-label="Jumlah item per halaman"
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 outline-none focus:border-[#3159DB]"
          >
            {perPageOptions.map((n) => (
              <option key={n} value={n}>
                {n} {unit} per halaman
              </option>
            ))}
          </select>
        )}
        <div className="flex items-center gap-1">
          <button
            onClick={() => onChange(page - 1)}
            disabled={page === 1}
            aria-label="Halaman sebelumnya"
            className={`${btn} border-slate-200 text-slate-600 hover:bg-slate-50`}
          >
            <ChevronLeftIcon className="h-3.5 w-3.5" />
          </button>
          {pageItems(page, pages).map((n, i) =>
            n === null ? (
              <span
                key={`gap-${i}`}
                className={`${btn} border-slate-200 text-slate-400`}
                aria-hidden="true"
              >
                …
              </span>
            ) : (
              <button
                key={n}
                onClick={() => onChange(n)}
                className={`${btn} ${
                  n === page
                    ? "border-[#3159DB] bg-[#3159DB] text-white"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {n}
              </button>
            ),
          )}
          <button
            onClick={() => onChange(page + 1)}
            disabled={page === pages}
            aria-label="Halaman berikutnya"
            className={`${btn} border-slate-200 text-slate-600 hover:bg-slate-50`}
          >
            <ChevronRightIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
