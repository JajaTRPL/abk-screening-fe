import { useState } from "react";
import AppLayout, { type Page } from "../../components/layout/AppLayout";
import type { Session } from "../../lib/auth";
import type { SessionStatus } from "../../lib/schoolApi";
import DashboardScreen from "./dashboard/DashboardScreen";
import ResultsListScreen from "./results/ResultsListScreen";
import SessionResultScreen from "./results/SessionResultScreen";
import StudentResultScreen from "./results/StudentResultScreen";
import CreateSessionScreen from "./sessions/CreateSessionScreen";
import SessionMonitorScreen from "./sessions/SessionMonitorScreen";
import SessionsScreen from "./sessions/SessionsScreen";
import ClassStudentsScreen from "./students/ClassStudentsScreen";
import StudentsScreen from "./students/StudentsScreen";

function initialsOf(nama: string) {
  const parts = nama.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? "SK").slice(0, 2)).toUpperCase();
}

/** Halaman di dalam menu: daftar utama, atau halaman turunan seperti detail. */
type View =
  | { name: "page" }
  | { name: "create" }
  | { name: "monitor"; sessionId: number; notice?: string }
  | { name: "class"; kelasId: number; kelasNama: string }
  | { name: "session-result"; sessionId: number }
  | { name: "student-result"; sessionId: number; hasilId: number };

export default function SchoolApp({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const { token, user } = session;
  const [page, setPage] = useState<Page>("dashboard");
  const [view, setView] = useState<View>({ name: "page" });

  function show(p: Page, v: View = { name: "page" }) {
    setPage(p);
    setView(v);
    window.scrollTo({ top: 0 });
  }

  /** Sesi yang sudah selesai dibuka di hasil; yang lain dibuka di pemantauan. */
  function openSession(id: number, status: SessionStatus) {
    if (status === "selesai") show("results", { name: "session-result", sessionId: id });
    else show("sessions", { name: "monitor", sessionId: id });
  }

  const startCreate = () => show("sessions", { name: "create" });

  function content() {
    switch (view.name) {
      case "create":
        return (
          <CreateSessionScreen
            token={token}
            onCancel={() => show("sessions")}
            onCreated={(id, message) => show("sessions", { name: "monitor", sessionId: id, notice: message })}
          />
        );
      case "monitor":
        return (
          <SessionMonitorScreen
            token={token}
            sessionId={view.sessionId}
            initialNotice={view.notice}
            onBack={() => show("sessions")}
            onViewResults={() => show("results", { name: "session-result", sessionId: view.sessionId })}
          />
        );
      case "class":
        return (
          <ClassStudentsScreen
            token={token}
            kelasId={view.kelasId}
            kelasNama={view.kelasNama}
            onBack={() => show("students")}
          />
        );
      case "session-result":
        return (
          <SessionResultScreen
            token={token}
            sessionId={view.sessionId}
            onBack={() => show("results")}
            onViewStudent={(hasilId) => show("results", { name: "student-result", sessionId: view.sessionId, hasilId })}
          />
        );
      case "student-result":
        return (
          <StudentResultScreen
            token={token}
            hasilId={view.hasilId}
            onBackToList={() => show("results")}
            onBack={() => show("results", { name: "session-result", sessionId: view.sessionId })}
          />
        );
    }

    switch (page) {
      case "dashboard":
        return <DashboardScreen token={token} onCreate={startCreate} onOpen={openSession} />;
      case "sessions":
        return <SessionsScreen token={token} onCreate={startCreate} onOpen={openSession} />;
      case "students":
        return (
          <StudentsScreen
            token={token}
            onOpenClass={(k) => show("students", { name: "class", kelasId: k.id, kelasNama: k.nama })}
          />
        );
      case "results":
        return <ResultsListScreen token={token} onOpen={(id) => show("results", { name: "session-result", sessionId: id })} />;
    }
  }

  return (
    <AppLayout
      page={page}
      onNavigate={(p) => show(p)}
      user={{ initials: initialsOf(user.nama), name: user.nama, caption: "Akun Sekolah" }}
      onLogout={onLogout}
    >
      {content()}
    </AppLayout>
  );
}
