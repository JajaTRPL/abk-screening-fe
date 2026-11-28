import { useState } from "react";
import AppLayout, { type Page } from "../../components/layout/AppLayout";
import type { Session } from "../../lib/auth";
import type { KelasDto, SessionStatus, SiswaDto } from "../../lib/schoolApi";
import DashboardScreen from "./dashboard/DashboardScreen";
import ResultsListScreen from "./results/ResultsListScreen";
import SessionResultScreen from "./results/SessionResultScreen";
import StudentResultScreen from "./results/StudentResultScreen";
import CreateSessionScreen from "./sessions/CreateSessionScreen";
import SessionMonitorScreen from "./sessions/SessionMonitorScreen";
import SessionsScreen from "./sessions/SessionsScreen";
import ClassStudentsScreen from "./students/ClassStudentsScreen";
import ImportStudentsScreen from "./students/ImportStudentsScreen";
import StudentDetailScreen from "./students/StudentDetailScreen";
import { StudentFormScreen } from "./students/StudentForms";
import StudentsScreen from "./students/StudentsScreen";

function initialsOf(nama: string) {
  const parts = nama.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? "SK").slice(0, 2)).toUpperCase();
}

/** Halaman di dalam menu: daftar utama, atau halaman turunan seperti detail. */
type View =
  | { name: "page"; notice?: string }
  | { name: "create" }
  | { name: "monitor"; sessionId: number; notice?: string }
  | { name: "class"; kelasId: number; kelasNama: string; notice?: string }
  | {
      name: "student-form";
      siswa: SiswaDto | null;
      kelasList: KelasDto[];
      defaultKelasId?: number;
      /** Halaman tujuan saat kembali/selesai, beserta teks tautannya. */
      back: View;
      backLabel: string;
    }
  | { name: "student-detail"; siswaId: number; back: View; backLabel: string; notice?: string }
  | { name: "import"; back: View; backLabel: string }
  | { name: "session-result"; sessionId: number }
  | { name: "student-result"; sessionId: number; hasilId: number };

/** Halaman tujuan dengan pesan sukses, bila halaman itu bisa menampilkannya. */
function withNotice(v: View, notice?: string): View {
  if (!notice) return v;
  if (v.name === "page" || v.name === "class" || v.name === "student-detail") return { ...v, notice };
  return v;
}

const LIST: View = { name: "page" };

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
            onViewStudent={(hasilId) => show("results", { name: "student-result", sessionId: view.sessionId, hasilId })}
          />
        );
      case "class": {
        const here: View = { name: "class", kelasId: view.kelasId, kelasNama: view.kelasNama };
        const backLabel = `Kembali ke Kelas ${view.kelasNama}`;
        return (
          <ClassStudentsScreen
            key={`${view.kelasId}-${view.notice ?? ""}`}
            token={token}
            kelasId={view.kelasId}
            kelasNama={view.kelasNama}
            initialNotice={view.notice}
            onBack={() => show("students")}
            onImport={() => show("students", { name: "import", back: here, backLabel })}
            onOpenStudent={(s) => show("students", { name: "student-detail", siswaId: s.id, back: here, backLabel })}
            onAddStudent={(kelasList) =>
              show("students", { name: "student-form", siswa: null, kelasList, defaultKelasId: view.kelasId, back: here, backLabel })
            }
            onEditStudent={(siswa, kelasList) => show("students", { name: "student-form", siswa, kelasList, back: here, backLabel })}
          />
        );
      }
      case "student-form": {
        const { back } = view;
        return (
          <StudentFormScreen
            token={token}
            siswa={view.siswa}
            kelasList={view.kelasList}
            defaultKelasId={view.defaultKelasId}
            backLabel={view.backLabel}
            onBack={() => show("students", back)}
            onSaved={(_, message) => show("students", withNotice(back, message))}
            // Siswa yang dihapus tidak punya halaman detail lagi; kembali ke halaman sebelum detail.
            onDeleted={(message) => show("students", withNotice(back.name === "student-detail" ? back.back : back, message))}
          />
        );
      }
      case "student-detail": {
        const here: View = { name: "student-detail", siswaId: view.siswaId, back: view.back, backLabel: view.backLabel };
        return (
          <StudentDetailScreen
            key={view.notice ?? ""}
            token={token}
            siswaId={view.siswaId}
            notice={view.notice}
            backLabel={view.backLabel}
            onBack={() => show("students", view.back)}
            onEdit={(siswa) => show("students", { name: "student-form", siswa, kelasList: [], back: here, backLabel: "Kembali ke Detail Siswa" })}
            onViewResult={(sessionId, hasilId) => show("results", { name: "student-result", sessionId, hasilId })}
          />
        );
      }
      case "import":
        return (
          <ImportStudentsScreen
            token={token}
            backLabel={view.backLabel}
            onBack={() => show("students", view.back)}
            onDone={() => show("students", LIST)}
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
            key={view.name === "page" ? (view.notice ?? "") : ""}
            initialNotice={view.name === "page" ? view.notice : undefined}
            onImport={() => show("students", { name: "import", back: LIST, backLabel: "Kembali ke Kelola Siswa" })}
            onOpenStudent={(s) => show("students", { name: "student-detail", siswaId: s.id, back: LIST, backLabel: "Kembali ke Kelola Siswa" })}
            onAddStudent={(kelasList) =>
              show("students", { name: "student-form", siswa: null, kelasList, back: LIST, backLabel: "Kembali ke Kelola Siswa" })
            }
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
