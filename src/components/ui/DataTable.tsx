import { SortIcon } from "./Icons";

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  className?: string;
  /**
   * Peran kolom saat tampilan kartu (layar kecil):
   * "title" = judul kartu, "badge" = pojok kanan atas, "actions" = baris bawah,
   * "hidden" = disembunyikan. Tanpa peran = baris "label: nilai".
   */
  card?: "title" | "badge" | "actions" | "hidden";
}

interface Props<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  empty?: string;
}

/** Tabel di layar lebar, otomatis jadi daftar kartu di HP & tablet. */
export default function DataTable<T>({ rows, columns, rowKey, empty = "Belum ada data." }: Props<T>) {
  if (rows.length === 0) {
    return <p className="py-10 text-center text-sm text-slate-400">{empty}</p>;
  }

  const title = columns.find((c) => c.card === "title");
  const badge = columns.find((c) => c.card === "badge");
  const actions = columns.find((c) => c.card === "actions");
  const rest = columns.filter((c) => !c.card);

  return (
    <>
      <ul className="divide-y divide-slate-100 lg:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className="px-2 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 font-semibold text-slate-900">
                {title?.cell(row)}
              </div>
              {badge && <div className="shrink-0">{badge.cell(row)}</div>}
            </div>
            {rest.length > 0 && (
              <dl className="mt-1.5 space-y-0.5 text-xs">
                {rest.map((c) => (
                  <div key={c.key} className="flex gap-1.5">
                    <dt className="shrink-0 text-slate-400">{c.header}:</dt>
                    <dd className="min-w-0 text-slate-600">{c.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            )}
            {actions && <div className="mt-2 flex gap-4">{actions.cell(row)}</div>}
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="bg-slate-50 text-xs text-slate-600">
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={`px-4 py-3 font-medium first:rounded-l-lg last:rounded-r-lg ${c.className ?? ""}`}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} className="border-b border-slate-100 last:border-0">
                {columns.map((c) => (
                  <td key={c.key} className={`px-4 py-3 text-[13px] ${c.className ?? ""}`}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Judul kolom yang bisa diklik untuk mengurutkan. */
export function SortHeader({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1 font-medium ${active ? "text-slate-900" : ""}`}
    >
      {label}
      <SortIcon className="h-3 w-3" />
    </button>
  );
}

export function LinkButton({
  onClick,
  children,
  danger,
}: {
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`font-semibold hover:underline ${
        danger ? "text-red-600 hover:text-red-700" : "text-[#3159DB] hover:text-[#2849b8]"
      }`}
    >
      {children}
    </button>
  );
}
