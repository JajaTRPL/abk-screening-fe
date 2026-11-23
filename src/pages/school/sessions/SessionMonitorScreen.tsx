import { useEffect, useState } from "react";
import { ParticipantStatusBadge } from "../../../components/school/SessionBadges";
import DataTable, { type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { ArrowLeftIcon, CheckCircleIcon, CopyIcon, UsersIcon } from "../../../components/ui/Icons";
import { ConfirmDialog } from "../../../components/ui/Modal";
import { errorMessage } from "../../../lib/api";
import { formatWaktu } from "../../../lib/school";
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
}

const POLL_MS = 5000;

export default function SessionMonitorScreen({ token, sessionId, initialNotice, onBack, onViewResults }: Props) {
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

  const back = (
    <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
      <ArrowLeftIcon className="h-3.5 w-3.5" />
      Sesi Skrining
    </button>
  );

  if (!data) {
    return (
      <>
        {back}
        {error ? (
          <ErrorBanner message={error} onRetry={reload} className="mt-4" />
        ) : (
          <p className="mt-4 text-sm text-slate-500">Memuat sesi...</p>
        )}
      </>
    );
  }

  const { sesi, peserta, totalPeserta } = data;
  const waiting = sesi.status === "menunggu";

  return (
    <>
      {back}

      {waiting && (
        <div className="mt-3">
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Sesi Skrining Berhasil Dibuat</h1>
          <p className="mt-2 text-slate-500">
            Sesi dibuka otomatis pada {formatWaktu(sesi.waktu_mulai)}. Bagikan kode sesi kepada orang tua/wali, atau
            buka sesi sekarang.
          </p>
        </div>
      )}

      {notice && <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <ErrorBanner message={error} onRetry={reload} className="mt-4" />}
      {actionError && <ErrorBanner message={actionError} className="mt-4" />}

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <CodeCard sesi={sesi} />

        <div className="min-w-0 space-y-4">
          <SessionHeader sesi={sesi} />
          <ParticipantsCard sesi={sesi} rows={peserta} total={totalPeserta} />
          {!waiting && <ProgressCard sesi={sesi} />}

          {waiting ? (
            <button
              onClick={() => run(() => startSesiNow(token, sesi.id))}
              disabled={busy}
              className="w-full rounded-lg bg-brand-500 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Buka Sesi Sekarang
            </button>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                onClick={() => setConfirmEnd(true)}
                disabled={sesi.status !== "aktif" || busy}
                className="rounded-lg bg-brand-500 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {sesi.status === "selesai" ? "Sesi Sudah Ditutup" : "Akhiri Sesi"}
              </button>
              <button
                onClick={onViewResults}
                className="rounded-lg border border-brand-300 py-3 text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
              >
                Lihat Hasil
              </button>
            </div>
          )}
        </div>
      </div>

      {confirmEnd && (
        <ConfirmDialog
          title="Akhiri sesi skrining?"
          message={`Orang tua/wali baru tidak dapat bergabung lagi. ${
            sesi.jumlah_belum_selesai > 0
              ? `${sesi.jumlah_belum_selesai} peserta yang sedang mengisi tetap dapat menyelesaikan pengisiannya. `
              : ""
          }Sesi yang sudah ditutup tidak dapat dibuka kembali.`}
          confirmLabel="Ya, Akhiri Sesi"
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

function CodeCard({ sesi }: { sesi: SesiDetail }) {
  const [copied, setCopied] = useState(false);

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
    <Card className="flex flex-col items-center p-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <CheckCircleIcon className="h-6 w-6" />
      </span>
      <h2 className="mt-4 font-bold text-slate-900">Kode Sesi</h2>
      <p className="mt-1 text-xs text-slate-500">
        Bagikan kode berikut kepada orang tua/wali. Kode hanya bisa dipakai selama sesi aktif.
      </p>
      <div className="mt-5 w-full rounded-xl bg-brand-50 px-4 py-5">
        <p className="text-[11px] font-semibold tracking-wider text-brand-600/70 uppercase">Kode Sesi</p>
        <p className="mt-1 font-mono text-4xl font-bold tracking-widest text-brand-600">{sesi.kode}</p>
      </div>
      <dl className="mt-5 w-full space-y-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="shrink-0 text-slate-500">Mulai</dt>
          <dd className="text-right font-semibold text-slate-900">{formatWaktu(sesi.waktu_mulai)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="shrink-0 text-slate-500">Selesai</dt>
          <dd className="text-right font-semibold text-slate-900">{formatWaktu(sesi.waktu_selesai)}</dd>
        </div>
      </dl>
      <button
        onClick={copy}
        className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-brand-300 py-2 text-sm font-medium text-brand-600 transition hover:bg-brand-50"
      >
        <CopyIcon />
        {copied ? "Kode tersalin!" : "Salin Kode"}
      </button>
    </Card>
  );
}

function SessionHeader({ sesi }: { sesi: SesiDetail }) {
  const meta = {
    menunggu: { label: "Sesi Terjadwal", chip: "Menunggu", chipClass: "bg-orange-50 text-orange-700", count: "Peserta" },
    aktif: { label: "Sesi Skrining Aktif", chip: "Sedang berjalan", chipClass: "bg-emerald-50 text-emerald-700", count: "Peserta Bergabung" },
    selesai: { label: "Sesi Selesai", chip: "Selesai", chipClass: "bg-emerald-50 text-emerald-700", count: "Peserta Mengikuti" },
  }[sesi.status];

  return (
    <Card className="flex flex-wrap items-start justify-between gap-4 p-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-brand-600">{meta.label}</span>
          <span className={`rounded-full px-2 py-0.5 font-medium ${meta.chipClass}`}>● {meta.chip}</span>
        </div>
        <h2 className="mt-2 text-lg font-bold text-slate-900 sm:text-xl">{sesi.nama}</h2>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <UsersIcon className="h-3.5 w-3.5" />
          {sesi.jumlah_peserta} {meta.count}
        </p>
      </div>
      <div className="text-right">
        <p className="text-[11px] text-slate-400">Kode sesi</p>
        <p className="mt-1 rounded-lg bg-brand-50 px-3 py-1.5 font-mono text-lg font-bold tracking-wider text-brand-600">
          {sesi.kode}
        </p>
      </div>
    </Card>
  );
}

function ParticipantsCard({ sesi, rows, total }: { sesi: SesiDetail; rows: HasilRow[]; total: number }) {
  const sesiSelesai = sesi.status === "selesai";
  const columns: Column<HasilRow & { no: number }>[] = [
    { key: "no", header: "No", card: "hidden", cell: (r) => <span className="text-slate-500">{r.no}</span> },
    { key: "nama", header: "Nama Siswa", card: "title", cell: (r) => <span className="font-semibold text-slate-900">{r.siswa.nama}</span> },
    { key: "kelas", header: "Kelas", cell: (r) => <span className="text-slate-600">{r.siswa.kelas.nama}</span> },
    {
      key: "tahap",
      header: "Tahap",
      cell: (r) => (
        <span className="text-slate-600">
          {!r.level1_selesai ? "Skrining awal" : r.tahap === "level2" ? "Bagian lanjutan" : "Skrining awal"}
        </span>
      ),
    },
    { key: "status", header: "Status", card: "badge", cell: (r) => <ParticipantStatusBadge selesai={r.selesai} sesiSelesai={sesiSelesai} /> },
  ];

  return (
    <Card className="p-2 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-2 pb-3">
        <h3 className="text-sm font-semibold text-slate-900">Daftar Peserta</h3>
        {sesi.status === "aktif" && (
          <span className="flex items-center gap-1.5 text-xs text-emerald-600">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            Memperbarui otomatis...
          </span>
        )}
      </div>
      <DataTable
        rows={rows.map((r, i) => ({ ...r, no: i + 1 }))}
        columns={columns}
        rowKey={(r) => String(r.id)}
        empty={
          sesi.status === "menunggu"
            ? "Sesi belum dibuka. Orang tua/wali bisa bergabung setelah sesi aktif."
            : "Belum ada orang tua/wali yang bergabung."
        }
      />
      {total > rows.length && (
        <p className="px-2 pt-3 text-xs text-slate-400">
          Menampilkan {rows.length} dari {total} peserta. Daftar lengkap ada di halaman hasil.
        </p>
      )}
    </Card>
  );
}

function ProgressCard({ sesi }: { sesi: SesiDetail }) {
  const done = sesi.jumlah_selesai;
  const total = sesi.jumlah_peserta;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-slate-900">Ringkasan Progres</span>
        <span className="text-xs font-medium text-emerald-600">
          {done} dari {total} siswa selesai
        </span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </Card>
  );
}
