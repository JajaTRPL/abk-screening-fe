import { FolderIcon } from "../ui/Icons";

/** Tombol "Ekspor Hasil": garis tepi (default) atau biru penuh saat ada pilihan. */
export default function ExportButton({
  onClick,
  primary,
  busy,
  label = "Ekspor Hasil",
}: {
  onClick: () => void;
  primary?: boolean;
  busy?: boolean;
  label?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={busy}
      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-wait disabled:opacity-60 ${
        primary
          ? "bg-[#3159DB] text-white hover:bg-[#2849b8]"
          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
      }`}
    >
      {!primary && <FolderIcon className="h-4 w-4" />}
      {busy ? "Mengekspor..." : label}
    </button>
  );
}

/** Checkbox kecil untuk baris tabel. */
export function RowCheckbox({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      ref={(el) => {
        if (el) el.indeterminate = !!indeterminate && !checked;
      }}
      onChange={(e) => onChange(e.target.checked)}
      className="h-4 w-4 cursor-pointer rounded border-slate-300 align-middle accent-[#3159DB]"
    />
  );
}
