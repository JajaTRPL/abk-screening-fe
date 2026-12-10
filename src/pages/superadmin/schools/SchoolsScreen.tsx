import { useEffect, useState } from "react";
import ActiveBadge from "../../../components/ui/ActiveBadge";
import DataTable, { LinkButton, SortHeader, type Column } from "../../../components/ui/DataTable";
import { Card } from "../../../components/ui/Form";
import { ChevronDownIcon, SearchIcon } from "../../../components/ui/Icons";
import Modal from "../../../components/ui/Modal";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination from "../../../components/ui/Pagination";
import StartButton from "../../../components/ui/StartButton";
import { notifyCorner as toast } from "../../../lib/notify";
import { errorMessage } from "../../../lib/api";
import { formatTanggal } from "../../../lib/school";
import type { SchoolAccount } from "../../../lib/superadmin";
import { deleteSchool, fetchSchools, setSchoolActive, type SchoolQuery } from "../../../lib/superadminApi";
import { useApi } from "../../../lib/useApi";
import { ringkasAlamat } from "../../../lib/wilayah";

const PER_PAGE = 10;

type SortKey = SchoolQuery["sortBy"];

interface Props {
  token: string;
  onAdd: () => void;
  onEdit: (school: SchoolAccount) => void;
  onOpen: (school: SchoolAccount) => void;
}

export default function SchoolsScreen({ token, onAdd, onEdit, onOpen }: Props) {
  const [status, setStatus] = useState<"" | "aktif" | "nonaktif">("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: "created_at", asc: false });
  const [deleting, setDeleting] = useState<SchoolAccount | null>(null);
  const [busy, setBusy] = useState(false);

  // Pencarian ditunda 300 ms agar tidak memanggil API di setiap ketukan.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, loading, error, reload } = useApi(
    (signal) =>
      fetchSchools(
        token,
        { page, limit: PER_PAGE, search, status, sortBy: sort.key, sortOrder: sort.asc ? "asc" : "desc" },
        signal,
      ),
    [token, page, search, status, sort.key, sort.asc],
  );

  const rows = data?.items ?? [];
  const total = data?.pagination.total ?? 0;
  const pages = data?.pagination.totalPages ?? 1;
  const from = total === 0 ? 0 : (page - 1) * PER_PAGE + 1;

  const toggleSort = (key: SortKey) => {
    setSort((s) => ({ key, asc: s.key === key ? !s.asc : key === "nama" }));
    setPage(1);
  };

  async function hapus(s: SchoolAccount) {
    setBusy(true);
    try {
      await deleteSchool(token, s.id);
      toast.success("Sekolah berhasil dihapus permanen.");
      setDeleting(null);
      // Halaman terakhir yang kosong setelah dihapus: mundur satu halaman.
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast.error("Gagal menghapus sekolah", errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function nonaktifkan(s: SchoolAccount) {
    setBusy(true);
    try {
      await setSchoolActive(token, s.id, false);
      toast.success("Sekolah berhasil dinonaktifkan.");
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error("Gagal menonaktifkan sekolah", errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<SchoolAccount>[] = [
    {
      key: "nama",
      header: <SortHeader label="Nama Sekolah" active={sort.key === "nama"} onClick={() => toggleSort("nama")} />,
      card: "title",
      cell: (s) => <span className="font-semibold text-slate-900">{s.nama}</span>,
    },
    { key: "npsn", header: "NPSN", cell: (s) => <span className="text-slate-600">{s.npsn || "–"}</span> },
    { key: "alamat", header: "Alamat", cell: (s) => <span className="text-slate-600">{ringkasAlamat(s.alamat)}</span> },
    { key: "status", header: "Status", card: "badge", cell: (s) => <ActiveBadge aktif={s.aktif} /> },
    {
      key: "sesi",
      header: "Total Sesi",
      cell: (s) => (
        <button onClick={() => onOpen(s)} className="whitespace-nowrap font-medium text-[#3159DB] underline-offset-2 hover:underline">
          {s.totalSesi} Sesi
        </button>
      ),
    },
    {
      key: "tanggal",
      header: <SortHeader label="Tanggal Ditambahkan" active={sort.key === "created_at"} onClick={() => toggleSort("created_at")} />,
      cell: (s) => <span className="whitespace-nowrap text-slate-600">{formatTanggal(s.ditambahkan)}</span>,
    },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (s) => (
        <span className="inline-flex gap-3">
          <LinkButton onClick={() => onEdit(s)}>Edit</LinkButton>
          <LinkButton danger onClick={() => setDeleting(s)}>
            Hapus
          </LinkButton>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Kelola Sekolah"
        subtitle="Kelola akun dan data sekolah yang terdaftar."
        action={<StartButton label="Tambah Sekolah" onClick={onAdd} />}
      />

      <Card className="mt-6 flex flex-wrap gap-2 p-3">
        <div className="relative">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as typeof status);
              setPage(1);
            }}
            aria-label="Filter status"
            className="appearance-none rounded-lg border border-slate-200 bg-white py-1.5 pr-8 pl-3 text-xs font-medium text-slate-700 outline-none focus:border-[#3159DB]"
          >
            <option value="">Semua Status</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
        </div>
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 sm:max-w-sm">
          <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama sekolah..."
            aria-label="Cari sekolah"
            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
          />
        </label>
      </Card>

      <Card className="mt-4 p-2 sm:p-4">
        {error ? (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            <span>{error}</span>
            <button onClick={reload} className="font-semibold underline">
              Coba lagi
            </button>
          </div>
        ) : (
          <div className={loading && data ? "opacity-60 transition" : ""}>
            <DataTable rows={rows} columns={columns} rowKey={(s) => String(s.id)} empty={loading ? "Memuat data sekolah..." : "Tidak ada sekolah yang cocok."} />
          </div>
        )}
        <Pagination page={page} pages={pages} from={from} to={from === 0 ? 0 : from + rows.length - 1} total={total} unit="data" onChange={setPage} />
      </Card>

      {deleting && (
        <DeleteSchoolDialog
          school={deleting}
          busy={busy}
          onCancel={() => setDeleting(null)}
          onDelete={() => void hapus(deleting)}
          onDeactivate={() => void nonaktifkan(deleting)}
        />
      )}
    </>
  );
}

/**
 * Hapus permanen hanya untuk sekolah tanpa sesi skrining (aturan backend).
 * Sekolah yang sudah punya sesi ditawarkan untuk dinonaktifkan agar hasil skrining anak tetap tersimpan.
 */
function DeleteSchoolDialog({
  school,
  busy,
  onCancel,
  onDelete,
  onDeactivate,
}: {
  school: SchoolAccount;
  busy: boolean;
  onCancel: () => void;
  onDelete: () => void;
  onDeactivate: () => void;
}) {
  const adaSesi = school.totalSesi > 0;
  const btnCancel = "rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";
  return (
    <Modal title={adaSesi ? "Sekolah tidak dapat dihapus" : "Hapus sekolah?"} onClose={onCancel}>
      <p className="text-sm font-semibold text-slate-800">{school.nama}</p>
      {adaSesi ? (
        <p className="mt-3 text-sm leading-relaxed text-slate-500">
          Sekolah ini sudah memiliki {school.totalSesi} sesi skrining. Agar hasil skrining anak tetap tersimpan, sekolah tidak dapat dihapus.
          {school.aktif ? " Nonaktifkan sekolah agar akunnya tidak dapat login lagi." : " Sekolah ini sudah nonaktif."}
        </p>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-slate-500">
          Penghapusan sekolah bersifat permanen dan tidak dapat dibatalkan. Seluruh data terkait sekolah, termasuk akun, sesi
          skrining, dan hasil skrining anak, akan ikut terhapus.
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <button onClick={onCancel} className={btnCancel}>
          {adaSesi && !school.aktif ? "Tutup" : "Batal"}
        </button>
        {!adaSesi && (
          <button onClick={onDelete} disabled={busy} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60">
            {busy ? "Menghapus..." : "Hapus Permanen"}
          </button>
        )}
        {adaSesi && school.aktif && (
          <button onClick={onDeactivate} disabled={busy} className="rounded-lg bg-[#3159DB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:opacity-60">
            {busy ? "Menyimpan..." : "Nonaktifkan Sekolah"}
          </button>
        )}
      </div>
    </Modal>
  );
}
