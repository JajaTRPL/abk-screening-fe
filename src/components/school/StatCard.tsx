import { Card } from "../ui/Form";

/** Kartu angka ringkasan di dashboard sekolah. */
export default function StatCard({
  value,
  label,
  caption,
  tone,
  icon,
}: {
  value: number;
  label: string;
  caption: string;
  tone: string;
  icon: React.ReactNode;
}) {
  return (
    <Card className="p-6 sm:p-7">
      <div className="flex items-start justify-between">
        <span className={`text-5xl font-bold ${tone}`}>{value.toLocaleString("id-ID")}</span>
        {icon}
      </div>
      <p className="mt-4 text-lg font-semibold text-slate-800">{label}</p>
      <p className="mt-1 text-sm text-slate-400">{caption}</p>
    </Card>
  );
}
