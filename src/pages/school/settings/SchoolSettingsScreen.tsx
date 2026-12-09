import { Card } from "../../../components/ui/Form";
import { LogoutIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import type { AuthUser } from "../../../lib/auth";
import { schoolInitials } from "../../../lib/school";

interface Props {
  user: AuthUser;
  onLogout: () => void;
}

/** Satu baris info sekolah, tampil seperti input yang tidak bisa diubah. */
function Field({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-600">{label}</p>
      <div className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900">
        {value?.trim() ? value : <span className="text-slate-400">-</span>}
      </div>
    </div>
  );
}

/**
 * Pengaturan Sekolah: informasi sekolah (hanya baca; data dikelola Super Admin) dan akun yang sedang masuk.
 */
export default function SchoolSettingsScreen({ user, onLogout }: Props) {
  return (
    <>
      <PageHeader title="Pengaturan Sekolah" subtitle="Kelola informasi sekolah dan detail akun pengguna." />

      <Card className="mt-6 space-y-4 p-5">
        <h2 className="text-sm font-bold text-slate-900">Informasi Sekolah</h2>
        <Field label="Nama Sekolah" value={user.nama} />
        <Field label="Email Sekolah" value={user.email} />
        <Field label="NPSN" value={user.npsn} />
        <Field label="Alamat Lengkap" value={user.alamat} />
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="text-sm font-bold text-slate-900">Akun</h2>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">
              {schoolInitials(user.nama)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user.nama}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <LogoutIcon className="h-4 w-4" />
            Keluar
          </button>
        </div>
      </Card>
    </>
  );
}
