import { useRef, useState } from "react";
import { SessionStatusBadge } from "../../../components/school/SessionBadges";
import DataTable, { LinkButton, SortHeader, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import FilterSelect from "../../../components/ui/FilterSelect";
import { Card } from "../../../components/ui/Form";
import { CalendarIcon, GraduationIcon, SearchIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination, { usePagination } from "../../../components/ui/Pagination";
import StartButton from "../../../components/ui/StartButton";
import { formatTanggal, tanggalSesi } from "../../../lib/school";
import { SESSION_STATUS, fetchSesiList, type SesiDto, type SessionStatus } from "../../../lib/schoolApi";
import { useApi } from "../../../lib/useApi";

interface Props {
  token: string;
  onCreate: () => void;
  onOpen: (sessionId: number, status: SessionStatus) => void;
}

const PER_PAGE = 10;
/** Backend belum mendukung cari/filter tanggal/urutkan, jadi daftar diambil sekaligus (maks. 100) lalu diolah di sini. */
const FETCH_LIMIT = 100;

const STEPS = [
  { title: "Klik tombol utama", body: "Mulai proses pembuatan sesi dari header." },
  { title: "Isi detail sesi", body: "Tentukan nama sesi, tanggal, kelas, dan pengaturan lainnya." },
  { title: "Lanjutkan ke hasil", body: "Setelah sesi dibuat, Anda bisa melihat hasil dan melanjutkan ke langkah berikutnya." },
];

const isoTanggal = (s: SesiDto) => s.tanggal_pelaksanaan.slice(0, 10);

export default function SessionsScreen({ token, onCreate, onOpen }: Props) {
  const [query, setQuery] = useState("");
  const [tanggal, setTanggal] = useState("");
  const [asc, setAsc] = useState<boolean | null>(null);
  const [status, setStatus] = useState<SessionStatus | "">("");
  const dateRef = useRef<HTMLInputElement>(null);

  const { data, loading, error, reload } = useApi((signal) => fetchSesiList(token, { page: 1, limit: FETCH_LIMIT }, signal), [token]);
  const all = data?.items ?? [];
  /** Sekolah belum pernah membuat sesi sama sekali → tampilkan panduan awal. */
  const firstTime = !loading && !error && data?.pagination.total === 0;

  const q = query.trim().toLowerCase();
  const rows = all
    .filter((s) => !q || s.kode.toLowerCase().includes(q) || s.nama.toLowerCase().includes(q) || s.tes.nama.toLowerCase().includes(q))
    .filter((s) => !tanggal || isoTanggal(s) === tanggal)
    .filter((s) => !status || s.status === status)
    // Bawaan: sesi yang terakhir dibuat di atas. Klik kolom Tanggal untuk urut tanggal.
    .sort((a, b) => (asc === null ? b.id - a.id : (asc ? 1 : -1) * isoTanggal(a).localeCompare(isoTanggal(b)) || b.id - a.id));
  const pager = usePagination(rows, PER_PAGE);

  const header = (
    <PageHeader
      title="Sesi Skrining"
      subtitle={firstTime ? "Mulai proses skrining sekolah Anda dari sini." : "Kelola sesi skrining yang sedang menunggu peserta atau berlangsung."}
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
    {
      key: "nama",
      header: "Nama Sesi Skrining",
      card: "title",
      cell: (s) => (
        <span className="text-slate-700 lg:font-normal" title={`Tes: ${s.tes.nama}`}>
          {s.nama}
        </span>
      ),
    },
    {
      key: "tanggal",
      header: <SortHeader label="Tanggal" active={asc !== null} onClick={() => setAsc((v) => (v === null ? false : !v))} />,
      cell: (s) => <span className="whitespace-nowrap text-slate-600">{formatTanggal(tanggalSesi(s.tanggal_pelaksanaan))}</span>,
    },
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

      <Card className="mt-6 flex flex-wrap items-center gap-3 p-4">
        <FilterSelect
          label="Filter status sesi"
          value={status}
          onChange={(v) => {
            setStatus(v as SessionStatus | "");
            pager.setPage(1);
          }}
          options={[["", "Semua Status"], ...(Object.keys(SESSION_STATUS) as SessionStatus[]).map((s): [string, string] => [s, SESSION_STATUS[s].label])]}
        />
        {/* Tombol "Pilih Tanggal" membuka pemilih tanggal bawaan browser dari input tersembunyi. */}
        <label className="relative inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs transition hover:bg-slate-50">
          <CalendarIcon className="h-4 w-4 text-slate-500" />
          <span className={tanggal ? "text-slate-700" : "text-slate-500"}>{tanggal ? formatTanggal(tanggalSesi(tanggal)) : "Pilih Tanggal"}</span>
          <input
            ref={dateRef}
            type="date"
            value={tanggal}
            onChange={(e) => {
              setTanggal(e.target.value);
              pager.setPage(1);
            }}
            onClick={(e) => e.currentTarget.showPicker?.()}
            aria-label="Pilih tanggal"
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
        {tanggal && (
          <button onClick={() => setTanggal("")} className="text-xs font-medium text-[#3159DB] hover:underline">
            Hapus tanggal
          </button>
        )}
        <label className="flex w-full items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 sm:w-72">
          <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              pager.setPage(1);
            }}
            placeholder="Cari kode sesi atau tes..."
            aria-label="Cari sesi"
            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
          />
        </label>
      </Card>

      <Card className="mt-4 p-3 sm:p-5">
        {error ? (
          <ErrorBanner message={error} onRetry={reload} />
        ) : (
          <DataTable
            rows={pager.slice}
            columns={columns}
            rowKey={(s) => String(s.id)}
            empty={loading ? "Memuat sesi..." : "Tidak ada sesi yang cocok."}
          />
        )}
        {rows.length > 0 && <Pagination {...pager} unit="data" onChange={pager.setPage} />}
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
            Setelah tombol &ldquo;Buat Sesi Skrining&rdquo; diklik, Anda akan langsung masuk ke form pembuatan sesi. Di sana Anda
            bisa menentukan nama sesi, tanggal, kelas, dan pengaturan lainnya.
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
