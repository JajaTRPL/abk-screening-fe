import { SESSION_STATUS, type SessionStatus } from "../../lib/schoolApi";
import { CheckCircleIcon, ClockIcon, RefreshIcon } from "../ui/Icons";

const TONE = {
  blue: { className: "bg-blue-50 text-blue-700", icon: RefreshIcon },
  orange: { className: "bg-orange-50 text-orange-700", icon: ClockIcon },
  green: { className: "bg-emerald-50 text-emerald-700", icon: CheckCircleIcon },
};

export function SessionStatusBadge({ status }: { status: SessionStatus }) {
  const s = SESSION_STATUS[status];
  const tone = TONE[s.tone];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ${tone.className}`}>
      <tone.icon className="h-3.5 w-3.5" />
      {s.label}
    </span>
  );
}

/** Status pengisian satu peserta di sebuah sesi. */
export function ParticipantStatusBadge({ selesai, sesiSelesai }: { selesai: boolean; sesiSelesai: boolean }) {
  const s = selesai
    ? { label: "Selesai", className: "bg-emerald-50 text-emerald-700" }
    : sesiSelesai
      ? { label: "Belum Selesai", className: "bg-slate-100 text-slate-600" }
      : { label: "Mengerjakan", className: "bg-orange-50 text-orange-700" };
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${s.className}`}>
      {s.label}
    </span>
  );
}
