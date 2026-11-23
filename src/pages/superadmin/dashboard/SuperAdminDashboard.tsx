import { useState } from "react";
import DataTable, { type Column } from "../../../components/ui/DataTable";
import { Card } from "../../../components/ui/Form";
import { AlertIcon, CheckCircleIcon, RefreshIcon, XCircleIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination from "../../../components/ui/Pagination";
import {
  fetchDashboard,
  type BadgeColor,
  type DashboardActivity,
  type DashboardKpi,
} from "../../../lib/superadminApi";
import { useApi } from "../../../lib/useApi";

const PER_PAGE = 5;

const BADGE: Record<BadgeColor, string> = {
  green: "bg-emerald-50 text-emerald-700",
  blue: "bg-blue-50 text-blue-700",
  orange: "bg-orange-50 text-orange-700",
  red: "bg-red-50 text-red-600",
};

/** Ikon tiap status: Baru (centang), Diperbarui (putar), Sesi Baru (peringatan), Nonaktif (silang). */
const BADGE_ICON: Record<BadgeColor, typeof CheckCircleIcon> = {
  green: CheckCircleIcon,
  blue: RefreshIcon,
  orange: AlertIcon,
  red: XCircleIcon,
};

/** Warna angka tiap kartu KPI, mengikuti id dari backend. */
const KPI_TONE: Record<string, string> = {
  total_sekolah: "text-brand-500",
  sekolah_aktif: "text-emerald-600",
  sesi_aktif: "text-orange-600",
  total_siswa: "text-slate-900",
};

const COLUMNS: Column<DashboardActivity>[] = [
  { key: "aksi", header: "Aktivitas", card: "title", cell: (a) => <span className="font-semibold text-slate-900">{a.aktivitas}</span> },
  { key: "detail", header: "Detail", cell: (a) => <span className="text-slate-600">{a.detail}</span> },
  { key: "tanggal", header: "Tanggal", cell: (a) => <span className="whitespace-nowrap text-slate-600">{a.tanggal_format}</span> },
  {
    key: "jenis",
    header: "Status",
    card: "badge",
    cell: (a) => {
      const Icon = BADGE_ICON[a.badge_color] ?? RefreshIcon;
      return (
        <span
          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGE[a.badge_color] ?? BADGE.blue}`}
        >
          <Icon className="h-3.5 w-3.5 shrink-0" />
          {a.badge}
        </span>
      );
    },
  },
];

export default function SuperAdminDashboard({ token }: { token: string }) {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi(
    (signal) => fetchDashboard(token, page, PER_PAGE, signal),
    [token, page],
  );

  const rows = data?.aktivitas_terbaru ?? [];
  const total = data?.pagination.total_items ?? 0;
  const from = total === 0 ? 0 : (page - 1) * PER_PAGE + 1;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Ringkasan aktivitas platform skrining." />

      {error && (
        <div role="alert" className="mt-6 flex items-center justify-between gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={reload} className="font-semibold underline">Coba lagi</button>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {data
          ? data.kpi_cards.map((k) => <Stat key={k.id} kpi={k} />)
          : Array.from({ length: 4 }, (_, i) => <StatSkeleton key={i} />)}
      </div>

      <Card className="mt-6 p-2 sm:p-4">
        <h2 className="px-2 pt-2 pb-3 font-semibold text-slate-900">Aktivitas Terbaru</h2>
        <DataTable
          rows={rows}
          columns={COLUMNS}
          rowKey={(a) => a.id}
          empty={loading ? "Memuat aktivitas..." : "Belum ada aktivitas."}
        />
        <Pagination
          page={page}
          pages={data?.pagination.total_pages ?? 1}
          from={from}
          to={from === 0 ? 0 : from + rows.length - 1}
          total={total}
          unit="data"
          onChange={setPage}
        />
      </Card>
    </>
  );
}

function Stat({ kpi }: { kpi: DashboardKpi }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-2">
        <span className={`text-3xl font-bold sm:text-4xl ${KPI_TONE[kpi.id] ?? "text-slate-900"}`}>
          {kpi.nilai.toLocaleString("id-ID")}
        </span>
        <span className="mt-1 text-xs font-medium text-slate-700 sm:text-sm">{kpi.judul}</span>
      </div>
      <p className="mt-3 text-xs text-slate-400 sm:text-sm">{kpi.deskripsi}</p>
    </Card>
  );
}

function StatSkeleton() {
  return (
    <Card className="p-4 sm:p-5">
      <div className="h-9 w-16 animate-pulse rounded bg-slate-100" />
      <div className="mt-3 h-3 w-3/4 animate-pulse rounded bg-slate-100" />
    </Card>
  );
}
