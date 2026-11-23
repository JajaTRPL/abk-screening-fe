import { useState } from "react";
import { StudentStatusBadge } from "../../../components/school/SessionBadges";
import DataTable, { type Column } from "../../../components/ui/DataTable";
import { Card } from "../../../components/ui/Form";
import { ArrowLeftIcon, CheckCircleIcon, CopyIcon, UsersIcon } from "../../../components/ui/Icons";
import { ConfirmDialog } from "../../../components/ui/Modal";
import { formatTanggal } from "../../../lib/school";
import { sessionProgress, type ScreeningSession, type SessionStudent } from "../../../lib/session";
import { useStore } from "../../../store/context";

interface Props {
  sessionId: string;
  onBack: () => void;
  onViewResults: () => void;
}

export default function SessionMonitorScreen({ sessionId, onBack, onViewResults }: Props) {
  const { sessions, startSession, endSession } = useStore();
  const [confirmEnd, setConfirmEnd] = useState(false);
  const session = sessions.find((s) => s.id === sessionId);
  if (!session) return <p className="text-sm text-slate-500">Sesi tidak ditemukan.</p>;

  const waiting = session.status === "menunggu";

  return (
    <>
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        Sesi Skrining
      </button>

      {waiting && (
        <div className="mt-3">
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Sesi Skrining Berhasil Dibuat</h1>
          <p className="mt-2 text-slate-500">
            Bagikan kode sesi kepada orang tua/wali, lalu mulai skrining setelah semua bergabung.
          </p>
        </div>
      )}

      <div className={`mt-5 grid gap-4 ${waiting ? "lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]" : ""}`}>
        {waiting && <CodeCard session={session} />}

        <div className="min-w-0 space-y-4">
          <SessionHeader session={session} />
          <StudentsCard session={session} />

          {!waiting && <ProgressCard session={session} />}

          {waiting ? (
            <button
              onClick={() => startSession(session.id)}
              disabled={session.students.length === 0}
              className="w-full rounded-lg bg-brand-500 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {session.students.length === 0 ? "Menunggu orang tua/wali bergabung..." : "Mulai Skrining Sekarang"}
            </button>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                onClick={() => setConfirmEnd(true)}
                disabled={session.status === "selesai"}
                className="rounded-lg bg-brand-500 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                Akhiri Sesi
              </button>
              <button
                onClick={onViewResults}
                disabled={session.status !== "selesai"}
                className="rounded-lg bg-brand-500 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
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
          message="Orang tua/wali yang belum selesai tidak dapat melanjutkan pengisian dan siswa akan ditandai Tidak Selesai. Tindakan ini tidak dapat dibatalkan."
          confirmLabel="Ya, Akhiri Sesi"
          onCancel={() => setConfirmEnd(false)}
          onConfirm={() => {
            endSession(session.id);
            setConfirmEnd(false);
          }}
        />
      )}
    </>
  );
}

function CodeCard({ session }: { session: ScreeningSession }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(session.kode);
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
      <h2 className="mt-4 font-bold text-slate-900">Sesi Skrining Berhasil Dibuat!</h2>
      <p className="mt-1 text-xs text-slate-500">
        Bagikan kode berikut kepada orang tua/wali agar dapat bergabung ke ruang tunggu.
      </p>
      <div className="mt-5 w-full rounded-xl bg-brand-50 px-4 py-5">
        <p className="text-[11px] font-semibold tracking-wider text-brand-600/70 uppercase">Kode Sesi</p>
        <p className="mt-1 font-mono text-4xl font-bold tracking-widest text-brand-600">{session.kode}</p>
      </div>
      <dl className="mt-5 w-full space-y-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="shrink-0 text-slate-500">Instrumen</dt>
          <dd className="text-right font-semibold text-slate-900">DSM-5-TR Level 1</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">Tanggal Pelaksanaan</dt>
          <dd className="font-semibold text-slate-900">{formatTanggal(session.tanggal)}</dd>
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

function SessionHeader({ session }: { session: ScreeningSession }) {
  const meta = {
    menunggu: { label: "Sesi Skrining Berjalan", chip: "Menunggu", chipClass: "bg-orange-50 text-orange-700", count: "Siswa Bergabung" },
    berjalan: { label: "Sesi Skrining Aktif", chip: "Sedang berjalan", chipClass: "bg-emerald-50 text-emerald-700", count: "Siswa Mengerjakan" },
    selesai: { label: "Sesi Selesai", chip: "Selesai", chipClass: "bg-emerald-50 text-emerald-700", count: "Siswa Mengikuti" },
  }[session.status];

  return (
    <Card className="flex flex-wrap items-start justify-between gap-4 p-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-brand-600">{meta.label}</span>
          <span className={`rounded-full px-2 py-0.5 font-medium ${meta.chipClass}`}>● {meta.chip}</span>
        </div>
        <h2 className="mt-2 text-lg font-bold text-slate-900 sm:text-xl">{session.nama}</h2>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <UsersIcon className="h-3.5 w-3.5" />
          {session.students.length} {meta.count}
        </p>
      </div>
      <div className="text-right">
        <p className="text-[11px] text-slate-400">Kode sesi aktif</p>
        <p className="mt-1 rounded-lg bg-brand-50 px-3 py-1.5 font-mono text-lg font-bold tracking-wider text-brand-600">
          {session.kode}
        </p>
      </div>
    </Card>
  );
}

function StudentsCard({ session }: { session: ScreeningSession }) {
  const columns: Column<SessionStudent & { no: number }>[] = [
    { key: "no", header: "No", card: "hidden", cell: (s) => <span className="text-slate-500">{s.no}</span> },
    { key: "nama", header: "Nama Siswa", card: "title", cell: (s) => <span className="font-semibold text-slate-900">{s.nama}</span> },
    { key: "kelas", header: "Kelas", cell: (s) => <span className="text-slate-600">{s.kelas}</span> },
    { key: "status", header: "Status", card: "badge", cell: (s) => <StudentStatusBadge status={s.status} /> },
  ];
  const live = session.status !== "selesai";

  return (
    <Card className="p-2 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-2 pb-3">
        <h3 className="text-sm font-semibold text-slate-900">Daftar Siswa di Ruang Tunggu</h3>
        {live && (
          <span className="flex items-center gap-1.5 text-xs text-emerald-600">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            {session.status === "menunggu" ? "Menunggu orang tua/wali lain..." : "Memperbarui otomatis..."}
          </span>
        )}
      </div>
      <DataTable
        rows={session.students.map((s, i) => ({ ...s, no: i + 1 }))}
        columns={columns}
        rowKey={(s) => s.id}
        empty="Belum ada siswa yang bergabung. Bagikan kode sesi kepada orang tua/wali."
      />
    </Card>
  );
}

function ProgressCard({ session }: { session: ScreeningSession }) {
  const { done, total } = sessionProgress(session);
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
