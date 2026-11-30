import { useEffect } from "react";
import InfoStrip from "../../../components/school/InfoStrip";
import DataTable, { LinkButton, type Column } from "../../../components/ui/DataTable";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { ArrowLeftIcon, CheckCircleIcon, ClockIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import { formatTanggalPanjang } from "../../../lib/school";
import { JENIS_KELAMIN, fetchSiswaDetail, type RiwayatSkrining, type SiswaDto } from "../../../lib/schoolApi";
import { notifyCorner as toast } from "../../../lib/notify";
import { useApi } from "../../../lib/useApi";

interface Props {
  token: string;
  siswaId: number;
  backLabel: string;
  /** Pesan sukses, mis. setelah data siswa diubah. */
  notice?: string;
  onBack: () => void;
  onEdit: (siswa: SiswaDto) => void;
  onViewResult: (sessionId: number, hasilId: number) => void;
}

export default function StudentDetailScreen({ token, siswaId, notice, backLabel, onBack, onEdit, onViewResult }: Props) {
  const { data: s, error, reload } = useApi((signal) => fetchSiswaDetail(token, siswaId, signal), [token, siswaId]);

  // Pesan sukses dari halaman sebelumnya (mis. data siswa diubah) tampil sebagai toast.
  useEffect(() => {
    if (notice) toast.success(notice);
  }, [notice]);

  const back = (
    <button onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeftIcon className="h-3.5 w-3.5" />
      {backLabel}
    </button>
  );

  if (!s) {
    return (
      <>
        {back}
        {error ? <ErrorBanner message={error} onRetry={reload} /> : <p className="text-sm text-slate-500">Memuat data siswa...</p>}
      </>
    );
  }

  const riwayat = s.riwayat_skrining ?? [];
  const columns: Column<RiwayatSkrining>[] = [
    {
      key: "sesi",
      header: "Nama Tes Skrining",
      card: "title",
      cell: (r) => (
        <span>
          <span className="block font-semibold text-slate-900">{r.sesi.nama}</span>
          <span className="block text-xs font-normal text-slate-400">Kode Sesi: {r.sesi.kode}</span>
        </span>
      ),
    },
    {
      key: "tanggal",
      header: "Tanggal Pengerjaan",
      cell: (r) => <span className="whitespace-nowrap text-slate-600">{formatTanggalPanjang(r.waktu_selesai ?? r.waktu_mulai)}</span>,
    },
    {
      key: "status",
      header: "Status Pengerjaan",
      card: "badge",
      cell: (r) =>
        r.selesai ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
            <CheckCircleIcon className="h-3.5 w-3.5" />
            Selesai
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700">
            <ClockIcon className="h-3.5 w-3.5" />
            Belum Selesai
          </span>
        ),
    },
    {
      key: "aksi",
      header: "Aksi",
      card: "actions",
      className: "text-right whitespace-nowrap",
      cell: (r) => <LinkButton onClick={() => onViewResult(r.sesi.id, r.hasil_id)}>Lihat Hasil</LinkButton>,
    },
  ];

  return (
    <>
      {back}
      <PageHeader
        title="Detail Siswa"
        subtitle="Data siswa dan riwayat pengerjaan skrining."
        action={
          <button onClick={() => onEdit(s)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            Edit Data
          </button>
        }
      />

      <div className="mt-6">
        <InfoStrip
          items={[
            { label: "Nama Lengkap", value: s.nama },
            { label: "NISN", value: s.nisn },
            { label: "Kelas", value: s.kelas.nama },
            { label: "Jenis Kelamin", value: JENIS_KELAMIN[s.jenis_kelamin] },
            { label: "Tanggal Lahir", value: formatTanggalPanjang(s.tanggal_lahir) },
          ]}
        />
      </div>

      <Card className="mt-4 p-3 sm:p-5">
        <h2 className="px-1 pb-4 text-sm font-bold text-slate-900">Riwayat Skrining</h2>
        <DataTable rows={riwayat} columns={columns} rowKey={(r) => String(r.hasil_id)} empty="Siswa ini belum pernah mengikuti skrining." />
        {riwayat.length > 0 && <p className="px-1 pt-3 text-xs text-slate-400">Detail hasil dan rekomendasi bisa dilihat di menu Hasil Skrining.</p>}
      </Card>
    </>
  );
}
