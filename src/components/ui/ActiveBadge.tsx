import { CheckCircleIcon, XCircleIcon } from "./Icons";

/** Label Aktif / Nonaktif untuk sekolah, tes, dan soal. */
export default function ActiveBadge({ aktif }: { aktif: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
        aktif ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
      }`}
    >
      {aktif ? (
        <CheckCircleIcon className="h-3.5 w-3.5" />
      ) : (
        <XCircleIcon className="h-3.5 w-3.5" />
      )}
      {aktif ? "Aktif" : "Nonaktif"}
    </span>
  );
}
