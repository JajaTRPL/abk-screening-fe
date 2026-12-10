import { useState } from "react";
import Brand from "../ui/Brand";
import { ConfirmDialog } from "../ui/Modal";
import { LogoutIcon, type HomeIcon } from "../ui/Icons";

export interface NavItem<P extends string> {
  id: P;
  label: string;
  /** Label pendek untuk menu di layar kecil. */
  short: string;
  icon: typeof HomeIcon;
}

interface Props<P extends string> {
  nav: NavItem<P>[];
  active: P;
  onNavigate: (page: P) => void;
  /** Profil di pojok kiri bawah sidebar. */
  user?: { initials: string; name: string; caption: string };
  /** Jika diisi, tombol keluar (ikon pintu) tampil di samping profil. */
  onLogout?: () => void;
  /** Elemen melayang tambahan, mis. chatbot. */
  floating?: React.ReactNode;
  children: React.ReactNode;
}

/** Kerangka dashboard: sidebar di desktop, menu tab di HP. */
export default function SidebarLayout<P extends string>({
  nav,
  active,
  onNavigate,
  user,
  onLogout,
  floating,
  children,
}: Props<P>) {
  const [confirmLogout, setConfirmLogout] = useState(false);
  const logoutButton = onLogout && (
    <button
      type="button"
      onClick={() => setConfirmLogout(true)}
      aria-label="Keluar"
      title="Keluar"
      className="ml-auto shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
    >
      <LogoutIcon className="h-5 w-5" />
    </button>
  );

  return (
    <div className="flex min-h-screen bg-[#f6f8fb] font-inter">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-slate-100 bg-white px-4 py-6 md:flex">
        <Brand />
        <nav className="mt-7 space-y-0.5">
          {nav.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition ${
                active === id
                  ? "bg-[#EAF0FE] text-[#3159DB]"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>

        {user && (
          <div className="mt-auto flex items-center gap-2.5 border-t border-slate-100 pt-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">
              {user.initials}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-[11px] text-slate-400">{user.caption}</p>
            </div>
            {logoutButton}
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Navigasi versi layar kecil */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 pt-3 md:hidden">
          <div className="flex items-center">
            <Brand />
            {logoutButton}
          </div>
          <nav
            className="mt-3 grid gap-1 pb-2"
            style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}
          >
            {nav.map(({ id, short, icon: Icon }) => (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className={`flex min-w-0 flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-xs font-medium sm:flex-row sm:justify-center sm:gap-1.5 sm:text-sm ${
                  active === id ? "bg-brand-50 text-brand-600" : "text-slate-600"
                }`}
              >
                <Icon />
                <span className="max-w-full truncate">{short}</span>
              </button>
            ))}
          </nav>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>

      {floating}

      {confirmLogout && onLogout && (
        <ConfirmDialog
          title="Keluar dari SIPENA?"
          message="Anda perlu masuk kembali untuk mengakses dashboard."
          confirmLabel="Keluar"
          cancelLabel="Batal"
          onCancel={() => setConfirmLogout(false)}
          onConfirm={() => {
            setConfirmLogout(false);
            onLogout();
          }}
        />
      )}
    </div>
  );
}
