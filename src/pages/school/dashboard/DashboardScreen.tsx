import { SessionStatusBadge } from "../../../components/school/SessionBadges";
import StatCard from "../../../components/school/StatCard";
import DataTable, { type Column } from "../../../components/ui/DataTable";
import { Card } from "../../../components/ui/Form";
import { ClockIcon, RefreshIcon, UsersIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import StartButton from "../../../components/ui/StartButton";
import { formatTanggal } from "../../../lib/school";
import { finishedStudents, type ScreeningSession } from "../../../lib/session";
import { useStore } from "../../../store/context";

interface Props {
  onCreate: () => void;
  onOpen: (sessionId: string) => void;
}

export default function DashboardScreen({ onCreate, onOpen }: Props) {
  const { sessions } = useStore();
  const diskrining = sessions.reduce((n, s) => n + finishedStudents(s).length, 0);
  const aktif = sessions.filter((s) => s.status !== "selesai").length;
  const recent = [...sessions].sort((a, b) => b.tanggal.getTime() - a.tanggal.getTime()).slice(0, 5);

  const columns: Column<ScreeningSession>[] = [
    {
      key: "kode",
      header: "ID Sesi",
      cell: (s) => (
        <button onClick={() => onOpen(s.id)} className="font-bold text-slate-900 hover:text-brand-600 hover:underline">
          {s.kode}
        </button>
      ),
    },
    {
      key: "nama",
      header: "Nama Sesi Skrining",
      card: "title",
      cell: (s) => (
        <button onClick={() => onOpen(s.id)} className="text-left text-slate-700 hover:text-brand-600 lg:font-normal">
          {s.nama}
        </button>
      ),
    },
    { key: "tanggal", header: "Tanggal", cell: (s) => <span className="whitespace-nowrap text-slate-600">{formatTanggal(s.tanggal)}</span> },
    { key: "peserta", header: "Peserta", cell: (s) => <span className="whitespace-nowrap text-slate-600">{s.students.length} Siswa</span> },
    { key: "status", header: "Status", card: "badge", cell: (s) => <SessionStatusBadge status={s.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Selamat datang di Screening Platform"
        action={<StartButton label="Buat Sesi Skrining" onClick={onCreate} />}
      />

      <div className="mt-10 grid gap-6 sm:grid-cols-3">
        <StatCard value={sessions.length} label="Total Sesi" caption="Jumlah sesi skrining yang telah dijadwalkan" tone="text-brand-500" icon={<ClockIcon className="h-7 w-7 text-brand-500" />} />
        <StatCard value={diskrining} label="Siswa Diskrining" caption="Siswa yang telah mengikuti proses skrining" tone="text-emerald-600" icon={<UsersIcon className="h-7 w-7 text-emerald-600" />} />
        <StatCard value={aktif} label="Sesi Aktif" caption="Sesi skrining yang sedang berjalan saat ini" tone="text-brand-500" icon={<RefreshIcon className="h-7 w-7 text-brand-500" />} />
      </div>

      <Card className="mt-10 p-3 sm:p-7">
        <h2 className="px-2 pb-6 text-xl font-bold text-slate-900">Sesi Skrining Terbaru</h2>
        <DataTable rows={recent} columns={columns} rowKey={(s) => s.id} empty="Belum ada sesi skrining." />
      </Card>
    </>
  );
}
