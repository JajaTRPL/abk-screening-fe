import { useState } from "react";
import { CheckCircleIcon, EyeIcon, EyeOffIcon, GraduationIcon, InfoIcon } from "../../components/ui/Icons";
import { ApiError, login, type Session } from "../../lib/auth";

export interface DemoAccount {
  label: string;
  email: string;
  password: string;
}

interface Props {
  /** Akun demo tetap dioper, tapi tidak lagi ditampilkan di halaman login. */
  accounts: DemoAccount[];
  onBack: () => void;
  onLogin: (session: Session) => void;
  onJoinAsStudent: () => void;
}

const REMEMBER_KEY = "skrining-abk:email";
/** Jeda singkat agar pesan "Login berhasil" sempat terbaca sebelum pindah ke dasbor. */
const SUCCESS_DELAY_MS = 900;

function readRemembered() {
  try {
    return localStorage.getItem(REMEMBER_KEY) ?? "";
  } catch {
    return "";
  }
}

export default function LoginScreen({ onBack, onLogin, onJoinAsStudent }: Props) {
  const [identity, setIdentity] = useState(readRemembered);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(() => readRemembered() !== "");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  /** true jika error berasal dari email/username atau password yang salah. */
  const [badCredentials, setBadCredentials] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || success) return;
    const id = identity.trim();
    if (!id || !password) {
      setError("Email/username dan password wajib diisi.");
      setBadCredentials(true);
      return;
    }
    setLoading(true);
    setError(null);
    setBadCredentials(false);
    let session: Session;
    try {
      session = await login(id, password);
    } catch (err) {
      const wrong = err instanceof ApiError && err.status === 401;
      setError(err instanceof Error ? err.message : "Login gagal. Coba lagi.");
      setBadCredentials(wrong);
      if (wrong) setPassword("");
      setLoading(false);
      return;
    }
    try {
      if (remember) localStorage.setItem(REMEMBER_KEY, identity.trim());
      else localStorage.removeItem(REMEMBER_KEY);
    } catch {
      // Penyimpanan browser tidak tersedia; login tetap jalan.
    }
    setLoading(false);
    setSuccess(`Login berhasil. Selamat datang, ${session.user.nama || "Pengguna"}! Mengalihkan ke dasbor…`);
    window.setTimeout(() => onLogin(session), SUCCESS_DELAY_MS);
  }

  const inputClass =
    "w-full rounded-lg border bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#3159DB] focus:bg-white focus:ring-4 focus:ring-[#3159DB]/15";
  const fieldBorder = badCredentials ? "border-red-400" : "border-slate-200";
  const labelClass = "block text-xs font-semibold text-wordmark";

  return (
    <div className="flex min-h-screen flex-col items-center bg-slate-50 px-4 py-12 font-inter sm:py-16">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#3159DB] text-white">
            <GraduationIcon className="h-5 w-5" />
          </span>
          <p className="mt-4 text-xl font-bold text-wordmark">Kenali Potensi Anak</p>
          <p className="mt-1 text-xs text-[#526079]">Skrining awal kemampuan kognitif anak usia 6–12 tahun</p>
        </div>

        <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-7 shadow-[0_12px_40px_-16px_rgba(15,23,42,0.12)]">
          <form onSubmit={submit} noValidate>
            <h1 className="text-base font-bold text-wordmark">Masuk ke Akun</h1>

            <div className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-id" className={labelClass}>
                  Email atau Username
                </label>
                <input
                  id="login-id"
                  autoComplete="username"
                  value={identity}
                  onChange={(e) => {
                    setIdentity(e.target.value);
                    setError(null);
                    setBadCredentials(false);
                  }}
                  placeholder="sdnsukamaju01@sch.id"
                  aria-invalid={badCredentials}
                  className={`${inputClass} ${fieldBorder} mt-2`}
                />
              </div>
              <div>
                <label htmlFor="login-pw" className={labelClass}>
                  Password
                </label>
                <div className="relative mt-2">
                  <input
                    id="login-pw"
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    setBadCredentials(false);
                    }}
                    placeholder="••••••••"
                    aria-invalid={badCredentials}
                    className={`${inputClass} ${fieldBorder} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-900"
                  >
                    {show ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 text-xs">
              <label className="flex items-center gap-2 text-[#526079]">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#3159DB]"
                />
                Ingat saya
              </label>
              <button
                type="button"
                onClick={() => setForgot((f) => !f)}
                className="font-medium text-[#3159DB] hover:underline"
              >
                Lupa Password?
              </button>
            </div>
            {forgot && (
              <p className="mt-3 rounded-lg bg-[#EAF0FE] px-3 py-2 text-xs text-wordmark">
                Hubungi super admin untuk mengatur ulang password akun sekolah Anda.
              </p>
            )}

            {error && (
              <div role="alert" className="mt-4 flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                <InfoIcon className="mt-px h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Login gagal</p>
                  <p className="mt-0.5">{error}</p>
                </div>
              </div>
            )}
            {success && (
              <div role="status" className="mt-4 flex gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2.5 text-xs text-green-700">
                <CheckCircleIcon className="mt-px h-4 w-4 shrink-0" />
                <p>{success}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || success !== null}
              className="mt-6 w-full rounded-lg bg-[#3159DB] py-2.5 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-wait disabled:opacity-70"
            >
              {loading ? "Memproses…" : success ? "Berhasil" : "Masuk"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#526079]">ATAU</p>

          <h2 className="mt-6 text-base font-bold text-wordmark">Orang Tua/Wali?</h2>
          <p className="mt-1.5 text-xs text-[#526079]">Anda tidak perlu akses untuk mengisi skrining anak</p>
          <button
            onClick={onJoinAsStudent}
            className="mt-6 w-full rounded-lg border-2 border-[#3159DB] bg-white py-2 text-sm font-semibold text-[#3159DB] transition hover:bg-[#EAF0FE]"
          >
            Akses Skrining Anak
          </button>
        </div>

        <p className="mt-5 text-center text-[11px] text-slate-400">© 2026 Kenali Potensi Anak. Sistem Skrining Awal.</p>
        <button onClick={onBack} className="mx-auto mt-3 block text-xs text-slate-500 hover:text-slate-700">
          ← Kembali ke beranda
        </button>
      </div>
    </div>
  );
}
