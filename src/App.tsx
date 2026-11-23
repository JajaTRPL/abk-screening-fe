import { useEffect, useState } from "react";
import { setUnauthorizedHandler } from "./lib/api";
import { clearSession, fetchMe, loadSession, logout, saveSession, type Session } from "./lib/auth";
import LoginScreen, { type DemoAccount } from "./pages/auth/LoginScreen";
import HeroScreen from "./pages/landing/HeroScreen";
import SchoolApp from "./pages/school/SchoolApp";
import StudentApp from "./pages/student/StudentApp";
import SuperAdminApp from "./pages/superadmin/SuperAdminApp";
import AppStoreProvider from "./store/AppStoreProvider";

type Stage = "hero" | "login" | "school" | "superadmin" | "student";

/** Akun demo dari seed backend. Password = SEED_PASSWORD di .env backend (isi VITE_DEMO_PASSWORD di .env.local). */
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD ?? "";
const DEMO_ACCOUNTS: DemoAccount[] = [
  { label: "Sekolah", email: "sekolah@demo.test", password: DEMO_PASSWORD },
  { label: "Super Admin", email: "superadmin@demo.test", password: DEMO_PASSWORD },
];

export default function App() {
  return (
    <AppStoreProvider>
      <Router />
    </AppStoreProvider>
  );
}

/** Menentukan bagian aplikasi yang tampil: beranda, login, sekolah, super admin, atau siswa. */
function Router() {
  const [stage, setStage] = useState<Stage>("hero");
  const [session, setSession] = useState<Session | null>(null);

  function go(next: Stage) {
    setStage(next);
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
    go("hero");
  }

  // Token kedaluwarsa/ditolak backend (401) pada permintaan mana pun → keluar otomatis.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      setSession(null);
      go("login");
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  // Memulihkan sesi setelah refresh: token tersimpan diverifikasi ulang ke /auth/me.
  useEffect(() => {
    const saved = loadSession();
    if (!saved) return;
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
      return <SchoolApp onLogout={handleLogout} />;
    case "superadmin":
      return session ? <SuperAdminApp session={session} onLogout={handleLogout} /> : null;
    case "student":
      return <StudentApp onExit={() => go("login")} />;
  }
}
