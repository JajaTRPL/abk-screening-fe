import { Card } from "../ui/Form";

/** Deretan info singkat (label kecil + nilai), dipakai di atas halaman hasil. */
export default function InfoStrip({
  items,
  uppercase,
}: {
  items: { label: string; value: React.ReactNode }[];
  /** Label huruf kapital kecil, seperti di ringkasan sesi. */
  uppercase?: boolean;
}) {
  return (
    <Card className="flex flex-wrap gap-x-8 gap-y-3 px-5 py-4 sm:gap-0 sm:divide-x sm:divide-slate-100">
      {items.map((it) => (
        <div key={it.label} className="min-w-0 sm:px-6 sm:first:pl-0 sm:last:pr-0">
          <p className={`text-[10px] text-slate-400 ${uppercase ? "font-semibold tracking-wider uppercase" : ""}`}>{it.label}</p>
          <p className="mt-0.5 truncate text-sm font-bold text-slate-900" title={typeof it.value === "string" ? it.value : undefined}>
            {it.value}
          </p>
        </div>
      ))}
    </Card>
  );
}
