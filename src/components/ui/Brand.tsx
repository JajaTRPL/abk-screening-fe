import { GraduationIcon } from "./Icons";

export default function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white">
        <GraduationIcon className="h-4 w-4" />
      </span>
      <div className="leading-tight">
        <p className="text-base font-bold text-slate-900">Kenali Potensi Anak</p>
        <p className="text-[11px] text-slate-400">Sistem Skrining Awal</p>
      </div>
    </div>
  );
}
