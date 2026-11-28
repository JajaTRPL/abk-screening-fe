import { useEffect, useMemo, useState } from "react";
import DataTable, { LinkButton, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { ChevronRightIcon, CopyIcon, SearchIcon, UsersIcon } from "../../../components/ui/Icons";
import { ConfirmDialog } from "../../../components/ui/Modal";
import Pagination, { usePagination } from "../../../components/ui/Pagination";
import { errorMessage } from "../../../lib/api";
import { formatTanggalPanjang, formatWaktu } from "../../../lib/school";
import {
  fetchHasilSesi,
  fetchSesi,
  startSesiNow,
  tutupSesi,
  type HasilRow,
  type SesiDetail,
} from "../../../lib/schoolApi";
import { useApi } from "../../../lib/useApi";

interface Props {
  token: string;
  sessionId: number;
  /** Pesan sukses dari langkah sebelumnya, mis. "Sesi skrining berhasil dibuat." */
  initialNotice?: string;
  onBack: () => void;
  onViewResults: () => void;
  onViewStudent: (hasilId: number) => void;
}

const POLL_MS = 5000;
const PER_PAGE = 5;

type Progres = "selesai" | "lanjutan" | "mengerjakan" | "belum_selesai";

const PROGRES: Record<Progres, { label: string; className: string }> = {
  selesai: { label: "Selesai", className: "bg-emerald-50 text-emerald-700" },
  lanjutan: { label: "Mengerjakan bagian lanjutan", className: "bg-orange-50 text-orange-700" },
  mengerjakan: { label: "Sedang mengerjakan", className: "bg-blue-50 text-blue-700" },
  belum_selesai: { label: "Belum selesai", className: "bg-slate-100 text-slate-600" },
};

function progresOf(r: HasilRow, sesiSelesai: boolean): Progres {
  if (r.selesai) return "selesai";
  if (sesiSelesai) return "belum_selesai";
  return r.level1_selesai && r.tahap === "level2" ? "lanjutan" : "mengerjakan";
}

export default function SessionMonitorScreen({ token, sessionId, initialNotice, onBack, onViewResults, onViewStudent }: Props) {
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(initialNotice ?? null);

  const { data, error, reload } = useApi(
    async (signal) => {
      const [sesi, peserta] = await Promise.all([
        fetchSesi(token, sessionId, signal),
        fetchHasilSesi(token, sessionId, { limit: 100 }, signal),
      ]);
      return { sesi, peserta: peserta.items, totalPeserta: peserta.pagination.total };
    },
    [token, sessionId],
  );

  const status = data?.sesi.status;

  // Selama sesi belum selesai, daftar peserta diperbarui berkala.
  useEffect(() => {
    if (!status || status === "selesai") return;
    const t = setInterval(reload, POLL_MS);
    return () => clearInterval(t);
  }, [status, reload]);

  async function run(action: () => Promise<{ message: string }>) {
    setBusy(true);
    setActionError(null);
    setNotice(null);
    try {
      const res = await action();
      setNotice(res.message);
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const breadcrumb = (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-xs text-slate-400">
      <button onClick={onBack} className="shrink-0 font-medium text-[#3159DB] hover:underline">
        Sesi Skrining
      </button>
      <ChevronRightIcon className="h-3 w-3 shrink-0" />
      <span className="truncate text-slate-600">{data?.sesi.nama ?? "Detail Sesi"}</span>
    </nav>
  );

  if (!data) {
    return (
      <>
        {breadcrumb}
        {error ? (
          <ErrorBanner message={error} onRetry={reload} className="mt-4" />
        ) : (
          <p className="mt-4 text-sm text-slate-500">Memuat sesi...</p>
        )}
      </>
    );
  }

  const { sesi, peserta, totalPeserta } = data;

  return (
    <>
      {breadcrumb}

      {notice && <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <ErrorBanner message={error} onRetry={reload} className="mt-4" />}
      {actionError && <ErrorBanner message={actionError} className="mt-4" />}

      <Card className="mt-4 space-y-4 p-4 sm:p-5">
        <SessionHeader sesi={sesi} />
        <ParticipantsCard sesi={sesi} rows={peserta} total={totalPeserta} onViewStudent={onViewStudent} />
      </Card>

      <Card className="sticky bottom-4 z-10 mt-4 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
        <ProgressSummary sesi={sesi} />
        {sesi.status === "menunggu" ? (
          <ActionButton onClick={() => run(() => startSesiNow(token, sesi.id))} disabled={busy}>
            Buka Sesi Sekarang
          </ActionButton>
        ) : sesi.status === "aktif" ? (
          <ActionButton onClick={() => setConfirmEnd(true)} disabled={busy}>
            Akhiri Sesi Skrining
          </ActionButton>
        ) : (
          <ActionButton onClick={onViewResults}>Lihat Hasil Sesi</ActionButton>
        )}
      </Card>

      {confirmEnd && (
        <ConfirmDialog
          title="Akhiri sesi skrining?"
          message={`${
            sesi.jumlah_belum_selesai > 0
              ? `${sesi.jumlah_belum_selesai} peserta belum menyelesaikan skrining. Mereka tetap dapat menyelesaikan pengisiannya, tetapi orang tua/wali baru tidak dapat bergabung lagi.`
              : "Orang tua/wali baru tidak dapat bergabung lagi setelah sesi diakhiri."
          }

Sesi yang sudah diakhiri tidak dapat dibuka kembali.`}
          confirmLabel="Ya, Akhiri Sesi"
          cancelLabel="Kembali"
          onCancel={() => setConfirmEnd(false)}
          onConfirm={() => {
            setConfirmEnd(false);
            void run(() => tutupSesi(token, sesi.id));
          }}
        />
      )}
    </>
  );
}

function ActionButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="shrink-0 rounded-lg bg-[#3159DB] px-8 py-3 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:opacity-60 sm:w-72"
    >
      {children}
    </button>
  );
}

function SessionHeader({ sesi }: { sesi: SesiDetail }) {
  const [copied, setCopied] = useState(false);
  const chip = {
    menunggu: { label: "Terjadwal", className: "bg-orange-50 text-orange-700" },
    aktif: { label: "Aktif", className: "bg-emerald-50 text-emerald-700" },
    selesai: { label: "Selesai", className: "bg-slate-100 text-slate-600" },
  }[sesi.status];

  async function copy() {
    try {
      await navigator.clipboard.writeText(sesi.kode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard bisa ditolak browser (mis. bukan https); kode tetap terlihat di layar.
    }
  }

  return (
    <div className="flex flex-col gap-5 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[#3159DB]">Sesi Skrining</span>
          <span className={`rounded-full px-2 py-0.5 font-semibold ${chip.className}`}>● {chip.label}</span>
        </div>
        <h1 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">{sesi.nama}</h1>
        <p className="mt-1 text-xs text-slate-500" title={`${formatWaktu(sesi.waktu_mulai)} – ${formatWaktu(sesi.waktu_selesai)}`}>
          {formatTanggalPanjang(sesi.waktu_mulai)}
        </p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <UsersIcon className="h-3.5 w-3.5" />
          {sesi.jumlah_peserta} Peserta
        </p>
      </div>

      <div className="w-full shrink-0 sm:w-48">
        <div className="rounded-xl bg-[#EAF0FE] px-4 py-3 text-center">
          <p className="text-[10px] font-semibold tracking-wider text-[#3159DB]/70 uppercase">Kode Akses Sesi</p>
          <p className="mt-0.5 font-mono text-2xl font-bold tracking-widest text-[#3159DB]">{sesi.kode}</p>
        </div>
        <button
          onClick={copy}
          className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#3159DB] bg-white py-1.5 text-xs font-semibold text-[#3159DB] transition hover:bg-[#EAF0FE]"
        >
          <CopyIcon className="h-3.5 w-3.5" />
          {copied ? "Kode tersalin!" : "Salin Kode Akses"}
        </button>
      </div>
    </div>
  );
}

function ParticipantsCard({
  sesi,
  rows,
  total,
  onViewStudent,
}: {
  sesi: SesiDetail;
  rows: HasilRow[];
  total: number;
  onViewStudent: (hasilId: number) => void;
}) {
  const sesiSelesai = sesi.status === "selesai";
  const [progres, setProgres] = useState<Progres | "">("");
  const [kelas, setKelas] = useState("");
  const [query, setQuery] = useState("");

  const kelasOptions = useMemo(() => [...new Set(rows.map((r) => r.siswa.kelas.nama))].sort(), [rows]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!progres || progresOf(r, sesiSelesai) === progres) &&
        (!kelas || r.siswa.kelas.nama === kelas) &&
        (!q || r.siswa.nama.toLowerCase().includes(q) || r.siswa.nisn.includes(q)),
    );
  }, [rows, progres, kelas, query, sesiSelesai]);
  const pager = usePagination(filtered, PER_PAGE);

  const columns: Column<HasilRow>[] = [
    { key: "nama", header: "Nama Siswa", card: "title", cell: (r) => <span className="font-semibold text-slate-900">{r.siswa.nama}</span> },
    { key: "kelas", header: "Kelas", cell: (r) => <span className="text-slate-600">{r.siswa.kelas.nama}</span> },
    {
      key: "progres",
      header: "Progres Skrining",
      card: "badge",
      cell: (r) => {
        const p = PROGRES[progresOf(r, sesiSelesai)];
        return <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${p.className}`}>{p.label}</span>;
      },
    },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (r) => <LinkButton onClick={() => onViewStudent(r.id)}>Lihat Detail</LinkButton>,
    },
  ];

  const selectClass = "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 outline-none focus:border-[#3159DB]";

  return (
    <div className="rounded-xl border border-slate-100 p-2 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-1 pb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-slate-900">Detail Hasil Tiap Siswa</h2>
          {sesi.status === "aktif" && (
            <span className="flex items-center gap-1 text-[11px] text-emerald-600" title="Memperbarui otomatis">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={progres} onChange={(e) => setProgres(e.target.value as Progres | "")} aria-label="Filter progres" className={selectClass}>
            <option value="">Semua Progres Skrining</option>
            {(Object.keys(PROGRES) as Progres[])
              .filter((k) => (sesiSelesai ? k !== "mengerjakan" && k !== "lanjutan" : k !== "belum_selesai"))
              .map((k) => (
                <option key={k} value={k}>
                  {PROGRES[k].label}
                </option>
              ))}
          </select>
          <select value={kelas} onChange={(e) => setKelas(e.target.value)} aria-label="Filter kelas" className={selectClass}>
            <option value="">Semua Kelas</option>
            {kelasOptions.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs">
            <SearchIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama siswa..."
              className="w-32 bg-transparent outline-none placeholder:text-slate-400"
            />
          </label>
        </div>
      </div>

      <DataTable
        rows={pager.slice}
        columns={columns}
        rowKey={(r) => String(r.id)}
        empty={
          rows.length > 0
            ? "Tidak ada siswa yang cocok dengan filter."
            : sesi.status === "menunggu"
              ? "Sesi belum dibuka. Orang tua/wali bisa bergabung setelah sesi aktif."
              : "Belum ada orang tua/wali yang bergabung."
        }
      />
      {filtered.length > 0 && <Pagination {...pager} unit="siswa" onChange={pager.setPage} />}
      {total > rows.length && (
        <p className="px-2 pt-2 text-xs text-slate-400">
          Hanya {rows.length} dari {total} peserta yang dimuat. Daftar lengkap ada di halaman hasil.
        </p>
      )}
    </div>
  );
}

function ProgressSummary({ sesi }: { sesi: SesiDetail }) {
  const done = sesi.jumlah_selesai;
  const total = sesi.jumlah_peserta;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-slate-900">Ringkasan Progres</span>
        <span className="text-xs font-medium text-emerald-600">
          {done} dari {total} siswa selesai
        </span>
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
