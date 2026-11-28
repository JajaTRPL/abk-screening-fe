import { useEffect, useState } from "react";
import { SessionStatusBadge } from "../../../components/school/SessionBadges";
import DataTable, { LinkButton, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { GraduationIcon, SearchIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination from "../../../components/ui/Pagination";
import StartButton from "../../../components/ui/StartButton";
import { formatTanggal } from "../../../lib/school";
import { fetchSesiList, type SesiDto, type SessionStatus } from "../../../lib/schoolApi";
import { serverPager } from "../../../lib/serverPager";
import { useApi } from "../../../lib/useApi";

interface Props {
  token: string;
  onCreate: () => void;
  onOpen: (sessionId: number, status: SessionStatus) => void;
}

const PER_PAGE = 10;

const STEPS = [
  { title: "Isi detail sesi", body: "Tentukan nama sesi serta waktu mulai dan selesainya." },
  { title: "Bagikan kode sesi", body: "Orang tua/wali memasukkan kode sesi dari perangkat masing-masing selama sesi aktif." },
  { title: "Pantau & tutup sesi", body: "Pantau progres pengisian, lalu tutup sesi atau biarkan berakhir sesuai jadwal." },
];

export default function SessionsScreen({ token, onCreate, onOpen }: Props) {
  /** Tanggal dalam format input date (YYYY-MM-DD). */
  const [tanggal, setTanggal] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Pencarian ditunda 300 ms agar tidak memanggil API di setiap ketukan.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, loading, error, reload } = useApi(
    (signal) => fetchSesiList(token, { page, limit: PER_PAGE, search, tanggal }, signal),
    [token, page, search, tanggal],
  );
  const rows = data?.items ?? [];
  const filtered = search !== "" || tanggal !== "";
  /** Sekolah belum pernah membuat sesi sama sekali → tampilkan panduan awal. */
  const firstTime = !loading && !error && !filtered && data?.pagination.total === 0;

  const header = (
    <PageHeader
      title="Sesi Skrining"
      subtitle={
        firstTime
          ? "Buat dan pantau sesi skrining untuk siswa."
          : "Kelola dan pantau sesi skrining siswa yang sedang maupun telah berlangsung."
      }
      action={<StartButton label="Buat Sesi Skrining" onClick={onCreate} />}
    />
  );

  if (firstTime) {
    return (
      <>
        {header}
        <EmptyState />
      </>
    );
  }

  const columns: Column<SesiDto>[] = [
    { key: "kode", header: "ID Sesi", cell: (s) => <span className="font-bold text-slate-900">{s.kode}</span> },
    { key: "nama", header: "Nama Sesi Skrining", card: "title", cell: (s) => <span className="text-slate-700 lg:font-normal">{s.nama}</span> },
    { key: "tanggal", header: "Tanggal", cell: (s) => <span className="whitespace-nowrap text-slate-600">{formatTanggal(new Date(s.waktu_mulai))}</span> },
    { key: "peserta", header: "Peserta", cell: (s) => <span className="whitespace-nowrap text-slate-600">{s.jumlah_peserta} Siswa</span> },
    { key: "status", header: "Status", card: "badge", cell: (s) => <SessionStatusBadge status={s.status} /> },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (s) => <LinkButton onClick={() => onOpen(s.id, s.status)}>Lihat Detail</LinkButton>,
    },
  ];

  return (
    <>
      {header}

      <Card className="mt-6 flex flex-wrap gap-3 p-4">
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
          <input
            type="date"
            value={tanggal}
            onChange={(e) => {
              setTanggal(e.target.value);
              setPage(1);
            }}
            aria-label="Filter tanggal"
            className="bg-transparent text-slate-700 outline-none"
          />
          {tanggal && (
            <button onClick={() => setTanggal("")} className="text-xs text-slate-400 hover:text-slate-600">
              Reset
            </button>
          )}
        </label>
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm sm:max-w-xs">
          <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode atau nama sesi..."
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate-400"
          />
        </label>
      </Card>

      <Card className="mt-4 p-3 sm:p-5">
        {error ? (
          <ErrorBanner message={error} onRetry={reload} />
        ) : (
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(s) => String(s.id)}
            empty={loading ? "Memuat sesi..." : "Tidak ada sesi yang cocok."}
          />
        )}
        <Pagination {...serverPager(data?.pagination, rows.length)} unit="data" onChange={setPage} />
      </Card>
    </>
  );
}

function EmptyState() {
  return (
    <Card className="mt-6 p-5 sm:p-6">
      <div className="flex flex-col-reverse gap-6 md:flex-row md:items-center">
        <div className="flex-1">
          <span className="inline-block rounded-full bg-[#EAF0FE] px-2.5 py-0.5 text-xs font-medium text-[#3159DB]">
            Langkah pertama
          </span>
          <h2 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">Buat sesi skrining untuk memulai proses awal.</h2>
          <p className="mt-2 text-sm text-slate-500">
            Satu sesi dapat diikuti banyak orang tua/wali sekaligus dari perangkat mana pun. Hasil semua siswa yang diisi
            dengan kode yang sama akan terkumpul menjadi hasil sesi tersebut.
          </p>
        </div>
        <div className="flex h-32 items-center justify-center rounded-xl bg-slate-50 md:w-60">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF0FE] text-[#3159DB]">
            <GraduationIcon className="h-7 w-7" />
          </span>
        </div>
      </div>

      <ol className="mt-6 grid gap-3 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EAF0FE] text-xs font-bold text-[#3159DB]">
                {i + 1}
              </span>
              <span className="text-sm font-semibold text-slate-900">{s.title}</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">{s.body}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
