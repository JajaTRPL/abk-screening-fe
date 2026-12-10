/** Ikon status Aktif: lingkaran dengan centang yang menembus keluar lingkaran. */
function AktifIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M21.8 10A10 10 0 1 1 17 3.34" />
      <path d="m9 11 3 3L22 4" />
    </svg>
  );
}

/** Ikon status Nonaktif: lingkaran berisi merah muda dengan tanda silang. */
function NonaktifIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" className="fill-red-100" />
      <path d="m15 9-6 6M9 9l6 6" />
    </svg>
  );
}

/** Label Aktif / Nonaktif untuk sekolah, tes, dan soal. */
export default function ActiveBadge({ aktif }: { aktif: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        aktif ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
      }`}
    >
      {aktif ? (
        <AktifIcon className="h-4 w-4 shrink-0 text-emerald-600" />
      ) : (
        <NonaktifIcon className="h-4 w-4 shrink-0 text-red-600" />
      )}
      {aktif ? "Aktif" : "Nonaktif"}
    </span>
  );
}
