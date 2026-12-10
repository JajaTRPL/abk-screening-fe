import { Card } from "../ui/Form";

/** Kartu angka ringkasan di dashboard sekolah. */
export default function StatCard({
  value,
  label,
  caption,
  tone,
  icon,
}: {
  value: number | string;
  label: string;
  caption: string;
  tone: string;
  icon: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <span className={`text-3xl font-bold ${tone}`}>{typeof value === "number" ? value.toLocaleString("id-ID") : value}</span>
        {icon}
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-800">{label}</p>
      <p className="mt-0.5 text-xs text-slate-400">{caption}</p>
    </Card>
  );
}
