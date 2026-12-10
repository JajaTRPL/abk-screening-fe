import { useEffect, useMemo, useState } from "react";
import DataTable, { LinkButton, SortHeader, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { ChevronDownIcon, PlusIcon, SearchIcon } from "../../../components/ui/Icons";
import { ConfirmDialog } from "../../../components/ui/Modal";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination, { usePagination } from "../../../components/ui/Pagination";
import { errorMessage } from "../../../lib/api";
import { notifyCorner as toast } from "../../../lib/notify";
import { deleteKelas, fetchKelas, type KelasDto } from "../../../lib/schoolApi";
import { useApi } from "../../../lib/useApi";
import { KelasFormModal } from "./StudentForms";

interface Props {
  token: string;
  /** Pesan sukses dari halaman sebelumnya, mis. setelah menambah siswa. */
  initialNotice?: string;
  onOpenClass: (kelas: KelasDto) => void;
  onAddStudent: (kelasList: KelasDto[]) => void;
  onImport: () => void;
}

const btnPrimary = "inline-flex items-center gap-1.5 rounded-lg bg-[#3159DB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8]";
const btnOutline = "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50";

/** Urutkan "2A" < "10A": angka dibandingkan sebagai angka. */
const bandingNama = (a: KelasDto, b: KelasDto) => a.nama.localeCompare(b.nama, "id", { numeric: true });

export default function StudentsScreen({ token, initialNotice, onOpenClass, onAddStudent, onImport }: Props) {
  const { data, loading, error, reload } = useApi((signal) => fetchKelas(token, signal), [token]);
  const [editingKelas, setEditingKelas] = useState<KelasDto | "new" | null>(null);
  const [deletingKelas, setDeletingKelas] = useState<KelasDto | null>(null);
  const [tahun, setTahun] = useState("");
  const [query, setQuery] = useState("");
  // null = kelas yang terakhir ditambahkan di atas; klik kolom nama untuk urut A–Z / Z–A.
  const [asc, setAsc] = useState<boolean | null>(null);
  const [perPage, setPerPage] = useState(10);

  // Pesan dari halaman sebelumnya (mis. siswa berhasil ditambah) tampil sebagai toast.
  useEffect(() => {
    if (initialNotice) toast.success(initialNotice);
  }, [initialNotice]);
  const setNotice = (n: { ok: boolean; text: string }) => (n.ok ? toast.success(n.text) : toast.error(n.text));

  const kelas = useMemo(() => data ?? [], [data]);
  const daftarTahun = useMemo(() => [...new Set(kelas.map((k) => k.tahun_ajaran))].sort().reverse(), [kelas]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hasil = kelas.filter((k) => (!tahun || k.tahun_ajaran === tahun) && (!q || k.nama.toLowerCase().includes(q)));
    return hasil.sort((a, b) => (asc === null ? b.id - a.id : asc ? bandingNama(a, b) : bandingNama(b, a)));
  }, [kelas, tahun, query, asc]);
  const { page, pages, setPage, slice, from, to, total } = usePagination(rows, perPage);

  /** Siswa butuh kelas; bila belum ada kelas, buka form kelas dulu. */
  function tambahSiswa() {
    if (kelas.length === 0) {
      setNotice({ ok: false, text: "Belum ada kelas. Tambahkan kelas terlebih dahulu sebelum menambah siswa." });
      setEditingKelas("new");
      return;
    }
    onAddStudent(kelas);
  }

  async function hapusKelas(k: KelasDto) {
    setDeletingKelas(null);
    try {
      const res = await deleteKelas(token, k.id);
      setNotice({ ok: true, text: res.message });
      reload();
    } catch (err) {
      setNotice({ ok: false, text: errorMessage(err) });
    }
  }

  const columns: Column<KelasDto>[] = [
    {
      key: "nama",
      header: <SortHeader label="Nama/Tingkatan Kelas" active={asc !== null} onClick={() => setAsc((v) => (v === null ? true : !v))} />,
      cell: (k) => <span className="font-semibold text-slate-900">Kelas {k.nama}</span>,
      card: "title",
    },
    { key: "ta", header: "Tahun Ajaran", cell: (k) => k.tahun_ajaran },
    { key: "siswa", header: "Siswa", cell: (k) => `${k.jumlah_siswa} siswa` },
    {
      key: "aksi",
      header: "Aksi",
      className: "whitespace-nowrap",
      card: "actions",
      cell: (k) => (
        <span className="flex gap-4">
          <LinkButton onClick={() => onOpenClass(k)}>Lihat Detail</LinkButton>
          <button onClick={() => setEditingKelas(k)} className="font-semibold text-slate-500 hover:text-slate-800 hover:underline">
            Ubah
          </button>
          <button
            onClick={() => setDeletingKelas(k)}
            disabled={k.jumlah_siswa > 0}
            title={k.jumlah_siswa > 0 ? "Kelas yang masih memiliki siswa tidak dapat dihapus" : undefined}
            className="font-semibold text-red-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-300 disabled:no-underline"
          >
            Hapus
          </button>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Kelola Siswa"
        subtitle="Kelola data siswa yang terdaftar di sekolah."
        action={
          <div className="flex flex-wrap gap-2">
            <button onClick={onImport} className={btnOutline}>
              Impor Excel
            </button>
            <button onClick={tambahSiswa} className={btnPrimary}>
              <PlusIcon className="h-4 w-4" />
              Tambah Siswa
            </button>
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={reload} className="mt-4" />}

      <Card className="mt-6 flex flex-wrap items-center gap-2 p-3">
        <div className="relative">
          <select
            value={tahun}
            onChange={(e) => {
              setTahun(e.target.value);
              setPage(1);
            }}
            aria-label="Filter tahun ajaran"
            className="appearance-none rounded-lg border border-slate-200 bg-white py-1.5 pr-8 pl-3 text-xs font-medium text-slate-700 outline-none focus:border-[#3159DB]"
          >
            <option value="">Semua Tahun Ajaran</option>
            {daftarTahun.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
        </div>
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 sm:max-w-sm">
          <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari kelas..."
            aria-label="Cari kelas"
            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
          />
        </label>
        <button onClick={() => setEditingKelas("new")} className={`${btnOutline} ml-auto py-1.5 text-xs`}>
          <PlusIcon className="h-3.5 w-3.5" />
          Tambah Kelas
        </button>
      </Card>

      <Card className="mt-4 p-2 sm:p-4">
        <div className={loading && data ? "opacity-60 transition" : ""}>
          <DataTable
            rows={slice}
            columns={columns}
            rowKey={(k) => String(k.id)}
            empty={loading && !data ? "Memuat kelas..." : kelas.length === 0 ? "Belum ada kelas. Klik Tambah Kelas untuk membuat kelas pertama." : "Tidak ada kelas yang cocok."}
          />
        </div>
        <Pagination
          page={page}
          pages={pages}
          from={from}
          to={to}
          total={total}
          unit="item"
          onChange={setPage}
          perPage={perPage}
          onPerPageChange={(n) => {
            setPerPage(n);
            setPage(1);
          }}
        />
      </Card>

      {editingKelas && (
        <KelasFormModal
          token={token}
          kelas={editingKelas === "new" ? null : editingKelas}
          onClose={() => setEditingKelas(null)}
          onSaved={(_, message) => {
            setEditingKelas(null);
            setNotice({ ok: true, text: message });
            reload();
          }}
        />
      )}
      {deletingKelas && (
        <ConfirmDialog
          title={`Hapus kelas ${deletingKelas.nama}?`}
          message="Kelas yang dihapus tidak dapat dikembalikan."
          confirmLabel="Ya, Hapus"
          onCancel={() => setDeletingKelas(null)}
          onConfirm={() => void hapusKelas(deletingKelas)}
        />
      )}
    </>
  );
}
