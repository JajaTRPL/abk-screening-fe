import { GraduationIcon } from "../ui/Icons";

/** Kerangka halaman sesi skrining: bilah atas + konten di tengah. */
export default function SessionShell({
  children,
  centered = true,
  title = "Kenali Potensi Anak",
  badge,
  header = true,
}: {
  children: React.ReactNode;
  centered?: boolean;
  title?: string;
  /** Teks pil di kanan bilah atas, mis. "Sesi Aktif: ABC123". */
  badge?: string;
  header?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      {header && (
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-4 sm:px-12 sm:py-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white">
              <GraduationIcon className="h-5 w-5" />
            </span>
            <span className="truncate font-semibold text-slate-900 sm:text-lg">{title}</span>
          </div>
          {badge && (
            <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 sm:px-4 sm:text-sm">
              {badge}
            </span>
          )}
        </header>
      )}
      <div
        className={
          centered
            ? "flex flex-1 items-center justify-center px-4 py-10 sm:py-16"
            : "flex flex-1 flex-col"
        }
      >
        {children}
      </div>
    </div>
  );
}

export function SessionCard({
  children,
  className = "max-w-xl",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`w-full rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_12px_40px_-16px_rgba(15,23,42,0.12)] sm:p-12 ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeading({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 sm:text-[28px]">{title}</h1>
      <p className="mt-2 leading-relaxed text-slate-500">{description}</p>
    </div>
  );
}

export const sessionInputClass =
  "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/15";

export function SessionField({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-slate-600">
        {label}
      </label>
      <div className="mt-2">{children}</div>
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}

/** Kolom isian yang hanya ditampilkan untuk dikonfirmasi. */
export function ReadonlyField({ label, value }: { label: string; value: string }) {
  return (
    <SessionField label={label}>
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900">{value}</div>
    </SessionField>
  );
}

export const primaryButtonClass =
  "rounded-lg bg-brand-500 px-7 py-3 font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400";

export const secondaryButtonClass =
  "rounded-lg border border-slate-200 bg-white px-6 py-3 font-semibold text-slate-600 transition hover:bg-slate-50";

export function SessionActions({
  onBack,
  submitLabel = "Lanjutkan",
  disabled,
  onSubmit,
}: {
  onBack: () => void;
  submitLabel?: string;
  disabled?: boolean;
  onSubmit?: () => void;
}) {
  return (
    <div className="mt-10 flex items-center justify-end gap-3">
      <button type="button" onClick={onBack} className={secondaryButtonClass}>
        Kembali
      </button>
      <button type={onSubmit ? "button" : "submit"} onClick={onSubmit} disabled={disabled} className={primaryButtonClass}>
        {submitLabel}
      </button>
    </div>
  );
}
