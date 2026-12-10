import { useEffect, useState } from "react";
import ExportButton, { RowCheckbox } from "../../../components/school/ExportButton";
import InfoStrip from "../../../components/school/InfoStrip";
import DataTable, { LinkButton, SortHeader, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { ConfirmDialog } from "../../../components/ui/Modal";
import { ChevronDownIcon, SearchIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import Pagination from "../../../components/ui/Pagination";
import { errorMessage } from "../../../lib/api";
import { notifyCorner as toast } from "../../../lib/notify";
import { HASIL_HEADER, downloadRows, fetchAllHasil, hasilLine } from "../../../lib/exportCsv";
import { eksporHasilPdf, eksporSesiZip } from "../../../lib/exportPdf";
import { formatTanggalPanjang, konfirmasiAkhiriSesi, tanggalSesi } from "../../../lib/school";
import {
  TAHAP_LABEL,
  akhiriSesiSuperAdmin,
  fetchHasilSesi,
  fetchKelas,
  fetchSesi,
  isReadOnly,
  type HasilRow,
  type SchoolAuth,
  type Tahap,
} from "../../../lib/schoolApi";
import { serverPager } from "../../../lib/serverPager";
import { useApi } from "../../../lib/useApi";

interface Props {
  token: SchoolAuth;
  sessionId: number;
  onBack: () => void;
  /** Ganti jejak navigasi bawaan (Hasil Sesi > kode), mis. untuk super admin. */
  breadcrumb?: (kodeSesi: string, namaSesi: string) => React.ReactNode;
  onViewStudent: (hasilId: number) => void;
}

const PER_PAGE = 10;

const TAHAP_CHIP: Record<Tahap, string> = {
  level1: "bg-emerald-50 text-emerald-700",
  level2: "bg-orange-50 text-orange-700",
};

const selectClass =
  "appearance-none rounded-lg border border-slate-200 bg-white py-1.5 pr-7 pl-2.5 text-xs text-slate-600 outline-none focus:border-[#3159DB]";

/** Select kecil dengan panah kustom. */
function SmallSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={selectClass} />
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

export default function SessionResultScreen({ token, sessionId, onBack, onViewStudent, breadcrumb }: Props) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [tahap, setTahap] = useState<Tahap | "">("");
  const [kelasId, setKelasId] = useState<number | "">("");
  const [page, setPage] = useState(1);
  /** Siswa yang dicentang, tetap tersimpan saat pindah halaman. */
  const [selected, setSelected] = useState<Map<number, HasilRow>>(new Map());
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [pdfId, setPdfId] = useState<number | null>(null);
  const sekolah = typeof token === "string" ? token : null;
  const [desc, setDesc] = useState(false);
  /** null = modal tertutup; angka = jumlah peserta yang masih mengerjakan saat tombol diklik. */
  const [confirmEnd, setConfirmEnd] = useState<number | null>(null);
  const [ending, setEnding] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  // Jumlah per tahap dari ringkasan daftar hasil backend (tidak terpengaruh filter).
  const sesiReq = useApi(async (signal) => {
    const [detail, hasil] = await Promise.all([
      fetchSesi(token, sessionId, signal),
      fetchHasilSesi(token, sessionId, { page: 1, limit: 1 }, signal),
    ]);
    return {
      ...detail,
      jumlah_lanjut_level2: hasil.ringkasan.level_2,
      jumlah_level1_selesai: hasil.ringkasan.level_1,
    };
  }, [token, sessionId]);
  const kelasReq = useApi((signal) => fetchKelas(token, signal), [token]);
  const hasilReq = useApi(
    (signal) => fetchHasilSesi(token, sessionId, { page, limit: PER_PAGE, search, tahap, kelas_id: kelasId, sort: desc ? "desc" : "asc" }, signal),
    [token, sessionId, page, search, tahap, kelasId, desc],
  );

  const sesi = sesiReq.data;
  // Urutan nama dari backend, berlaku untuk seluruh halaman.
  const rows = hasilReq.data?.items ?? [];

  if (!sesi) {
    return sesiReq.error ? (
      <ErrorBanner message={sesiReq.error} onRetry={sesiReq.reload} />
    ) : (
      <p className="text-sm text-slate-500">Memuat hasil sesi...</p>
    );
  }

  function toggle(list: HasilRow[], on: boolean) {
    setSelected((prev) => {
      const next = new Map(prev);
      for (const r of list) {
        if (on) next.set(r.id, r);
        else next.delete(r.id);
      }
      return next;
    });
  }

  /** Tanpa pilihan: seluruh peserta sesi. Dengan pilihan: hanya siswa yang dicentang. */
  async function exportCsv(kode: string) {
    setExporting(true);
    setExportError(null);
    try {
      // Akun sekolah: ZIP berisi PDF per anak dari backend. Super admin (baca-saja): CSV di browser.
      if (sekolah) {
        await eksporSesiZip(sekolah, sessionId, kode, [...selected.keys()]);
        return;
      }
      const list = selected.size > 0 ? [...selected.values()] : await fetchAllHasil(token, sessionId);
      downloadRows(`hasil-sesi-${kode}.csv`, [HASIL_HEADER, ...list.map(hasilLine)]);
    } catch (err) {
      setExportError(errorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  async function unduhPdf(r: HasilRow) {
    if (!sekolah || pdfId !== null || !sesiReq.data) return;
    setPdfId(r.id);
    setExportError(null);
    try {
      await eksporHasilPdf(sekolah, r.id, sesiReq.data.kode, r.siswa.nama);
    } catch (err) {
      setExportError(errorMessage(err));
    } finally {
      setPdfId(null);
    }
  }

  // Super Admin (cakupan baca-saja) tetap boleh mengakhiri sesi aktif sekolah mana pun.
  const bisaAkhiri = typeof token !== "string" && isReadOnly(token) && sesi.status === "aktif";

  /** Jumlah yang masih mengerjakan diambil ulang: data halaman ini tidak diperbarui berkala. */
  async function bukaKonfirmasi(cadangan: number) {
    setEnding(true);
    try {
      setConfirmEnd((await fetchSesi(token, sessionId)).jumlah_belum_selesai);
    } catch {
      setConfirmEnd(cadangan);
    } finally {
      setEnding(false);
    }
  }

  async function akhiri() {
    if (typeof token === "string") return;
    setEnding(true);
    try {
      const res = await akhiriSesiSuperAdmin(token.token, sessionId);
      toast.success(res.message || "Sesi skrining berhasil diakhiri");
      sesiReq.reload();
    } catch (err) {
      toast.error("Sesi skrining gagal diakhiri", errorMessage(err));
    } finally {
      setEnding(false);
    }
  }

  const pageSelected = rows.filter((r) => selected.has(r.id)).length;

  const columns: Column<HasilRow>[] = [
    {
      key: "pilih",
      header: (
        <RowCheckbox
          label="Pilih semua siswa di halaman ini"
          checked={rows.length > 0 && pageSelected === rows.length}
          indeterminate={pageSelected > 0}
          onChange={(on) => toggle(rows, on)}
        />
      ),
      card: "hidden",
      className: "w-10",
      cell: (r) => <RowCheckbox label={`Pilih ${r.siswa.nama}`} checked={selected.has(r.id)} onChange={(on) => toggle([r], on)} />,
    },
    { key: "nama", header: <SortHeader label="Nama Siswa" active onClick={() => { setDesc((v) => !v); setPage(1); }} />, card: "title", cell: (r) => <span className="font-semibold text-slate-900">{r.siswa.nama}</span> },
    { key: "kelas", header: "Kelas", cell: (r) => <span className="text-slate-600">{r.siswa.kelas.nama}</span> },
    {
      key: "tahap",
      header: "Tahap Skrining",
      card: "badge",
      cell: (r) =>
        r.level1_selesai ? (
          <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${TAHAP_CHIP[r.tahap]}`}>
            {TAHAP_LABEL[r.tahap]}
          </span>
        ) : (
          <span className="text-xs text-slate-400">-</span>
        ),
    },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (r) =>
        r.level1_selesai ? (
          <span className="inline-flex items-center gap-3">
            {sekolah && (
              <LinkButton onClick={() => void unduhPdf(r)}>{pdfId === r.id ? "Mengunduh..." : "Unduh PDF"}</LinkButton>
            )}
            <LinkButton onClick={() => onViewStudent(r.id)}>Lihat Detail</LinkButton>
          </span>
        ) : (
          <span className="text-xs text-slate-400">Belum ada hasil</span>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        breadcrumb={
          breadcrumb ? (
            breadcrumb(sesi.kode, sesi.nama)
          ) : (
            <span className="flex items-center gap-1.5 text-xs">
              <button onClick={onBack} className="font-medium text-[#3159DB] hover:underline">
                Hasil Sesi
              </button>
              <span>&gt;</span>
              <span className="text-slate-600">{sesi.kode}</span>
            </span>
          )
        }
        title="Hasil Sesi Skrining"
        subtitle="Laporan detail performa & indikasi awal siswa hasil skrining."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {bisaAkhiri && (
              <button
                onClick={() => void bukaKonfirmasi(sesi.jumlah_belum_selesai)}
                disabled={ending}
                className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
              >
                {ending ? "Mengakhiri..." : "Akhiri Sesi"}
              </button>
            )}
            <ExportButton busy={exporting && selected.size === 0} onClick={() => exportCsv(sesi.kode)} />
          </div>
        }
      />

      {confirmEnd !== null && (
        <ConfirmDialog
          {...konfirmasiAkhiriSesi(confirmEnd, `Sesi ${sesi.kode} milik sekolah ini akan diakhiri dan tidak dapat dibuka kembali.`)}
          confirmLabel="Tetap Akhiri Sesi"
          cancelLabel="Kembali"
          onCancel={() => setConfirmEnd(null)}
          onConfirm={() => {
            setConfirmEnd(null);
            void akhiri();
          }}
        />
      )}

      {exportError && <ErrorBanner message={exportError} className="mt-4" />}

      <div className="mt-6">
        <InfoStrip
          uppercase
          items={[
            { label: "Nama Sesi", value: sesi.nama },
            { label: "Kode Sesi", value: <span className="text-[#3159DB]">{sesi.kode}</span> },
            { label: "Tanggal Sesi", value: formatTanggalPanjang(tanggalSesi(sesi.tanggal_pelaksanaan)) },
            { label: "Total Peserta", value: `${sesi.jumlah_peserta} Siswa` },
          ]}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <LevelCard
          title="Level 1 : Skrining Awal"
          value={sesi.jumlah_level1_selesai}
          caption="Jumlah murid yang menyelesaikan Level 1"
          dot="bg-emerald-500"
          tone="text-emerald-600"
        />
        <LevelCard
          title="Level 2 : Penelusuran Lanjutan"
          value={sesi.jumlah_lanjut_level2}
          caption="Murid yang melanjutkan ke Level 2 berdasarkan aturan instrumen"
          dot="bg-orange-500"
          tone="text-orange-600"
        />
      </div>

      <Card className="mt-4 p-3 sm:p-5">
        {selected.size > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
            <span className="text-sm font-semibold text-slate-900">{selected.size} siswa dipilih</span>
            <div className="flex gap-2">
              <button
                onClick={() => setSelected(new Map())}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Batal
              </button>
              <ExportButton primary busy={exporting} onClick={() => exportCsv(sesi.kode)} />
            </div>
          </div>
        ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
          <h2 className="text-sm font-bold text-slate-900">Detail Hasil Tiap Siswa</h2>
          <div className="flex flex-wrap items-center gap-2">
            <SmallSelect
              value={tahap}
              onChange={(e) => {
                setTahap(e.target.value as Tahap | "");
                setPage(1);
              }}
              aria-label="Filter tahap skrining"
            >
              <option value="">Semua Tahap Skrining</option>
              {(Object.keys(TAHAP_LABEL) as Tahap[]).map((t) => (
                <option key={t} value={t}>
                  {TAHAP_LABEL[t]}
                </option>
              ))}
            </SmallSelect>
            <SmallSelect
              value={kelasId}
              onChange={(e) => {
                setKelasId(e.target.value ? Number(e.target.value) : "");
                setPage(1);
              }}
              aria-label="Filter kelas"
            >
              <option value="">Semua Kelas</option>
              {(kelasReq.data ?? []).map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </SmallSelect>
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
        )}
        {hasilReq.error ? (
          <ErrorBanner message={hasilReq.error} onRetry={hasilReq.reload} />
        ) : (
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(r) => String(r.id)}
            empty={hasilReq.loading ? "Memuat hasil..." : "Tidak ada siswa yang cocok."}
          />
        )}
        <Pagination {...serverPager(hasilReq.data?.pagination, rows.length)} unit="data" onChange={setPage} />
      </Card>
    </>
  );
}

function LevelCard({ title, value, caption, dot, tone }: { title: string; value: number; caption: string; dot: string; tone: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-slate-600">{title}</span>
        <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${dot}`} />
      </div>
      <p className={`mt-2 text-3xl font-bold ${tone}`}>{value}</p>
      <p className="mt-2 text-xs text-slate-500">{caption}</p>
    </Card>
  );
}
