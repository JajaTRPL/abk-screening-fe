import ChatbotPanel from "../chatbot/ChatbotPanel";
import { ClockIcon, FolderIcon, GearIcon, HomeIcon, UsersIcon } from "../ui/Icons";
import SidebarLayout, { type NavItem } from "./SidebarLayout";

export type Page = "dashboard" | "sessions" | "students" | "results" | "settings";

const NAV: NavItem<Page>[] = [
  { id: "dashboard", label: "Dashboard", short: "Dashboard", icon: HomeIcon },
  { id: "sessions", label: "Sesi Skrining", short: "Sesi", icon: ClockIcon },
  { id: "students", label: "Kelola Siswa", short: "Siswa", icon: UsersIcon },
  { id: "results", label: "Hasil Skrining", short: "Hasil", icon: FolderIcon },
  { id: "settings", label: "Pengaturan Sekolah", short: "Pengaturan", icon: GearIcon },
];

interface Props {
  page: Page;
  onNavigate: (page: Page) => void;
  user: { initials: string; name: string; caption: string };
  onLogout: () => void;
  children: React.ReactNode;
}

/** Layout untuk akun sekolah. */
export default function AppLayout({ page, onNavigate, user, onLogout, children }: Props) {
  return (
    <SidebarLayout
      nav={NAV}
      active={page}
      onNavigate={onNavigate}
      user={user}
      onLogout={onLogout}
      floating={<ChatbotPanel />}
    >
      {children}
    </SidebarLayout>
  );
}
