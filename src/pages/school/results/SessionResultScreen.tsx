import { useMemo, useState } from "react";
import InfoStrip from "../../../components/school/InfoStrip";
import DataTable, { LinkButton, type Column } from "../../../components/ui/DataTable";
import { Card } from "../../../components/ui/Form";
import { FolderIcon, SearchIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination, { usePagination } from "../../../components/ui/Pagination";
import { LEVEL1_DOMAINS, scoreLevel1 } from "../../../lib/dsm";
import {
  STUDENT_STATUS,
  TAHAP_LABEL,
  formatTanggalPanjang,
  tahapFor,
  type ScreeningSession,
  type SessionStudent,
  type Tahap,
} from "../../../lib/session";
import { useStore } from "../../../store/context";

interface Props {
  sessionId: string;
  onBack: () => void;
  onViewStudent: (studentId: string) => void;
}

type Row = SessionStudent & { tahap: Tahap | null };

const TAHAP_CHIP: Record<Tahap, string> = {
  level1: "bg-emerald-100 text-emerald-700",
  level2: "bg-orange-50 text-orange-700",
};

export default function SessionResultScreen({ sessionId, onBack, onViewStudent }: Props) {
  const { sessions } = useStore();
  const session = sessions.find((s) => s.id === sessionId);
  const [query, setQuery] = useState("");
  const [tahap, setTahap] = useState<Tahap | "">("");

  const rows: Row[] = useMemo(
    () => session?.students.map((st) => ({ ...st, tahap: st.status === "selesai" ? tahapFor(st) : null })) ?? [],
    [session],
  );
  const q = query.trim().toLowerCase();
  const filtered = rows.filter((r) => r.nama.toLowerCase().includes(q) && (!tahap || r.tahap === tahap));
  const pager = usePagination(filtered, 10);

  if (!session) return <p className="text-sm text-slate-500">Sesi tidak ditemukan.</p>;

  const level1 = rows.filter((r) => r.tahap).length;
  const level2 = rows.filter((r) => r.tahap === "level2").length;

  const columns: Column<Row>[] = [
    { key: "nama", header: "Nama Siswa", card: "title", cell: (r) => <span className="font-semibold text-slate-900">{r.nama}</span> },
    { key: "kelas", header: "Kelas", cell: (r) => <span className="text-slate-600">{r.kelas}</span> },
    {
      key: "tahap",
      header: "Tahap Skrining",
      card: "badge",
      cell: (r) =>
        r.tahap ? (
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
        <span className={r.status === "selesai" ? "font-semibold text-emerald-600" : "text-slate-500"}>
          {STUDENT_STATUS[r.status].label}
        </span>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (r) =>
        r.tahap ? (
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
            <span>{session.kode}</span>
          </>
        }
        title="Hasil Sesi Skrining"
        subtitle="Laporan detail performa & indikasi awal siswa hasil skrining."
        action={<ExportButton onClick={() => downloadCsv(session, rows)} />}
      />

      <div className="mt-10">
        <InfoStrip
          uppercase
          items={[
            { label: "Nama Sesi", value: session.nama },
            { label: "Kode Sesi", value: <span className="text-brand-500">{session.kode}</span> },
            { label: "Tanggal Sesi", value: formatTanggalPanjang(session.tanggal) },
            { label: "Total Peserta", value: `${session.students.length} Siswa` },
          ]}
        />
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <LevelCard title="Level 1 : Skrining Awal" value={level1} caption="Jumlah murid yang menyelesaikan Level 1" dot="bg-emerald-500" tone="text-emerald-600" />
        <LevelCard
          title="Level 2 : Penelusuran Lanjutan"
          value={level2}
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
              onChange={(e) => setTahap(e.target.value as Tahap | "")}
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
                placeholder="Cari nama siswa..."
                className="w-48 bg-transparent outline-none placeholder:text-slate-400"
              />
            </label>
          </div>
        </div>
        <DataTable rows={pager.slice} columns={columns} rowKey={(r) => r.id} empty="Tidak ada siswa yang cocok." />
        <Pagination {...pager} unit="siswa" onChange={pager.setPage} />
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

/** Unduh rekap sesi sebagai CSV (bisa dibuka di Excel). */
function downloadCsv(session: ScreeningSession, rows: Row[]) {
  const header = ["Nama Siswa", "Kelas", "Status", "Tahap Skrining", ...LEVEL1_DOMAINS.map((d) => `${d.roman}. ${d.nama}`)];
  const lines = rows.map((r) => {
    const results = r.tahap ? scoreLevel1(r.answers) : [];
    return [
      r.nama,
      r.kelas,
      STUDENT_STATUS[r.status].label,
      r.tahap ? TAHAP_LABEL[r.tahap] : "",
      ...LEVEL1_DOMAINS.map((_, i) => (results[i] ? `${results[i].tertinggi}${results[i].perluTindakLanjut ? " (Perlu Tindak Lanjut)" : ""}` : "")),
    ];
  });
  downloadRows(`hasil-sesi-${session.kode}.csv`, [header, ...lines]);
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
