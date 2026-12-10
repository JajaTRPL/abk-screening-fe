import { useEffect, useState } from "react";
import { setUnauthorizedHandler } from "./lib/api";
import { clearSession, fetchMe, loadSession, logout, saveSession, type Session } from "./lib/auth";
import { notify } from "./lib/notify";
import LoginScreen, { type DemoAccount } from "./pages/auth/LoginScreen";
import HeroScreen from "./pages/landing/HeroScreen";
import SchoolApp from "./pages/school/SchoolApp";
import StudentApp from "./pages/student/StudentApp";
import SuperAdminApp from "./pages/superadmin/SuperAdminApp";

type Stage = "hero" | "login" | "school" | "superadmin" | "student";

/** Halaman publik disimpan di hash URL (#/login, #/skrining) agar tetap sama setelah reload. */
const HASH: Partial<Record<Stage, string>> = { login: "#/login", student: "#/skrining" };

function stageFromHash(): Stage {
  // Tautan undangan sesi memakai #/skrining?kode=..., jadi bagian setelah "?" diabaikan.
  const path = window.location.hash.split("?")[0];
  const found = (Object.entries(HASH) as [Stage, string][]).find(([, h]) => h === path);
  return found ? found[0] : "hero";
}

/** Akun demo dari seed backend. Password = SEED_PASSWORD di .env backend (isi VITE_DEMO_PASSWORD di .env.local). */
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD ?? "";
const DEMO_ACCOUNTS: DemoAccount[] = [
  { label: "Sekolah", email: "sekolah@demo.test", password: DEMO_PASSWORD },
  { label: "Super Admin", email: "superadmin@demo.test", password: DEMO_PASSWORD },
];

/** Menentukan bagian aplikasi yang tampil: beranda, login, sekolah, super admin, atau orang tua/wali. */
export default function App() {
  const [stage, setStage] = useState<Stage>(stageFromHash);
  const [session, setSession] = useState<Session | null>(null);

  function go(next: Stage) {
    setStage(next);
    const hash = HASH[next] ?? "";
    if (window.location.hash.split("?")[0] !== hash) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
    }
    window.scrollTo({ top: 0 });
  }

  function enter(s: Session) {
    saveSession(s);
    setSession(s);
    go(s.role === "superadmin" ? "superadmin" : "school");
  }

  function handleLogout() {
    if (session) void logout(session.token);
    clearSession();
    setSession(null);
    notify.success("Berhasil keluar", "Sampai jumpa lagi!");
    go("hero");
  }

  // Token kedaluwarsa/ditolak backend (401) pada permintaan mana pun → keluar otomatis.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      setSession(null);
      notify.info("Sesi berakhir", "Silakan masuk kembali untuk melanjutkan.");
      go("login");
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  // Memulihkan sesi setelah refresh: token tersimpan diverifikasi ulang ke /auth/me.
  useEffect(() => {
    const saved = loadSession();
    // Halaman orang tua/wali (mis. dari tautan undangan sesi) tidak dialihkan ke dashboard walau ada akun yang masih masuk.
    if (!saved || stageFromHash() === "student") return;
    let cancelled = false;
    fetchMe(saved.token)
      .then((s) => {
        if (!cancelled) enter(s);
      })
      .catch(() => {
        if (!cancelled) clearSession();
      });
    return () => {
      cancelled = true;
    };
  }, []);

  switch (stage) {
    case "hero":
      return <HeroScreen onStart={() => go("login")} />;
    case "login":
      return (
        <LoginScreen
          accounts={DEMO_ACCOUNTS}
          onBack={() => go("hero")}
          onLogin={enter}
          onJoinAsStudent={() => go("student")}
        />
      );
    case "school":
      return session ? <SchoolApp session={session} onLogout={handleLogout} /> : null;
    case "superadmin":
      return session ? <SuperAdminApp session={session} onLogout={handleLogout} /> : null;
    case "student":
      return <StudentApp onExit={() => go("login")} />;
  }
}
