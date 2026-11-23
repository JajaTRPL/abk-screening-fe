import {
  SESSION_STATUS,
  STUDENT_STATUS,
  type SessionStatus,
  type StudentStatus,
} from "../../lib/session";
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
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${tone.className}`}>
      <tone.icon className="h-4 w-4" />
      {s.label}
    </span>
  );
}

export function StudentStatusBadge({ status }: { status: StudentStatus }) {
  const s = STUDENT_STATUS[status];
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${s.className}`}>
      {s.label}
    </span>
  );
}
