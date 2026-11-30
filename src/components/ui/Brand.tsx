import logo from "../../assets/logo.png";

export default function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <img src={logo} alt="" className="h-8 w-8 shrink-0" />
      <div className="leading-tight">
        <p className="text-sm font-bold text-slate-900">SIPENA</p>
        <p className="text-[11px] text-slate-400">Sistem Pemetaan Potensi &amp; Perkembangan Anak</p>
      </div>
    </div>
  );
}
