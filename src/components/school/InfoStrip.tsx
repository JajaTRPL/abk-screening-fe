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
    <Card className="flex flex-wrap gap-x-8 gap-y-4 px-6 py-5 sm:gap-0 sm:divide-x sm:divide-slate-200">
      {items.map((it) => (
        <div key={it.label} className="min-w-0 sm:px-10 sm:first:pl-0 sm:last:pr-0">
          <p className={`text-sm text-slate-400 ${uppercase ? "font-medium tracking-wide uppercase" : ""}`}>{it.label}</p>
          <p className="mt-1 truncate text-lg font-bold text-slate-900" title={typeof it.value === "string" ? it.value : undefined}>
            {it.value}
          </p>
        </div>
      ))}
    </Card>
  );
}
