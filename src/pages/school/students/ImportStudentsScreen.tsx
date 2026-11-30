import { useRef, useState } from "react";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { ArrowLeftIcon, CheckCircleIcon, FolderIcon, InfoIcon, UsersIcon, WarningIcon } from "../../../components/ui/Icons";
import Modal from "../../../components/ui/Modal";
import PageHeader from "../../../components/ui/PageHeader";
import { errorMessage } from "../../../lib/api";
import { TEMPLATE_CONTOH, TEMPLATE_HEADER, ringkasanKelas, tingkatDari, validasiImport, type ImportRow } from "../../../lib/importSiswa";
import { JENIS_KELAMIN, createKelas, createSiswa, fetchAllSiswa, fetchKelas, tahunAjaranSekarang } from "../../../lib/schoolApi";
import { readXlsx, writeXlsx } from "../../../lib/xlsx";

interface Props {
  token: string;
  backLabel: string;
  /** Nama sekolah untuk teks konfirmasi dan hasil, mis. "SDN Sukamaju 01". */
  schoolName?: string;
  onBack: () => void;
  /** Selesai impor; kembali ke Kelola Siswa. */
  onDone: () => void;
}

type Step = "upload" | "validate" | "result";

interface ImportResult {
  ditambahkan: number;
  kelasBaru: string[];
  gagal: { nama: string; alasan: string }[];
  dilewati: ImportRow[];
  perKelas: { nama: string; jumlah: number }[];
  namaFile: string;
  /** Jumlah siswa dan kelas sekolah setelah impor; null bila gagal dimuat. */
  total: { siswa: number; kelas: number } | null;
}

/** "A, B, dan C" */
const daftar = (xs: string[]) =>
  xs.length <= 2 ? xs.join(" dan ") : `${xs.slice(0, -1).join(", ")}, dan ${xs[xs.length - 1]}`;

const btnPrimary =
  "rounded-lg bg-[#3159DB] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:opacity-60";
const btnSecondary = "rounded-lg border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50";

/** CSV sederhana dengan dukungan tanda kutip; pemisah koma, titik koma, atau tab. */
function parseCsv(text: string): string[][] {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const sep = [";", "\t", ","].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) rows.push([...row, cell]);
  return rows;
}

async function bacaFile(file: File): Promise<string[][]> {
  if (/\.xlsx$/i.test(file.name)) return readXlsx(await file.arrayBuffer());
  if (/\.(csv|txt)$/i.test(file.name)) return parseCsv((await file.text()).replace(/^﻿/, ""));
  throw new Error("Format file tidak didukung. Gunakan file Excel (.xlsx) atau CSV.");
}

function unduhTemplate() {
  const blob = writeXlsx([TEMPLATE_HEADER, ...TEMPLATE_CONTOH], "Data Siswa", [28, 16, 10, 16, 16]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "template-data-siswa.xlsx";
  a.click();
  URL.revokeObjectURL(url);
}

export default function ImportStudentsScreen({ token, backLabel, schoolName, onBack, onDone }: Props) {
  const sekolah = schoolName || "sekolah";
  const [step, setStep] = useState<Step>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  async function lanjutValidasi() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const [raw, kelas, siswa] = await Promise.all([bacaFile(file), fetchKelas(token), fetchAllSiswa(token)]);
      const hasil = validasiImport(raw, kelas, new Set(siswa.map((s) => s.nisn)));
      if (hasil.length === 0) throw new Error("File tidak berisi data siswa. Isi data mulai baris setelah judul kolom.");
      setRows(hasil);
      setStep("validate");
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function jalankanImpor() {
    setConfirm(false);
    setBusy(true);
    setError(null);
    const valid = rows.filter((r) => r.masalah.length === 0);
    const kelasIds = new Map<string, number>();
    const kelasBaru: string[] = [];
    const gagal: ImportResult["gagal"] = [];
    const perKelas = new Map<string, number>();
    const ta = tahunAjaranSekarang();

    for (const r of valid) {
      try {
        let kelasId = r.kelasId ?? kelasIds.get(r.kelasKey);
        if (Number.isNaN(kelasId)) throw new Error(`Kelas ${r.kelasKey} gagal dibuat.`);
        if (kelasId === undefined || kelasId === null) {
          const k = await createKelas(token, { nama: r.kelasKey, tingkat: tingkatDari(r.kelasKey) ?? 1, tahun_ajaran: ta });
          kelasId = k.data.id;
          kelasIds.set(r.kelasKey, kelasId);
          kelasBaru.push(r.kelasKey);
        }
        await createSiswa(token, {
          nama: r.nama,
          nisn: r.nisn,
          kelas_id: kelasId,
          jenis_kelamin: r.jenisKelamin!,
          tanggal_lahir: r.tanggalLahir!,
        });
        perKelas.set(r.kelasNama, (perKelas.get(r.kelasNama) ?? 0) + 1);
      } catch (err) {
        gagal.push({ nama: r.nama, alasan: errorMessage(err) });
        // Kelas baru yang gagal dibuat ditandai agar baris lain di kelas itu tidak mencoba membuatnya berulang kali.
        if (!r.kelasId && !kelasIds.has(r.kelasKey)) kelasIds.set(r.kelasKey, NaN);
      }
    }

    // Total sesudah impor untuk ringkasan; kegagalan memuat tidak menggagalkan hasil impor.
    const total = await fetchKelas(token)
      .then((ks) => ({ siswa: ks.reduce((n, k) => n + k.jumlah_siswa, 0), kelas: ks.length }))
      .catch(() => null);

    setResult({
      namaFile: file?.name ?? "file",
      total,
      ditambahkan: valid.length - gagal.length,
      kelasBaru,
      gagal,
      dilewati: rows.filter((r) => r.masalah.length > 0),
      perKelas: [...perKelas.entries()].map(([nama, jumlah]) => ({ nama, jumlah })).sort((a, b) => a.nama.localeCompare(b.nama, "id", { numeric: true })),
    });
    setBusy(false);
    setStep("result");
    window.scrollTo({ top: 0 });
  }

  if (step === "result" && result) return <ResultStep result={result} sekolah={sekolah} onDone={onDone} />;

  if (step === "validate") {
    const valid = rows.filter((r) => r.masalah.length === 0);
    const bermasalah = rows.length - valid.length;
    const kelasBaru = ringkasanKelas(rows).filter((k) => k.baru);
    return (
      <>
        <BackLink label="Kembali ke Unggah File" onClick={() => setStep("upload")} />
        <PageHeader title="Validasi dan Pratinjau Data" subtitle="Periksa data siswa sebelum melanjutkan impor. Data belum disimpan." />

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <MiniStat value={rows.length} label="Total Baris Data" tone="text-[#3159DB]" icon={<FolderIcon className="h-5 w-5" />} />
          <MiniStat value={valid.length} label="Data Valid" tone="text-emerald-600" icon={<CheckCircleIcon className="h-5 w-5" />} />
          <MiniStat value={bermasalah} label="Data Bermasalah" tone="text-orange-600" icon={<WarningIcon className="h-5 w-5" />} />
        </div>

        {kelasBaru.length > 0 && (
          <Note className="mt-4">
            {kelasBaru.length} kelas baru ({kelasBaru.map((k) => k.nama).join(", ")}) akan dibuat hanya setelah konfirmasi impor (tahun ajaran{" "}
            {tahunAjaranSekarang()}). Pastikan penulisan kelas sudah benar agar tidak terbentuk kelas ganda.
          </Note>
        )}

        <Card className="mt-4 p-3 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-3">
            <h2 className="text-sm font-bold text-slate-900">Pratinjau Data Siswa</h2>
            <span className="text-xs text-slate-400">Menampilkan seluruh {rows.length} baris data</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead>
                <tr className="bg-slate-50 text-xs text-slate-600">
                  {["Baris", "Nama Lengkap", "NISN", "Kelas", "Jenis Kelamin", "Status Validasi"].map((h, i, a) => (
                    <th key={h} className={`px-3 py-2.5 font-medium ${i === 0 ? "rounded-l-lg" : ""} ${i === a.length - 1 ? "rounded-r-lg" : ""}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.baris} className="border-b border-slate-100 align-top last:border-0">
                    <td className="px-3 py-3 text-slate-400">{r.baris}</td>
                    <td className="px-3 py-3 font-semibold text-slate-900">{r.nama || "—"}</td>
                    <td className="px-3 py-3 text-slate-600">{r.nisn || "—"}</td>
                    <td className="px-3 py-3 text-slate-600">{r.kelasNama || "—"}</td>
                    <td className="px-3 py-3 text-slate-600">{r.jenisKelamin ? JENIS_KELAMIN[r.jenisKelamin] : r.jenisKelaminTeks || "—"}</td>
                    <td className="px-3 py-3">
                      {r.masalah.length === 0 ? (
                        <>
                          <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">● Valid</span>
                          {r.kelasBaru && <p className="mt-1 text-[11px] text-slate-400">Kelas baru</p>}
                        </>
                      ) : (
                        <>
                          <span className="inline-block rounded-md bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700">● Bermasalah</span>
                          {r.masalah.map((m) => (
                            <p key={m} className="mt-1 text-[11px] text-orange-700">
                              {m}
                            </p>
                          ))}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {bermasalah > 0 && (
          <div className="mt-4 flex gap-2.5 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-xs text-orange-800">
            <WarningIcon className="mt-px h-4 w-4 shrink-0" />
            <p>
              {valid.length > 0
                ? `Hanya ${valid.length} data valid yang akan diimpor; ${bermasalah} baris bermasalah tidak akan disimpan. Pilih Lanjutkan untuk mengimpor data valid, atau perbaiki file lalu unggah ulang.`
                : "Tidak ada data valid untuk diimpor. Perbaiki file lalu unggah ulang."}
            </p>
          </div>
        )}
        {error && <ErrorBanner message={error} className="mt-4" />}

        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={() => setStep("upload")} className={btnSecondary}>
            Perbaiki dan Unggah Ulang
          </button>
          <button onClick={() => setConfirm(true)} disabled={valid.length === 0 || busy} className={btnPrimary}>
            {busy ? "Mengimpor..." : "Lanjutkan"}
          </button>
        </div>

        {confirm && (
          <Modal
            title="Konfirmasi impor siswa?"
            description={`${valid.length} siswa akan diimpor ke ${sekolah}${
              kelasBaru.length ? ` dan ${kelasBaru.length} kelas baru (${kelasBaru.map((k) => k.nama).join(", ")}) akan dibuat` : ""
            }.${bermasalah ? ` ${bermasalah} baris bermasalah tidak akan diimpor.` : ""}`}
            onClose={() => setConfirm(false)}
            size="sm"
          >
            <ul className="space-y-1.5 text-xs">
              {ringkasanKelas(rows).map((k) => (
                <li key={k.nama} className="flex justify-between gap-3">
                  <span className="font-semibold text-slate-900">Kelas {k.nama}</span>
                  <span className="text-slate-500">
                    +{k.jumlah} siswa · {k.baru ? "Kelas baru" : "Kelas yang sudah ada"}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-500">Data siswa dan kelas baru hanya disimpan setelah Anda menekan Konfirmasi Impor.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={() => setConfirm(false)} className="rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
                Kembali
              </button>
              <button onClick={() => void jalankanImpor()} className="rounded-lg bg-[#3159DB] py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8]">
                Konfirmasi Impor
              </button>
            </div>
          </Modal>
        )}
      </>
    );
  }

  return (
    <UploadStep
      file={file}
      busy={busy}
      error={error}
      backLabel={backLabel}
      onBack={onBack}
      onFile={(f) => {
        setFile(f);
        setError(null);
      }}
      onNext={() => void lanjutValidasi()}
    />
  );
}

function UploadStep({
  file,
  busy,
  error,
  backLabel,
  onBack,
  onFile,
  onNext,
}: {
  file: File | null;
  busy: boolean;
  error: string | null;
  backLabel: string;
  onBack: () => void;
  onFile: (f: File) => void;
  onNext: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  return (
    <>
      <BackLink label={backLabel} onClick={onBack} />
      <PageHeader title="Impor Data Siswa" subtitle="Tambahkan banyak siswa sekaligus menggunakan file Excel." />

      <Card className="mt-6 max-w-2xl p-5 sm:p-6">
        <h2 className="text-sm font-bold text-slate-900">{file ? "Unggah File" : "Siapkan File Excel"}</h2>
        <p className="mt-1 text-xs text-slate-500">Wajib menggunakan template Excel yang disediakan agar format data sesuai.</p>
        <button onClick={unduhTemplate} className="mt-3 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
          Unduh Template Excel
        </button>
        <p className="mt-3 text-xs text-slate-600">Kolom wajib: Nama Lengkap, NISN, Kelas, Jenis Kelamin, Tanggal Lahir.</p>
        <p className="mt-1 text-[11px] text-slate-400">
          NISN 10 digit termasuk nol di awal (contoh 0061234567). Jenis kelamin: Laki-laki atau Perempuan. Tanggal lahir: YYYY-MM-DD atau DD/MM/YYYY.
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files[0];
            if (f) onFile(f);
          }}
          className={`mt-4 flex flex-col items-center rounded-xl border border-dashed px-4 py-8 text-center transition ${
            drag ? "border-[#3159DB] bg-[#EAF0FE]" : "border-slate-200 bg-slate-50"
          }`}
        >
          <FolderIcon className="h-6 w-6 text-[#3159DB]" />
          {file ? (
            <>
              <p className="mt-2 text-sm font-semibold text-slate-900">{file.name}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
              <button onClick={() => input.current?.click()} className="mt-3 rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Ganti File
              </button>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm font-semibold text-slate-900">Unggah file Excel sesuai template</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Format .xlsx atau .csv, atau seret file ke sini</p>
              <button onClick={() => input.current?.click()} className="mt-3 rounded-lg bg-[#3159DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2849b8]">
                Pilih File Excel
              </button>
            </>
          )}
          <input
            ref={input}
            type="file"
            accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = "";
            }}
          />
        </div>

        <Note className="mt-4">
          Siswa dikelompokkan mengikuti kolom Kelas pada file. Kelas yang belum ada akan dibuat otomatis setelah konfirmasi impor, jadi tidak perlu
          membuat kelas terlebih dahulu.
        </Note>
        {file && <p className="mt-3 text-xs text-slate-500">File telah dipilih. Tekan Lanjutkan untuk memeriksa data; belum ada siswa atau kelas yang disimpan.</p>}
        {error && <ErrorBanner message={error} className="mt-4" />}
      </Card>

      <div className="mt-6 flex gap-3">
        <button onClick={onBack} className={btnSecondary}>
          Kembali
        </button>
        {file && (
          <button onClick={onNext} disabled={busy} className={btnPrimary}>
            {busy ? "Memeriksa..." : "Lanjutkan"}
          </button>
        )}
      </div>
    </>
  );
}

function ResultStep({ result, sekolah, onDone }: { result: ImportResult; sekolah: string; onDone: () => void }) {
  const { ditambahkan, kelasBaru, gagal, dilewati, perKelas, namaFile, total } = result;
  const sukses = ditambahkan > 0;
  const tidakDisimpan = dilewati.length + gagal.length;
  return (
    <>
      <PageHeader title="Hasil Impor Data Siswa" subtitle={`Impor data ${namaFile} ke ${sekolah} telah selesai.`} />

      <Card className="mt-6 p-5">
        <span
          className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${
            sukses ? (gagal.length ? "bg-orange-50 text-orange-700" : "bg-emerald-50 text-emerald-700") : "bg-red-50 text-red-700"
          }`}
        >
          {/* Baris bermasalah sudah dikecualikan sejak validasi, jadi impor tetap "berhasil" bila semua data valid tersimpan. */}
          ● {sukses ? (gagal.length ? "Impor Sebagian Berhasil" : "Impor Berhasil") : "Impor Gagal"}
        </span>
        <h2 className="mt-3 text-base font-bold text-slate-900">{ditambahkan} siswa berhasil ditambahkan</h2>
        {perKelas.length > 0 && (
          <p className="mt-1 text-xs text-slate-500">
            Data telah disimpan sesuai kelas pada file: {daftar(perKelas.map((k) => `${k.nama} +${k.jumlah} siswa`))}.
          </p>
        )}
      </Card>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MiniStat value={ditambahkan} label="Siswa berhasil ditambahkan" tone="text-emerald-600" icon={<UsersIcon className="h-5 w-5" />} />
        <MiniStat value={kelasBaru.length} label="Kelas baru dibuat" caption={kelasBaru.join(", ") || undefined} tone="text-emerald-600" icon={<FolderIcon className="h-5 w-5" />} />
        <MiniStat value={gagal.length} label="Gagal saat impor" tone={gagal.length ? "text-red-600" : "text-emerald-600"} icon={<CheckCircleIcon className="h-5 w-5" />} />
        <MiniStat value={dilewati.length} label="Baris bermasalah tidak diimpor" tone="text-orange-600" icon={<WarningIcon className="h-5 w-5" />} />
      </div>

      {tidakDisimpan > 0 && (
        <Card className="mt-4 p-5">
          <span className="inline-block rounded-md bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700">● {tidakDisimpan} Baris Tidak Disimpan</span>
          <div className="mt-3 flex gap-2.5 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-xs text-orange-800">
            <WarningIcon className="mt-px h-4 w-4 shrink-0" />
            <p>Baris berikut tidak disimpan. Perbaiki datanya di file Excel, lalu unggah ulang file yang hanya berisi baris tersebut agar tidak terjadi NISN ganda.</p>
          </div>
          <ul className="mt-3 space-y-1 text-xs text-slate-600">
            {dilewati.map((r) => (
              <li key={`l${r.baris}`}>
                <span className="font-semibold text-slate-800">Baris {r.baris}{r.nama ? ` (${r.nama})` : ""}:</span> {r.masalah.join("; ")}
              </li>
            ))}
            {gagal.map((g, i) => (
              <li key={`g${i}`}>
                <span className="font-semibold text-slate-800">{g.nama}:</span> {g.alasan}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {total && (
        <p className="mt-4 text-xs text-slate-400">
          Total setelah impor: {total.siswa} siswa di {total.kelas} kelas.
          {tidakDisimpan > 0 ? " Tidak ada data bermasalah yang disimpan." : ""}
        </p>
      )}

      <button onClick={onDone} className={`mt-6 ${btnPrimary}`}>
        Kembali ke Kelola Siswa
      </button>
    </>
  );
}

function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeftIcon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

function Note({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex gap-2.5 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs text-slate-600 ${className}`}>
      <InfoIcon className="mt-px h-4 w-4 shrink-0 text-slate-400" />
      <p>{children}</p>
    </div>
  );
}

function MiniStat({ value, label, caption, tone, icon }: { value: number; label: string; caption?: string; tone: string; icon: React.ReactNode }) {
  return (
    <Card className="p-4">
      <div className={`flex items-start justify-between ${tone}`}>
        <span className="text-3xl font-bold">{value}</span>
        {icon}
      </div>
      <p className="mt-2 text-xs font-medium text-slate-700">{label}</p>
      {caption && <p className="mt-0.5 text-[11px] text-slate-400">{caption}</p>}
    </Card>
  );
}
