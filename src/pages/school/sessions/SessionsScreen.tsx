import { SessionStatusBadge } from "../../../components/school/SessionBadges";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { GraduationIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import StartButton from "../../../components/ui/StartButton";
import { formatWaktu } from "../../../lib/school";
import { fetchSesiList, type SessionStatus } from "../../../lib/schoolApi";
import { useApi } from "../../../lib/useApi";

interface Props {
  token: string;
  onCreate: () => void;
  onOpen: (sessionId: number, status: SessionStatus) => void;
}

const STEPS = [
  { title: "Isi detail sesi", body: "Tentukan nama sesi serta waktu mulai dan selesainya." },
  { title: "Bagikan kode sesi", body: "Orang tua/wali memasukkan kode sesi dari perangkat masing-masing selama sesi aktif." },
  { title: "Pantau & tutup sesi", body: "Pantau progres pengisian, lalu tutup sesi atau biarkan berakhir sesuai jadwal." },
];

export default function SessionsScreen({ token, onCreate, onOpen }: Props) {
  // Sesi yang belum selesai: aktif dan menunggu, masing-masing dibatasi 50.
  const { data, error, reload } = useApi(
    async (signal) => {
      const [aktif, menunggu] = await Promise.all([
        fetchSesiList(token, { status: "aktif", limit: 50 }, signal),
        fetchSesiList(token, { status: "menunggu", limit: 50 }, signal),
      ]);
      return [...aktif.items, ...menunggu.items];
    },
    [token],
  );
  const active = data ?? [];

  return (
    <>
      <PageHeader
        title="Sesi Skrining"
        subtitle="Buat dan pantau sesi skrining untuk siswa."
        action={<StartButton label="Buat Sesi Skrining" onClick={onCreate} />}
      />

      <Card className="mt-6 p-5 sm:p-6">
        <div className="flex flex-col-reverse gap-6 md:flex-row md:items-center">
          <div className="flex-1">
            <span className="inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-600">
              Sesi Baru
            </span>
            <h2 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
              Buat sesi skrining untuk memulai proses awal.
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Satu sesi dapat diikuti banyak orang tua/wali sekaligus dari perangkat mana pun. Hasil
              semua siswa yang diisi dengan kode yang sama akan terkumpul menjadi hasil sesi tersebut.
            </p>
          </div>
          <div className="flex h-32 items-center justify-center rounded-xl bg-slate-50 md:w-64">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-600">
              <GraduationIcon className="h-7 w-7" />
            </span>
          </div>
        </div>

        <ol className="mt-6 grid gap-3 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-600">
                  {i + 1}
                </span>
                <span className="text-sm font-semibold text-slate-900">{s.title}</span>
              </div>
              <p className="mt-2 text-xs text-slate-500">{s.body}</p>
            </li>
          ))}
        </ol>
      </Card>

      {error && <ErrorBanner message={error} onRetry={reload} className="mt-6" />}

      {active.length > 0 && (
        <Card className="mt-6 p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-slate-900">Sesi Aktif &amp; Terjadwal</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {active.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-brand-600">{s.kode}</span>
                    <SessionStatusBadge status={s.status} />
                  </div>
                  <p className="mt-1 truncate text-sm font-medium text-slate-900">{s.nama}</p>
                  <p className="text-xs text-slate-400">
                    {formatWaktu(s.waktu_mulai)} – {formatWaktu(s.waktu_selesai)} · {s.jumlah_peserta} siswa
                  </p>
                </div>
                <button
                  onClick={() => onOpen(s.id, s.status)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Pantau Sesi
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
