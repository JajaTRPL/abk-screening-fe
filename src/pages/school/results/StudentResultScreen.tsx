import { useEffect, useState } from "react";
import ExportButton from "../../../components/school/ExportButton";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { CheckCircleIcon, ChevronRightIcon, CopyIcon, InfoIcon, WarningIcon } from "../../../components/ui/Icons";
import { errorMessage } from "../../../lib/api";
import { notifyCorner as toast } from "../../../lib/notify";
import { downloadRows } from "../../../lib/exportCsv";
import { formatTanggalPanjang, formatWaktu, tanggalSesi } from "../../../lib/school";
import {
  HUBUNGAN_LABEL,
  TINJAUAN_LABEL,
  fetchHasil,
  isReadOnly,
  saveTinjauan,
  type HasilDetail,
  type SchoolAuth,
  type Tinjauan,
  type TinjauanStatus,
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
      return [["Total Skor Mentah", angka(tes.total_skor)], ["Skor Prorata", angka(tes.skor_prorata)], kategori];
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

  const arti = [
    ...terindikasi.map((k) => k.deskripsi && `${k.nama}: ${k.deskripsi}`),
    ...level2.map((t) => t.deskripsi_hasil && `${t.nama}: ${t.deskripsi_hasil}`),
  ].filter((x): x is string => !!x);
  const rekomendasi = [
    ...terindikasi.map((k) => k.rekomendasi),
    ...level2.map((t) => t.rekomendasi_hasil),
  ].filter((x): x is string => !!x);

  const artiCard = (
    <Card className="mt-4 p-4 sm:p-5">
      <h2 className="text-sm font-bold text-slate-900">Apa arti dari hasil ini?</h2>
      <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">
        <p>
          Hasil skrining ini adalah gambaran awal berdasarkan jawaban orang tua/wali, bukan diagnosis. Domain dengan keterangan
          "Perlu Tindak Lanjut" menunjukkan area yang sebaiknya diamati lebih lanjut di sekolah maupun di rumah.
        </p>
        {arti.map((a) => (
          <p key={a}>{a}</p>
        ))}
      </div>
    </Card>
  );
  const rekomendasiCard = (
    <Card className="mt-4 p-4 sm:p-5">
      <h2 className="text-sm font-bold text-slate-900">Rekomendasi Langkah Selanjutnya</h2>
      {rekomendasi.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">Lanjutkan pemantauan rutin perkembangan siswa di kelas.</p>
      ) : (
        <ol className="mt-3 space-y-2">
          {rekomendasi.map((r, i) => (
            <li key={r} className="flex gap-2.5 text-xs text-slate-600">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#EAF0FE] text-[11px] font-bold text-[#3159DB]">
                {i + 1}
              </span>
              <span className="pt-0.5">{r}</span>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-4 flex gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
        <InfoIcon className="mt-px h-4 w-4 shrink-0 text-slate-400" />
        <p>
          <strong>Penting:</strong> hasil skrining ini bukan diagnosis. Domain yang memerlukan tindak lanjut perlu ditelusuri
          lebih lanjut oleh tenaga profesional yang kompeten.
        </p>
      </div>
    </Card>
  );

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
      [],
      ["Tinjauan", TINJAUAN_LABEL[d.tinjauan.status], d.tinjauan.catatan ?? ""],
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
          <ExportButton onClick={() => exportCsv(h)} />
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
            <ExportButton onClick={() => exportCsv(h)} />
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

        <Section title="Level 1: Skrining Awal" subtitle="Ringkasan skor tertinggi setiap domain dan keterangan apakah domain tersebut perlu ditindaklanjuti.">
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
        </Section>

        {level1Done && level2All.length === 0 && h.selesai && (
          <Section
            title="Level 2: Penelusuran Lanjutan"
            subtitle="Tidak ada domain dengan instrumen Level 2 yang memenuhi ambang, sehingga siswa tidak melanjutkan ke Level 2."
          />
        )}
        {level2.map((t) => (
          <Level2Section key={t.tes_skrining_id} tes={t} />
        ))}
        {level2Pending.map((t) => (
          <Section key={t.tes_skrining_id} title={`Level 2: ${t.nama}`} subtitle="Instrumen lanjutan ini sedang dikerjakan. Hasil akan tampil setelah selesai." />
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

      {h.selesai && artiCard}
      <ResponderCard hasil={h} />

      {h.selesai && rekomendasiCard}

      {h.selesai &&
        (typeof token === "string" && !isReadOnly(token) ? (
          <TinjauanCard token={token} hasil={h} />
        ) : (
          <TinjauanSummary tinjauan={h.tinjauan} />
        ))}
    </>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle: string; children?: React.ReactNode }) {
  return (
    <section className="mt-4 rounded-xl border border-slate-100 bg-slate-50/60 p-3 sm:p-4">
      <h3 className="text-xs font-bold text-slate-900">{title}</h3>
      <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
      {children && <div className="mt-3">{children}</div>}
    </section>
  );
}

function Level2Section({ tes }: { tes: HasilTes }) {
  const jawaban = tes.jawaban ?? [];
  const ringkasan = ringkasanSkor(tes);
  return (
    <Section title={`Level 2: ${tes.nama}`} subtitle="Instrumen lanjutan yang diisi orang tua/wali untuk domain yang memenuhi ambang.">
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
            <tfoot className="bg-slate-200/50">
              {ringkasan.map(([label, value]) => (
                <tr key={label}>
                  <td colSpan={3} className="px-4 py-2 text-right text-xs font-semibold text-slate-700">
                    {label}
                  </td>
                  <td className="px-4 py-2 text-xs font-bold text-slate-900">{value}</td>
                </tr>
              ))}
            </tfoot>
          </table>
        </div>
      )}
    </Section>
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

function TinjauanCard({ token, hasil }: { token: string; hasil: HasilDetail }) {
  const [saved, setSaved] = useState<Tinjauan>(hasil.tinjauan);
  const [status, setStatus] = useState<TinjauanStatus>(hasil.tinjauan.status);
  const [catatan, setCatatan] = useState(hasil.tinjauan.catatan ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setSaved(hasil.tinjauan);
    setStatus(hasil.tinjauan.status);
    setCatatan(hasil.tinjauan.catatan ?? "");
  }, [hasil]);

  const dirty = status !== saved.status || catatan.trim() !== (saved.catatan ?? "");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await saveTinjauan(token, hasil.id, { status, catatan: catatan.trim() });
      setSaved(res.data);
      setMessage({ ok: true, text: res.message });
      toast.success(res.message);
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
      toast.error("Tinjauan gagal disimpan", errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="mt-4 p-4 sm:p-5">
      <h2 className="text-sm font-bold text-slate-900">Tinjauan Sekolah</h2>
      <p className="mt-0.5 text-xs text-slate-400">Catat tindak lanjut sekolah atas hasil skrining ini. Hanya terlihat oleh pihak sekolah.</p>

      {!hasil.selesai ? (
        <p className="mt-5 text-sm text-slate-500">Tinjauan dapat diisi setelah orang tua/wali menyelesaikan seluruh skrining.</p>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-4">
          <fieldset className="flex flex-wrap gap-3">
            <legend className="sr-only">Status tinjauan</legend>
            {(Object.keys(TINJAUAN_LABEL) as TinjauanStatus[]).map((s) => (
              <label
                key={s}
                className={`cursor-pointer rounded-lg border px-4 py-2 text-sm font-medium transition ${
                  status === s ? "border-[#3159DB] bg-[#EAF0FE] text-[#3159DB]" : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <input type="radio" name="tinjauan" value={s} checked={status === s} onChange={() => setStatus(s)} className="sr-only" />
                {TINJAUAN_LABEL[s]}
              </label>
            ))}
          </fieldset>
          <textarea
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            maxLength={2000}
            rows={4}
            placeholder="Catatan tindak lanjut (opsional), mis. sudah dikomunikasikan dengan orang tua, dirujuk ke psikolog."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          />
          <div className="flex flex-wrap items-center justify-end gap-3">
            {saved.updated_at && <span className="mr-auto text-xs text-slate-400">Terakhir diperbarui {formatWaktu(saved.updated_at)}</span>}
            {message && <span className={`text-sm ${message.ok ? "text-emerald-600" : "text-red-600"}`}>{message.text}</span>}
            <button
              type="submit"
              disabled={!dirty || saving}
              className="rounded-lg bg-[#3159DB] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#2849b8] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {saving ? "Menyimpan..." : "Simpan Tinjauan"}
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}

/** Tinjauan sekolah dalam mode baca-saja (super admin). */
function TinjauanSummary({ tinjauan }: { tinjauan: Tinjauan }) {
  return (
    <Card className="mt-4 p-4 sm:p-5">
      <h2 className="text-sm font-bold text-slate-900">Tinjauan Sekolah</h2>
      <p className="mt-2 text-sm text-slate-700">
        Status: <span className="font-semibold">{TINJAUAN_LABEL[tinjauan.status]}</span>
        {tinjauan.updated_at && <span className="text-xs text-slate-400"> · diperbarui {formatWaktu(tinjauan.updated_at)}</span>}
      </p>
      {tinjauan.catatan && <p className="mt-1 whitespace-pre-line text-xs text-slate-500">{tinjauan.catatan}</p>}
    </Card>
  );
}
