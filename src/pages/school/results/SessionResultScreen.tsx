import { useEffect, useState } from "react";
import InfoStrip from "../../../components/school/InfoStrip";
import DataTable, { LinkButton, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { FolderIcon, SearchIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination from "../../../components/ui/Pagination";
import { errorMessage } from "../../../lib/api";
import { formatTanggalPanjang } from "../../../lib/school";
import {
  TAHAP_LABEL,
  TINJAUAN_LABEL,
  fetchHasilSesi,
  fetchSesi,
  type HasilRow,
  type SesiDetail,
  type Tahap,
} from "../../../lib/schoolApi";
import { serverPager } from "../../../lib/serverPager";
import { useApi } from "../../../lib/useApi";

interface Props {
  token: string;
  sessionId: number;
  onBack: () => void;
  onViewStudent: (hasilId: number) => void;
}

const PER_PAGE = 10;

const TAHAP_CHIP: Record<Tahap, string> = {
  level1: "bg-emerald-100 text-emerald-700",
  level2: "bg-orange-50 text-orange-700",
};

export default function SessionResultScreen({ token, sessionId, onBack, onViewStudent }: Props) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [tahap, setTahap] = useState<Tahap | "">("");
  const [page, setPage] = useState(1);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const sesiReq = useApi((signal) => fetchSesi(token, sessionId, signal), [token, sessionId]);
  const hasilReq = useApi(
    (signal) => fetchHasilSesi(token, sessionId, { page, limit: PER_PAGE, search, tahap }, signal),
    [token, sessionId, page, search, tahap],
  );

  const sesi = sesiReq.data;
  const rows = hasilReq.data?.items ?? [];

  if (!sesi) {
    return sesiReq.error ? (
      <ErrorBanner message={sesiReq.error} onRetry={sesiReq.reload} />
    ) : (
      <p className="text-sm text-slate-500">Memuat hasil sesi...</p>
    );
  }

  async function exportCsv(s: SesiDetail) {
    setExportError(null);
    try {
      await downloadSessionCsv(token, s);
    } catch (err) {
      setExportError(errorMessage(err));
    }
  }

  const columns: Column<HasilRow>[] = [
    { key: "nama", header: "Nama Siswa", card: "title", cell: (r) => <span className="font-semibold text-slate-900">{r.siswa.nama}</span> },
    { key: "kelas", header: "Kelas", cell: (r) => <span className="text-slate-600">{r.siswa.kelas.nama}</span> },
    {
      key: "tahap",
      header: "Tahap Skrining",
      card: "badge",
      cell: (r) =>
        r.level1_selesai ? (
          <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium ${TAHAP_CHIP[r.tahap]}`}>
            {TAHAP_LABEL[r.tahap]}
          </span>
        ) : (
          <span className="text-sm text-slate-400">-</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <span className={r.selesai ? "font-semibold text-emerald-600" : "text-slate-500"}>
          {r.selesai ? "Selesai" : "Belum Selesai"}
        </span>
      ),
    },
    {
      key: "tinjauan",
      header: "Tinjauan",
      cell: (r) => <span className="text-slate-600">{TINJAUAN_LABEL[r.tinjauan]}</span>,
    },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (r) =>
        r.level1_selesai ? (
          <LinkButton onClick={() => onViewStudent(r.id)}>Lihat Detail</LinkButton>
        ) : (
          <span className="text-sm text-slate-400">Belum ada hasil</span>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        breadcrumb={
          <>
            <button onClick={onBack} className="hover:text-slate-600">Hasil Sesi</button>
            <span className="mx-1.5">&gt;</span>
            <span>{sesi.kode}</span>
          </>
        }
        title="Hasil Sesi Skrining"
        subtitle="Laporan detail performa & indikasi awal siswa hasil skrining."
        action={<ExportButton onClick={() => exportCsv(sesi)} />}
      />

      {exportError && <ErrorBanner message={exportError} className="mt-6" />}

      <div className="mt-10">
        <InfoStrip
          uppercase
          items={[
            { label: "Nama Sesi", value: sesi.nama },
            { label: "Kode Sesi", value: <span className="text-brand-500">{sesi.kode}</span> },
            { label: "Tanggal Sesi", value: formatTanggalPanjang(sesi.waktu_mulai) },
            { label: "Total Peserta", value: `${sesi.jumlah_peserta} Siswa` },
          ]}
        />
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <LevelCard
          title="Level 1 : Skrining Awal"
          value={sesi.jumlah_level1_selesai}
          caption="Jumlah murid yang menyelesaikan Level 1"
          dot="bg-emerald-500"
          tone="text-emerald-600"
        />
        <LevelCard
          title="Level 2 : Penelusuran Lanjutan"
          value={sesi.jumlah_lanjut_level2}
          caption="Murid yang melanjutkan ke Level 2 berdasarkan aturan instrumen"
          dot="bg-orange-600"
          tone="text-orange-700"
        />
      </div>

      <Card className="mt-10 p-3 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 px-2 pb-6">
          <h2 className="text-xl font-bold text-slate-900">Detail Hasil Tiap Siswa</h2>
          <div className="flex flex-wrap gap-4">
            <select
              value={tahap}
              onChange={(e) => {
                setTahap(e.target.value as Tahap | "");
                setPage(1);
              }}
              aria-label="Filter tahap skrining"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-slate-700 outline-none focus:border-brand-500"
            >
              <option value="">Semua Tahap Skrining</option>
              {(Object.keys(TAHAP_LABEL) as Tahap[]).map((t) => (
                <option key={t} value={t}>
                  {TAHAP_LABEL[t]}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-2.5">
              <SearchIcon className="h-5 w-5 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama atau NISN..."
                className="w-48 bg-transparent outline-none placeholder:text-slate-400"
              />
            </label>
          </div>
        </div>
        {hasilReq.error ? (
          <ErrorBanner message={hasilReq.error} onRetry={hasilReq.reload} />
        ) : (
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(r) => String(r.id)}
            empty={hasilReq.loading ? "Memuat hasil..." : "Tidak ada siswa yang cocok."}
          />
        )}
        <Pagination {...serverPager(hasilReq.data?.pagination, rows.length)} unit="siswa" onChange={setPage} />
      </Card>
    </>
  );
}

function LevelCard({ title, value, caption, dot, tone }: { title: string; value: number; caption: string; dot: string; tone: string }) {
  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-2">
        <span className="font-medium text-slate-700">{title}</span>
        <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
      </div>
      <p className={`mt-3 text-5xl font-bold ${tone}`}>{value}</p>
      <p className="mt-4 text-slate-600">{caption}</p>
    </Card>
  );
}

export function ExportButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-6 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
    >
      <FolderIcon className="h-5 w-5" />
      Ekspor Hasil
    </button>
  );
}

/** Rekap seluruh peserta sesi sebagai CSV; diambil per 100 baris dari server. */
async function downloadSessionCsv(token: string, sesi: SesiDetail) {
  const all: HasilRow[] = [];
  for (let page = 1; ; page++) {
    const res = await fetchHasilSesi(token, sesi.id, { page, limit: 100 });
    all.push(...res.items);
    if (page >= res.pagination.totalPages) break;
  }
  const header = ["Nama Siswa", "NISN", "Kelas", "Status", "Tahap Skrining", "Domain Terindikasi", "Tinjauan"];
  const lines = all.map((r) => [
    r.siswa.nama,
    r.siswa.nisn,
    r.siswa.kelas.nama,
    r.selesai ? "Selesai" : "Belum Selesai",
    r.level1_selesai ? TAHAP_LABEL[r.tahap] : "",
    r.domain_terindikasi.join("; "),
    TINJAUAN_LABEL[r.tinjauan],
  ]);
  downloadRows(`hasil-sesi-${sesi.kode}.csv`, [header, ...lines]);
}

export function downloadRows(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((line) => line.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  // BOM agar Excel membaca huruf dengan benar.
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
