import logo from "../../assets/logo.png";

/** Kerangka halaman sesi skrining: bilah atas + konten di tengah. */
export default function SessionShell({
  children,
  centered = true,
  title = "SIPENA",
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
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src={logo} alt="" className="h-8 w-8 shrink-0" />
            <span className="truncate text-sm font-semibold text-slate-900">{title}</span>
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
  className = "max-w-md",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_12px_40px_-16px_rgba(15,23,42,0.12)] sm:p-8 ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeading({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{description}</p>
    </div>
  );
}

export const sessionInputClass =
  "w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/15";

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
      <label htmlFor={htmlFor} className="block text-xs font-medium text-slate-700">
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}

/** Kolom isian yang hanya ditampilkan untuk dikonfirmasi. */
export function ReadonlyField({ label, value }: { label: string; value: string }) {
  return (
    <SessionField label={label}>
      <div className="rounded-lg bg-slate-100 px-3.5 py-2.5 text-sm text-slate-700">{value}</div>
    </SessionField>
  );
}

export const primaryButtonClass =
  "rounded-lg bg-[#3159DB] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400";

export const secondaryButtonClass =
  "rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50";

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
    <div className="mt-8 flex items-center justify-end gap-3">
      <button type="button" onClick={onBack} className={secondaryButtonClass}>
        Kembali
      </button>
      <button type={onSubmit ? "button" : "submit"} onClick={onSubmit} disabled={disabled} className={primaryButtonClass}>
        {submitLabel}
      </button>
    </div>
  );
}
