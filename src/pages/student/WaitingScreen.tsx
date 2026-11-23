import { useEffect, useRef, useState } from "react";
import { SessionCard } from "../../components/layout/SessionShell";
import { HourglassIcon } from "../../components/ui/Icons";

interface Props {
  rows: { label: string; value: string }[];
  /** Sesi sudah dimulai oleh pihak sekolah. */
  started: boolean;
  onStart: () => void;
}

/** Simulasi waktu tersambung ke server, dan jeda singkat sebelum soal tampil. */
const CONNECT_MS = 1500;
const START_DELAY_MS = 1500;

/** Ruang tunggu sampai pihak sekolah memulai sesi. */
export default function WaitingScreen({ rows, started, onStart }: Props) {
  const [connected, setConnected] = useState(false);
  // Disimpan di ref supaya render ulang induk tidak mengulang hitungan jeda.
  const onStartRef = useRef(onStart);
  onStartRef.current = onStart;

  useEffect(() => {
    const t = setTimeout(() => setConnected(true), CONNECT_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!connected || !started) return;
    const t = setTimeout(() => onStartRef.current(), START_DELAY_MS);
    return () => clearTimeout(t);
  }, [connected, started]);

  const status = !connected
    ? "Menghubungkan ke server…"
    : started
      ? "Sesi dimulai. Menyiapkan pertanyaan…"
      : "Terhubung. Menunggu pihak sekolah memulai sesi…";

  return (
    <SessionCard className="max-w-2xl text-center">
      <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-brand-50 text-brand-500 sm:h-28 sm:w-28">
        <HourglassIcon className="h-12 w-12" />
      </span>
      <h1 className="mt-8 text-2xl font-bold text-slate-900 sm:text-3xl">Menunggu skrining dimulai...</h1>
      <p className="mx-auto mt-4 max-w-lg leading-relaxed text-slate-500">
        Tetap di halaman ini. Skrining akan dimulai setelah pihak sekolah memulai sesi.
      </p>

      <dl className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 px-6 text-left sm:px-8">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4 border-b border-slate-200 py-5 last:border-b-0">
            <dt className="text-sm text-slate-400">{r.label}</dt>
            <dd className="text-right font-semibold text-slate-900">{r.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 flex items-center justify-center gap-3 text-sm text-slate-400" role="status">
        <span className="flex gap-2">
          {[0, 150, 300].map((delay, i) => (
            <span
              key={delay}
              className={`h-2.5 w-2.5 animate-pulse rounded-full ${["bg-brand-500", "bg-brand-300", "bg-brand-100"][i]}`}
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </span>
        {status}
      </div>
    </SessionCard>
  );
}
