import logo from "../../assets/logo.png";
import { useState } from "react";
import { ChevronLeftIcon, EyeIcon, EyeOffIcon } from "../../components/ui/Icons";
import { ApiError, login, type Session } from "../../lib/auth";
import { notify } from "../../lib/notify";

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


export default function LoginScreen({ onBack, onLogin, onJoinAsStudent }: Props) {
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  /** true jika error berasal dari email/username atau password yang salah. */
  const [badCredentials, setBadCredentials] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    const id = identity.trim();
    if (!id || !password) {
      notify.error("Login gagal", "Email/username dan password wajib diisi.");
      setBadCredentials(true);
      return;
    }
    setLoading(true);
    setBadCredentials(false);
    let session: Session;
    try {
      session = await login(id, password);
    } catch (err) {
      const wrong = err instanceof ApiError && err.status === 401;
      if (wrong) notify.error("Email atau password salah", "Periksa kembali email/username dan password Anda.");
      else notify.error("Login gagal", err instanceof Error ? err.message : "Terjadi kesalahan. Coba lagi.");
      setBadCredentials(wrong);
      if (wrong) setPassword("");
      setLoading(false);
      return;
    }
    setLoading(false);
    notify.success("Login berhasil", `Selamat datang, ${session.user.nama || "Pengguna"}!`);
    onLogin(session);
  }

  const inputClass =
    "w-full rounded-lg border bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#3159DB] focus:bg-white focus:ring-4 focus:ring-[#3159DB]/15";
  const fieldBorder = badCredentials ? "border-red-400" : "border-slate-200";
  const labelClass = "block text-xs font-semibold text-wordmark";

  return (
    <div className="relative flex min-h-screen flex-col items-center bg-slate-50 px-4 pt-20 pb-12 font-inter sm:pt-20 sm:pb-16">
      <button
        onClick={onBack}
        className="absolute top-4 left-4 flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-[#526079] transition hover:bg-white hover:text-wordmark hover:shadow-sm sm:top-6 sm:left-6"
      >
        <ChevronLeftIcon className="h-4 w-4" />
        Kembali ke beranda
      </button>
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <img src={logo} alt="" className="h-12 w-12" />
          <p className="mt-4 text-xl font-bold text-wordmark">SIPENA</p>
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

            <button
              type="submit"
              disabled={loading || !identity.trim() || !password}
              className={`mt-6 w-full rounded-lg py-2.5 text-sm font-semibold transition ${
                !identity.trim() || !password
                  ? "cursor-not-allowed bg-slate-200 text-slate-400"
                  : "bg-[#3159DB] text-white hover:bg-[#2849b8] disabled:cursor-wait disabled:opacity-70"
              }`}
            >
              {loading ? "Memproses…" : "Masuk"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-400">atau</p>

          <h2 className="mt-5 text-base font-bold text-wordmark">Orang Tua/Wali?</h2>
          <p className="mt-1.5 text-xs text-[#526079]">Anda tidak perlu akses untuk mengisi skrining anak</p>
          <button
            onClick={onJoinAsStudent}
            className="mt-5 w-full rounded-lg border-2 border-[#3159DB] bg-white py-2 text-sm font-semibold text-[#3159DB] transition hover:bg-[#EAF0FE]"
          >
            Akses Skrining Anak
          </button>
        </div>

        <p className="mt-5 text-center text-[11px] text-slate-400">© 2026 SIPENA. Sistem Pemetaan Potensi &amp; Perkembangan Anak.</p>
      </div>
    </div>
  );
}
