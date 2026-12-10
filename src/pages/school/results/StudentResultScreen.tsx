import { useState } from "react";
import ExportButton from "../../../components/school/ExportButton";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { CheckCircleIcon, ChevronDownIcon, ChevronRightIcon, CopyIcon, InfoIcon, WarningIcon } from "../../../components/ui/Icons";
import { notifyCorner as toast } from "../../../lib/notify";
import { downloadRows } from "../../../lib/exportCsv";
import { eksporHasilPdf } from "../../../lib/exportPdf";
import { errorMessage } from "../../../lib/api";
import { formatTanggalPanjang, tanggalSesi } from "../../../lib/school";
import {
  HUBUNGAN_LABEL,
  fetchHasil,
  type HasilDetail,
  type SchoolAuth,
} from "../../../lib/schoolApi";
import { useApi } from "../../../lib/useApi";

interface Props {
  token: SchoolAuth;
  hasilId: number;
  /** Ganti jejak navigasi bawaan, mis. untuk super admin. */
  breadcrumb?: (h: HasilDetail) => React.ReactNode;
  /** Tanpa judul halaman; tombol ekspor pindah ke kartu info (dibuka dari detail sesi). */
  compact?: boolean;
  onBackToList: () => void;
  onBack: () => void;
}

type HasilTes = HasilDetail["hasil_tes"][number];

const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"];
const romawi = (n: number) => ROMAWI[n - 1] ?? String(n);

/** Teks cadangan bila kategori hasil belum diisi super admin (sesuai desain). */
const ARTI_DEFAULT =
  "Hasil skrining menunjukkan adanya indikator pada aspek yang telah mencapai ambang batas untuk memerlukan skrining lanjutan. Hasil ini mengindikasikan perlunya perhatian lebih lanjut terhadap kondisi anak, tetapi belum dapat digunakan untuk memastikan adanya gangguan atau kondisi tertentu.";
const REKOMENDASI_DEFAULT =
  "Orang tua/wali dan pihak sekolah disarankan untuk melakukan pengamatan lebih lanjut terhadap kondisi dan perilaku anak serta memberikan dukungan sesuai kebutuhannya. Pertimbangkan untuk berkonsultasi dengan psikolog atau tenaga profesional yang sesuai agar anak dapat memperoleh pemeriksaan dan pendampingan lebih lanjut.";
const ARTI_TIDAK_PERLU = "Tidak ditemukan indikator yang mencapai ambang batas untuk skrining lanjutan. Hasil ini bukan diagnosis.";
const SUB_LEVEL = "Ringkasan hasil setiap tahap skrining dan area yang memerlukan perhatian lebih lanjut, sesuai dengan aturan instrumen.";

const th = "px-4 py-2.5 text-xs font-semibold text-slate-600";
const td = "px-4 py-3 text-[13px]";

/** Teks jawaban dengan skor tertinggi per domain di instrumen Level 1, mis. "Ringan". */
function labelSkorTertinggi(level1: HasilTes | undefined) {
  const map = new Map<number, { skor: number; jawaban: string }>();
  for (const j of level1?.jawaban ?? []) {
    const cur = map.get(j.kategori_asesmen_id);
    const skor = j.skor ?? 0;
    if (!cur || skor > cur.skor) map.set(j.kategori_asesmen_id, { skor, jawaban: j.jawaban });
  }
  return map;
}

/** Baris ringkasan skor instrumen Level 2 sesuai metode skoring dari backend. */
function ringkasanSkor(tes: HasilTes): [string, string | number][] {
  if (!tes.selesai) return [["Total Skor Mentah", "Belum diisi"]];
  const angka = (n: number | null, digit = 0) => (n === null ? "–" : digit ? n.toFixed(digit) : n);
  const kategori: [string, string | number] = ["Kategori Hasil", tes.kategori_hasil ?? "–"];
  switch (tes.metode_skoring) {
    case "rata_rata":
      return [["Total Skor Mentah", angka(tes.total_skor)], ["Rata-Rata", angka(tes.rata_rata, 2)], kategori];
    case "prorata":
      return [["Total Skor Mentah", angka(tes.total_skor)], ["Total Skor Mentah yang Diperkirakan (Prorata)", angka(tes.skor_prorata)], kategori];
    case "t_score":
      return [["Raw Score", angka(tes.total_skor)], ["T-Score", angka(tes.t_score, 1)], kategori];
    case "per_item":
      return [["Metode Penilaian", "Dinilai per item (tanpa kategori instrumen)"]];
    default: {
      const total = tes.skor_maksimal ? `${angka(tes.total_skor)}/${tes.skor_maksimal}` : angka(tes.total_skor);
      return [["Total Skor Mentah", total], kategori];
    }
  }
}

export default function StudentResultScreen({ token, hasilId, onBackToList, onBack, breadcrumb, compact }: Props) {
  const { data: h, error, reload } = useApi((signal) => fetchHasil(token, hasilId, signal), [token, hasilId]);
  const [exporting, setExporting] = useState(false);

  if (!h) {
    return error ? <ErrorBanner message={error} onRetry={reload} /> : <p className="text-sm text-slate-500">Memuat hasil...</p>;
  }

  const level1 = h.hasil_tes.find((t) => t.level === 1);
  const level2All = h.hasil_tes.filter((t) => t.level === 2);
  // Selama pengisian berjalan, hanya bagian yang sudah selesai yang ditampilkan.
  const level2 = level2All.filter((t) => t.selesai);
  const level2Pending = level2All.filter((t) => !t.selesai);
  const level1Done = h.hasil_kategori.length > 0;
  const skorLabel = labelSkorTertinggi(level1);
  const terindikasi = h.hasil_kategori.filter((k) => k.terindikasi);
  // Ditentukan backend (perlu_tindak_lanjut); hitung dari domain terindikasi hanya bila backend tidak mengirimnya.
  const perluTindakLanjut = h.perlu_tindak_lanjut ?? terindikasi.length > 0;

  // Teks Level 1 dari backend (teks_level_1, Fagan); teks cadangan hanya bila backend tidak mengirimnya.
  const artiL1 = h.teks_level_1?.arti ?? (perluTindakLanjut ? ARTI_DEFAULT : ARTI_TIDAK_PERLU);
  const rekomendasiL1 = h.teks_level_1 ? h.teks_level_1.rekomendasi : perluTindakLanjut ? REKOMENDASI_DEFAULT : null;

  /** Akun sekolah: PDF laporan dari backend. Super admin (baca-saja): CSV di browser. */
  async function ekspor(d: HasilDetail) {
    if (typeof token !== "string") return exportCsv(d);
    setExporting(true);
    try {
      await eksporHasilPdf(token, hasilId, d.sesi.kode, d.siswa.nama);
    } catch (err) {
      toast.error("Ekspor hasil gagal", errorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  function exportCsv(d: HasilDetail) {
    downloadRows(`hasil-${d.sesi.kode}-${d.siswa.nama.replace(/\s+/g, "-").toLowerCase()}.csv`, [
      ["Domain", "Nama Domain", "Skor Tertinggi", "Ambang", "Keterangan"],
      ...d.hasil_kategori.map((k) => [
        romawi(k.urutan),
        k.nama,
        k.skor_tertinggi,
        k.ambang_batas,
        k.terindikasi ? "Perlu Tindak Lanjut" : "Tidak Perlu Tindak Lanjut",
      ]),
      ...d.hasil_tes
        .filter((t) => t.level === 2)
        .flatMap((t) => [
          [],
          [t.nama],
          ["No", "Pertanyaan", "Jawaban", "Skor"],
          ...(t.jawaban ?? []).map((j) => [j.nomor_urut, j.pertanyaan, j.jawaban, j.skor ?? ""]),
          ...ringkasanSkor(t).map(([label, nilai]) => ["", label, "", nilai]),
        ]),
    ]);
  }

  return (
    <>
      {breadcrumb ? (
        breadcrumb(h)
      ) : (
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
          <button onClick={onBackToList} className="font-medium text-[#3159DB] hover:underline">
            Hasil Sesi
          </button>
          <ChevronRightIcon className="h-3 w-3" />
          <button onClick={onBack} className="font-medium text-[#3159DB] hover:underline">
            {h.sesi.kode}
          </button>
          <ChevronRightIcon className="h-3 w-3" />
          <span className="text-slate-600">{h.siswa.nama}</span>
        </nav>
      )}

      {!compact && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-[28px]">Hasil Skrining Detail</h1>
          <ExportButton busy={exporting} label={typeof token === "string" ? "Ekspor PDF" : "Ekspor Hasil"} onClick={() => void ekspor(h)} />
        </div>
      )}

      <Card className="mt-4 flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          {[
            ["Nama Siswa", h.siswa.nama],
            ["Kelas", h.siswa.kelas.nama],
            ["Kode Sesi", h.sesi.kode],
            ["Tanggal Tes", formatTanggalPanjang(tanggalSesi(h.sesi.tanggal_pelaksanaan))],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[11px] text-slate-400">{label}</dt>
              <dd className="mt-0.5 truncate text-sm font-bold text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
        {compact && (
          <div className="shrink-0">
            <ExportButton busy={exporting} label={typeof token === "string" ? "Ekspor PDF" : "Ekspor Hasil"} onClick={() => void ekspor(h)} />
          </div>
        )}
      </Card>

      {!h.selesai && (
        <div className="mt-4 flex gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3.5">
          <InfoIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#3159DB]" />
          <div>
            <p className="text-sm font-semibold text-[#3159DB]">Skrining belum selesai</p>
            <p className="mt-0.5 text-xs text-slate-600">
              Orang tua/wali masih mengerjakan skrining. Hanya bagian yang sudah selesai yang ditampilkan; hasil lengkap,
              kesimpulan, dan rekomendasi akan muncul setelah seluruh bagian selesai.
            </p>
          </div>
        </div>
      )}

      <Card className="mt-4 p-4 sm:p-5">
        <h2 className="text-sm font-bold text-slate-900">Hasil Skrining</h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Ringkasan hasil setiap tahap skrining dan area yang memerlukan perhatian lebih lanjut, sesuai dengan aturan instrumen.
        </p>

        <Accordion
          title="Level 1: Skrining Awal"
          subtitle={SUB_LEVEL}
          defaultOpen
        >
          {!level1Done ? (
            <p className="text-sm text-slate-400">Skrining awal sedang dikerjakan. Hasil akan tampil setelah selesai.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="bg-slate-200/60">
                    <th className={`${th} rounded-l-lg`}>Domain</th>
                    <th className={th}>Nama Domain</th>
                    <th className={th}>Skor Domain Tertinggi</th>
                    <th className={`${th} rounded-r-lg`}>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {h.hasil_kategori.map((k) => (
                    <tr key={k.kategori_asesmen_id} className="border-b border-slate-200/70 last:border-0">
                      <td className={`${td} text-slate-500`}>{romawi(k.urutan)}</td>
                      <td className={`${td} font-semibold text-slate-900`}>{k.nama}</td>
                      <td className={`${td} text-slate-600`} title={`Skor ${k.skor_tertinggi}, ambang ${k.ambang_batas}`}>
                        {skorLabel.get(k.kategori_asesmen_id)?.jawaban ?? k.skor_tertinggi}
                      </td>
                      <td className={`${td} font-semibold ${k.terindikasi ? "text-[#3159DB]" : "text-emerald-600"}`}>
                        {k.terindikasi ? "Perlu Tindak Lanjut" : "Tidak Perlu Tindak Lanjut"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {level1Done && (
            <>
              <InfoBlock title="Apa arti dari hasil ini?">
                <p>{artiL1}</p>
                {!rekomendasiL1 && <PentingNote />}
              </InfoBlock>
              {rekomendasiL1 && (
                <InfoBlock title="Rekomendasi Langkah Selanjutnya">
                  <p>{rekomendasiL1}</p>
                  <PentingNote />
                </InfoBlock>
              )}
            </>
          )}
        </Accordion>

        {level1Done && level2All.length === 0 && h.selesai && (
          <Accordion
            title="Level 2: Penelusuran Lanjutan"
            subtitle="Tidak ada domain dengan instrumen Level 2 yang memenuhi ambang, sehingga siswa tidak melanjutkan ke Level 2."
          />
        )}
        {level2.map((t) => (
          <Level2Section key={t.tes_skrining_id} tes={t} />
        ))}
        {level2Pending.map((t) => (
          <Accordion key={t.tes_skrining_id} title={`Level 2: ${t.nama}`} subtitle="Instrumen lanjutan ini sedang dikerjakan. Hasil akan tampil setelah selesai." />
        ))}
      </Card>

      {h.selesai && level1Done && (
        <div
          className={`mt-4 flex gap-3 rounded-2xl border px-4 py-3.5 ${
            perluTindakLanjut ? "border-orange-200 bg-orange-50" : "border-emerald-200 bg-emerald-50"
          }`}
        >
          {perluTindakLanjut ? (
            <WarningIcon className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
          ) : (
            <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          )}
          <div>
            <p className={`text-sm font-semibold ${perluTindakLanjut ? "text-orange-700" : "text-emerald-700"}`}>
              {perluTindakLanjut ? "Perlu Tindak Lanjut Lebih Lanjut" : "Tidak Perlu Tindak Lanjut"}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {h.kesimpulan ??
                (perluTindakLanjut
                  ? `Terdapat ${terindikasi.length} domain yang memenuhi ambang: ${terindikasi.map((k) => k.nama).join(", ")}.`
                  : "Tidak ada domain yang memenuhi ambang tindak lanjut.")}
            </p>
          </div>
        </div>
      )}

      <ResponderCard hasil={h} />
    </>
  );
}

/** Panel per level yang bisa dibuka-tutup; tanpa isi = hanya judul & keterangan. */
function Accordion({ title, subtitle, defaultOpen = false, children }: { title: string; subtitle: string; defaultOpen?: boolean; children?: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  const bisaBuka = !!children;
  return (
    <section className="mt-4 rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => bisaBuka && setOpen((v) => !v)}
        aria-expanded={bisaBuka ? open : undefined}
        className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left ${bisaBuka ? "" : "cursor-default"}`}
      >
        <span className="min-w-0">
          <span className="block text-xs font-bold text-slate-900">{title}</span>
          <span className="mt-0.5 block text-xs text-slate-400">{subtitle}</span>
        </span>
        {bisaBuka && <ChevronDownIcon className={`h-4 w-4 shrink-0 text-slate-600 transition ${open ? "rotate-180" : ""}`} />}
      </button>
      {bisaBuka && open && <div className="px-4 pb-4">{children}</div>}
    </section>
  );
}

function InfoBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 rounded-xl border border-slate-200 p-4">
      <h4 className="text-sm font-bold text-slate-900">{title}</h4>
      <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">{children}</div>
    </div>
  );
}

function PentingNote() {
  return (
    <div className="mt-3 flex gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
      <InfoIcon className="mt-px h-4 w-4 shrink-0 text-slate-500" />
      <p>
        <strong>Penting:</strong> Hasil skrining murni ini bersifat preventif dan edukatif. Diagnosis formal medis atau psikologis hanya sah apabila
        diterbitkan oleh dokter spesialis anak, psikolog klinis, atau lembaga medis berwenang.
      </p>
    </div>
  );
}

function Level2Section({ tes }: { tes: HasilTes }) {
  const jawaban = tes.jawaban ?? [];
  const ringkasan = ringkasanSkor(tes);
  return (
    <Accordion title={`Level 2: ${tes.nama}`} subtitle={SUB_LEVEL}>
      {!tes.selesai && jawaban.length === 0 ? (
        <p className="text-sm text-slate-400">Belum diisi.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="bg-slate-200/60">
                <th className={`${th} w-14 rounded-l-lg`}>No</th>
                <th className={th}>Pertanyaan</th>
                <th className={th}>Jawaban</th>
                <th className={`${th} w-20 rounded-r-lg`}>Skor</th>
              </tr>
            </thead>
            <tbody>
              {jawaban.map((j) => (
                <tr key={j.pertanyaan_id} className="border-b border-slate-200/70">
                  <td className={`${td} text-slate-500`}>{j.nomor_urut}</td>
                  <td className={`${td} font-medium text-slate-900`}>{j.pertanyaan}</td>
                  <td className={`${td} text-slate-600`}>{j.jawaban}</td>
                  <td className={`${td} font-semibold text-slate-900`}>{j.skor ?? "–"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-200/60">
              {ringkasan.map(([label, value], i) => {
                const pad = `${i === 0 ? "pt-4" : "pt-2.5"} ${i === ringkasan.length - 1 ? "pb-4" : "pb-2.5"}`;
                return (
                <tr key={label}>
                  <td colSpan={3} className={`px-4 text-right text-xs font-semibold text-slate-700 ${pad}`}>
                    {label}:
                  </td>
                  <td className={`px-4 text-xs font-bold text-slate-900 ${pad}`}>{value}</td>
                </tr>
                );
              })}
            </tfoot>
          </table>
        </div>
      )}
      {tes.selesai && (
        <>
          <InfoBlock title="Apa arti dari hasil ini?">
            <p>{tes.deskripsi_hasil?.trim() || ARTI_DEFAULT}</p>
          </InfoBlock>
          <InfoBlock title="Rekomendasi Langkah Selanjutnya">
            <p>{tes.rekomendasi_hasil?.trim() || REKOMENDASI_DEFAULT}</p>
            <PentingNote />
          </InfoBlock>
        </>
      )}
    </Accordion>
  );
}

function ResponderCard({ hasil }: { hasil: HasilDetail }) {
  const [copied, setCopied] = useState(false);
  const { nama, hubungan, nomor_hp, nomor_wa } = hasil.responden;
  // Nomor WA dari backend (Fagan); cadangan bila kosong: ubah awalan 0 menjadi 62.
  const wa = nomor_wa || nomor_hp.replace(/\D/g, "").replace(/^0/, "62");

  async function copy() {
    try {
      await navigator.clipboard.writeText(nomor_hp);
      setCopied(true);
      toast.success("Nomor telepon berhasil disalin");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard bisa ditolak browser; nomor tetap terlihat.
      toast.error("Nomor telepon gagal disalin", "Salin nomor secara manual dari layar.");
    }
  }

  return (
    <Card className="mt-4 p-4 sm:p-5">
      <h2 className="text-sm font-bold text-slate-900">Informasi Orang Tua/Wali</h2>
      <dl className="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-slate-400">Nama Orang Tua/Wali</dt>
          <dd className="mt-0.5 text-sm font-semibold text-slate-900">{nama}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-400">Hubungan dengan Anak</dt>
          <dd className="mt-0.5 text-sm font-semibold text-slate-900">{HUBUNGAN_LABEL[hubungan] ?? hubungan}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-400">No. Telepon/WhatsApp</dt>
          <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            {wa ? (
              <a
                href={`https://wa.me/${wa}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Buka chat WhatsApp"
                className="text-[#3159DB] hover:underline"
              >
                {nomor_hp}
              </a>
            ) : (
              nomor_hp
            )}
            <button onClick={copy} aria-label="Salin nomor" title={copied ? "Tersalin!" : "Salin nomor"} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
              <CopyIcon className="h-3.5 w-3.5" />
            </button>
            {copied && <span className="text-xs font-normal text-emerald-600">Tersalin</span>}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
