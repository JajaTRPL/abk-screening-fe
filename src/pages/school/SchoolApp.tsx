import { useState } from "react";
import AppLayout, { type Page } from "../../components/layout/AppLayout";
import { useStore } from "../../store/context";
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
  | { name: "monitor"; sessionId: string }
  | { name: "class"; kelas: string }
  | { name: "session-result"; sessionId: string }
  | { name: "student-result"; sessionId: string; studentId: string };

export default function SchoolApp({ onLogout }: { onLogout: () => void }) {
  const { school, sessions } = useStore();
  const [page, setPage] = useState<Page>("dashboard");
  const [view, setView] = useState<View>({ name: "page" });

  function show(p: Page, v: View = { name: "page" }) {
    setPage(p);
    setView(v);
    window.scrollTo({ top: 0 });
  }

  /** Sesi yang sudah selesai dibuka di hasil; yang masih berjalan dibuka di pemantauan. */
  function openSession(id: string) {
    const s = sessions.find((x) => x.id === id);
    if (s?.status === "selesai") show("results", { name: "session-result", sessionId: id });
    else show("sessions", { name: "monitor", sessionId: id });
  }

  const startCreate = () => show("sessions", { name: "create" });

  function content() {
    switch (view.name) {
      case "create":
        return (
          <CreateSessionScreen
            onCancel={() => show("sessions")}
            onCreated={(id) => show("sessions", { name: "monitor", sessionId: id })}
          />
        );
      case "monitor":
        return (
          <SessionMonitorScreen
            sessionId={view.sessionId}
            onBack={() => show("sessions")}
            onViewResults={() => show("results", { name: "session-result", sessionId: view.sessionId })}
          />
        );
      case "class":
        return <ClassStudentsScreen kelas={view.kelas} onBack={() => show("students")} />;
      case "session-result":
        return (
          <SessionResultScreen
            sessionId={view.sessionId}
            onBack={() => show("results")}
            onViewStudent={(studentId) =>
              show("results", { name: "student-result", sessionId: view.sessionId, studentId })
            }
          />
        );
      case "student-result":
        return (
          <StudentResultScreen
            sessionId={view.sessionId}
            studentId={view.studentId}
            onBackToList={() => show("results")}
            onBack={() => show("results", { name: "session-result", sessionId: view.sessionId })}
          />
        );
    }

    switch (page) {
      case "dashboard":
        return <DashboardScreen onCreate={startCreate} onOpen={openSession} />;
      case "sessions":
        return <SessionsScreen onCreate={startCreate} onOpen={openSession} />;
      case "students":
        return <StudentsScreen onOpenClass={(kelas) => show("students", { name: "class", kelas })} />;
      case "results":
        return (
          <ResultsListScreen
            onOpen={(id) => show("results", { name: "session-result", sessionId: id })}
          />
        );
    }
  }

  return (
    <AppLayout
      page={page}
      onNavigate={(p) => show(p)}
      user={{ initials: initialsOf(school.nama), name: school.nama, caption: "Akun Sekolah" }}
      onLogout={onLogout}
    >
      {content()}
    </AppLayout>
  );
}
