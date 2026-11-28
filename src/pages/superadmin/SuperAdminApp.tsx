import { useMemo, useState } from "react";
import SidebarLayout, { type NavItem } from "../../components/layout/SidebarLayout";
import { ClipboardIcon, FolderIcon, HomeIcon } from "../../components/ui/Icons";
import type { Session } from "../../lib/auth";
import { superAdminScope } from "../../lib/schoolApi";
import type { SchoolAccount } from "../../lib/superadmin";
import ResultsListScreen from "../school/results/ResultsListScreen";
import SessionResultScreen from "../school/results/SessionResultScreen";
import StudentResultScreen from "../school/results/StudentResultScreen";
import SuperAdminDashboard from "./dashboard/SuperAdminDashboard";
import SchoolFormScreen from "./schools/SchoolFormScreen";
import SchoolsScreen from "./schools/SchoolsScreen";
import TestDetailScreen from "./tests/detail/TestDetailScreen";
import TestsScreen from "./tests/TestsScreen";

export type SAPage = "dashboard" | "schools" | "tests";

const NAV: NavItem<SAPage>[] = [
  { id: "dashboard", label: "Dashboard", short: "Dashboard", icon: HomeIcon },
  { id: "schools", label: "Kelola Sekolah", short: "Sekolah", icon: FolderIcon },
  { id: "tests", label: "Tes Skrining", short: "Tes", icon: ClipboardIcon },
];

/** Halaman di dalam menu Kelola Sekolah. */
type SchoolView =
  | { name: "list" }
  | { name: "form"; school: SchoolAccount | null }
  | { name: "school"; school: SchoolAccount }
  | { name: "session"; school: SchoolAccount; sessionId: number }
  | { name: "student"; school: SchoolAccount; sessionId: number; hasilId: number };

function initialsOf(nama: string) {
  const parts = nama.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? "SA").slice(0, 2)).toUpperCase();
}

function Crumbs({ items }: { items: { label: string; onClick?: () => void }[] }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5 text-xs">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <span>&gt;</span>}
          {it.onClick ? (
            <button onClick={it.onClick} className="font-medium text-[#3159DB] hover:underline">
              {it.label}
            </button>
          ) : (
            <span className="text-slate-600">{it.label}</span>
          )}
        </span>
      ))}
    </span>
  );
}

export default function SuperAdminApp({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const [page, setPage] = useState<SAPage>("dashboard");
  const [openTestId, setOpenTestId] = useState<number | null>(null);
  const [schoolView, setSchoolView] = useState<SchoolView>({ name: "list" });
  const { token, user } = session;

  const schoolId = schoolView.name === "list" || schoolView.name === "form" ? null : schoolView.school.id;
  // Objek cakupan dibuat sekali per sekolah agar tidak memicu pemuatan ulang data di setiap render.
  const scope = useMemo(() => (schoolId === null ? null : superAdminScope(token, schoolId)), [token, schoolId]);

  function navigate(p: SAPage) {
    setPage(p);
    setOpenTestId(null);
    setSchoolView({ name: "list" });
    window.scrollTo({ top: 0 });
  }

  function showSchool(v: SchoolView) {
    setSchoolView(v);
    window.scrollTo({ top: 0 });
  }

  function schoolsContent() {
    const toList = () => showSchool({ name: "list" });
    const v = schoolView;
    switch (v.name) {
      case "list":
        return (
          <SchoolsScreen
            token={token}
            onAdd={() => showSchool({ name: "form", school: null })}
            onEdit={(school) => showSchool({ name: "form", school })}
            onOpen={(school) => showSchool({ name: "school", school })}
          />
        );
      case "form":
        return <SchoolFormScreen token={token} school={v.school} onBack={toList} onSaved={toList} />;
      case "school":
        return (
          <ResultsListScreen
            key={v.school.id}
            token={scope!}
            title={v.school.nama}
            subtitle="Daftar sesi skrining sekolah."
            statusFilter
            breadcrumb={<Crumbs items={[{ label: "Kelola Sekolah", onClick: toList }, { label: v.school.nama }]} />}
            onOpen={(sessionId) => showSchool({ name: "session", school: v.school, sessionId })}
          />
        );
      case "session": {
        const toSchool = () => showSchool({ name: "school", school: v.school });
        return (
          <SessionResultScreen
            token={scope!}
            sessionId={v.sessionId}
            onBack={toSchool}
            breadcrumb={(_kode, nama) => (
              <Crumbs items={[{ label: "Kelola Sekolah", onClick: toList }, { label: v.school.nama, onClick: toSchool }, { label: nama }]} />
            )}
            onViewStudent={(hasilId) => showSchool({ name: "student", school: v.school, sessionId: v.sessionId, hasilId })}
          />
        );
      }
      case "student": {
        const toSchool = () => showSchool({ name: "school", school: v.school });
        const toSession = () => showSchool({ name: "session", school: v.school, sessionId: v.sessionId });
        return (
          <StudentResultScreen
            token={scope!}
            hasilId={v.hasilId}
            onBackToList={toSchool}
            onBack={toSession}
            breadcrumb={(h) => (
              <Crumbs
                items={[
                  { label: "Kelola Sekolah", onClick: toList },
                  { label: v.school.nama, onClick: toSchool },
                  { label: h.sesi.nama, onClick: toSession },
                  { label: h.siswa.nama },
                ]}
              />
            )}
          />
        );
      }
    }
  }

  return (
    <SidebarLayout
      nav={NAV}
      active={page}
      onNavigate={navigate}
      user={{ initials: initialsOf(user.nama), name: user.nama, caption: "Administrator Utama" }}
      onLogout={onLogout}
    >
      {page === "dashboard" && <SuperAdminDashboard token={token} />}
      {page === "schools" && schoolsContent()}
      {page === "tests" && openTestId === null && (
        <TestsScreen
          token={token}
          onOpen={(id) => {
            setOpenTestId(id);
            window.scrollTo({ top: 0 });
          }}
        />
      )}
      {page === "tests" && openTestId !== null && <TestDetailScreen token={token} testId={openTestId} onBack={() => setOpenTestId(null)} />}
    </SidebarLayout>
  );
}
