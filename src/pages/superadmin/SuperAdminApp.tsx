import { useState } from "react";
import SidebarLayout, { type NavItem } from "../../components/layout/SidebarLayout";
import { ClipboardIcon, FolderIcon, HomeIcon } from "../../components/ui/Icons";
import type { Session } from "../../lib/auth";
import SuperAdminDashboard from "./dashboard/SuperAdminDashboard";
import SchoolsScreen from "./schools/SchoolsScreen";
import TestDetailScreen from "./tests/detail/TestDetailScreen";
import TestsScreen from "./tests/TestsScreen";

export type SAPage = "dashboard" | "schools" | "tests";

const NAV: NavItem<SAPage>[] = [
  { id: "dashboard", label: "Dashboard", short: "Dashboard", icon: HomeIcon },
  { id: "schools", label: "Kelola Sekolah", short: "Sekolah", icon: FolderIcon },
  { id: "tests", label: "Tes Skrining", short: "Tes", icon: ClipboardIcon },
];

function initialsOf(nama: string) {
  const parts = nama.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? "SA").slice(0, 2)).toUpperCase();
}

export default function SuperAdminApp({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const [page, setPage] = useState<SAPage>("dashboard");
  const [openTestId, setOpenTestId] = useState<number | null>(null);
  const { token, user } = session;

  function navigate(p: SAPage) {
    setPage(p);
    setOpenTestId(null);
    window.scrollTo({ top: 0 });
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
      {page === "schools" && <SchoolsScreen token={token} />}
      {page === "tests" && openTestId === null && (
        <TestsScreen
          token={token}
          onOpen={(id) => {
            setOpenTestId(id);
            window.scrollTo({ top: 0 });
          }}
        />
      )}
      {page === "tests" && openTestId !== null && (
        <TestDetailScreen token={token} testId={openTestId} onBack={() => setOpenTestId(null)} />
      )}
    </SidebarLayout>
  );
}
