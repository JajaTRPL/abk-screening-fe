import { SessionStatusBadge } from "../../../components/school/SessionBadges";
import StatCard from "../../../components/school/StatCard";
import DataTable, { type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { ClockIcon, RefreshIcon, UsersIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import StartButton from "../../../components/ui/StartButton";
import { formatTanggal, tanggalSesi } from "../../../lib/school";
import { fetchDashboard, type SessionStatus, type SesiDto } from "../../../lib/schoolApi";
import { useApi } from "../../../lib/useApi";

interface Props {
  token: string;
  onCreate: () => void;
  onOpen: (sessionId: number, status: SessionStatus) => void;
}

export default function DashboardScreen({ token, onCreate, onOpen }: Props) {
  const { data, loading, error, reload } = useApi((signal) => fetchDashboard(token, signal), [token]);

  const columns: Column<SesiDto>[] = [
    {
      key: "kode",
      header: "ID Sesi",
      cell: (s) => (
        <button onClick={() => onOpen(s.id, s.status)} className="font-bold text-slate-900 hover:text-brand-600 hover:underline">
          {s.kode}
        </button>
      ),
    },
    {
      key: "nama",
      header: "Nama Sesi Skrining",
      card: "title",
      cell: (s) => (
        <button onClick={() => onOpen(s.id, s.status)} className="text-left text-slate-700 hover:text-brand-600 lg:font-normal">
          {s.nama}
        </button>
      ),
    },
    { key: "tanggal", header: "Tanggal", cell: (s) => <span className="whitespace-nowrap text-slate-600">{formatTanggal(tanggalSesi(s.tanggal_pelaksanaan))}</span> },
    { key: "peserta", header: "Peserta", cell: (s) => <span className="whitespace-nowrap text-slate-600">{s.jumlah_peserta} Siswa</span> },
    { key: "status", header: "Status", card: "badge", cell: (s) => <SessionStatusBadge status={s.status} /> },
  ];

  const angka = (n: number | undefined) => (n === undefined ? "–" : n);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Selamat datang di Screening Platform"
        action={<StartButton label="Buat Sesi Skrining" onClick={onCreate} />}
      />

      {error && <ErrorBanner message={error} onRetry={reload} className="mt-6" />}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard value={angka(data?.total_sesi)} label="Total Sesi" caption="Jumlah sesi skrining yang telah dijadwalkan" tone="text-brand-500" icon={<ClockIcon className="h-5 w-5 text-brand-500" />} />
        <StatCard value={angka(data?.siswa_diskrining)} label="Siswa Diskrining" caption="Siswa yang telah mengikuti proses skrining" tone="text-emerald-600" icon={<UsersIcon className="h-5 w-5 text-emerald-600" />} />
        <StatCard value={angka(data?.sesi_aktif)} label="Sesi Aktif" caption="Sesi skrining yang sedang berjalan saat ini" tone="text-brand-500" icon={<RefreshIcon className="h-5 w-5 text-brand-500" />} />
      </div>

      <Card className="mt-6 p-3 sm:p-5">
        <h2 className="px-1 pb-4 text-sm font-bold text-slate-900">Sesi Skrining Terbaru</h2>
        <DataTable
          rows={data?.sesi_terbaru ?? []}
          columns={columns}
          rowKey={(s) => String(s.id)}
          empty={loading ? "Memuat sesi..." : "Belum ada sesi skrining."}
        />
      </Card>
    </>
  );
}
