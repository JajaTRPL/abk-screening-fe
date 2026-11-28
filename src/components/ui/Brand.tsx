import { GraduationIcon } from "./Icons";

export default function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3159DB] text-white">
        <GraduationIcon className="h-4 w-4" />
      </span>
      <div className="leading-tight">
        <p className="text-sm font-bold text-slate-900">Skrining ABK</p>
        <p className="text-[11px] text-slate-400">Sistem Skrining Awal</p>
      </div>
    </div>
  );
}
