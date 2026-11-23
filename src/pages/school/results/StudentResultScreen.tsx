import { useEffect, useState } from "react";
import InfoStrip from "../../../components/school/InfoStrip";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { Card } from "../../../components/ui/Form";
import { InfoIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import { errorMessage } from "../../../lib/api";
import { formatTanggalPanjang, formatWaktu } from "../../../lib/school";
import {
  HUBUNGAN_LABEL,
  TINJAUAN_LABEL,
  fetchHasil,
  saveTinjauan,
  type HasilDetail,
  type Tinjauan,
  type TinjauanStatus,
} from "../../../lib/schoolApi";
import { useApi } from "../../../lib/useApi";
import { ExportButton, downloadRows } from "./SessionResultScreen";

interface Props {
  token: string;
  hasilId: number;
  onBackToList: () => void;
  onBack: () => void;
}

const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"];
const romawi = (n: number) => ROMAWI[n - 1] ?? String(n);

export default function StudentResultScreen({ token, hasilId, onBackToList, onBack }: Props) {
  const { data: h, error, reload } = useApi((signal) => fetchHasil(token, hasilId, signal), [token, hasilId]);

  if (!h) {
    return error ? <ErrorBanner message={error} onRetry={reload} /> : <p className="text-sm text-slate-500">Memuat hasil...</p>;
  }

  const level2 = h.hasil_tes.filter((t) => t.level === 2);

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
      [],
      ["Instrumen Level 2", "Skor", "Kategori"],
      ...d.hasil_tes
        .filter((t) => t.level === 2)
        .map((t) => [t.nama, t.selesai ? `${t.total_skor}/${t.skor_maksimal}` : "Belum diisi", t.kategori_hasil ?? ""]),
      [],
      ["Tinjauan", TINJAUAN_LABEL[d.tinjauan.status], d.tinjauan.catatan ?? ""],
    ]);
  }

  return (
    <>
      <PageHeader
        breadcrumb={
          <>
            <button onClick={onBackToList} className="hover:text-slate-600">Hasil Sesi</button>
            <span className="mx-1.5">&gt;</span>
            <button onClick={onBack} className="hover:text-slate-600">{h.sesi.kode}</button>
            <span className="mx-1.5">&gt;</span>
            <span>{h.siswa.nama}</span>
          </>
        }
        title="Hasil Skrining Detail"
        action={<ExportButton onClick={() => exportCsv(h)} />}
      />

      <div className="mt-10">
        <InfoStrip
          items={[
            { label: "Nama Siswa", value: h.siswa.nama },
            { label: "Kelas", value: h.siswa.kelas.nama },
            { label: "Kode Sesi", value: h.sesi.kode },
            { label: "Tanggal Sesi", value: formatTanggalPanjang(h.sesi.waktu_mulai) },
            {
              label: `Diisi oleh (${HUBUNGAN_LABEL[h.responden.hubungan] ?? h.responden.hubungan})`,
              value: `${h.responden.nama} · ${h.responden.nomor_hp}`,
            },
          ]}
        />
      </div>

      {!h.selesai && (
        <p className="mt-6 rounded-lg bg-orange-50 px-4 py-3 text-sm text-orange-800">
          Orang tua/wali belum menyelesaikan seluruh bagian skrining. Hasil di bawah dapat bertambah setelah pengisian selesai.
        </p>
      )}

      <Card className="mt-10 p-4 sm:p-7">
        <h2 className="text-xl font-bold text-slate-900">Hasil Skrining</h2>
        <p className="mt-1 text-slate-400">
          Ringkasan hasil setiap tahap skrining dan area yang memerlukan perhatian lebih lanjut, sesuai dengan aturan instrumen
        </p>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <h3 className="font-semibold text-slate-900">Level 1: Skrining Awal</h3>
          <p className="mt-1 text-slate-400">Skor tertinggi pada butir setiap domain dibandingkan dengan ambang tindak lanjut</p>
          {h.hasil_kategori.length === 0 ? (
            <p className="mt-5 text-sm text-slate-400">Skrining awal belum dikirim.</p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left">
                <thead>
                  <tr className="bg-slate-200/60 text-slate-700">
                    <th className="rounded-l-lg px-5 py-3.5 font-semibold">Domain</th>
                    <th className="px-5 py-3.5 font-semibold">Nama Domain</th>
                    <th className="px-5 py-3.5 font-semibold">Skor Tertinggi</th>
                    <th className="rounded-r-lg px-5 py-3.5 font-semibold">Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {h.hasil_kategori.map((k) => (
                    <tr key={k.kategori_asesmen_id} className="border-b border-slate-200 align-top last:border-0">
                      <td className="px-5 py-4 text-slate-600">{romawi(k.urutan)}</td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{k.nama}</p>
                        {k.terindikasi && k.rekomendasi && <p className="mt-1 text-sm text-slate-500">{k.rekomendasi}</p>}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {k.skor_tertinggi}
                        <span className="text-sm text-slate-400"> (ambang {k.ambang_batas})</span>
                      </td>
                      <td className={`px-5 py-4 font-semibold ${k.terindikasi ? "text-brand-500" : "text-emerald-600"}`}>
                        {k.terindikasi ? "Perlu Tindak Lanjut" : "Tidak Perlu Tindak Lanjut"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <h3 className="font-semibold text-slate-900">Level 2: Penelusuran Lanjutan</h3>
          {level2.length === 0 ? (
            <p className="mt-1 text-slate-400">
              Tidak ada domain dengan instrumen Level 2 yang memenuhi ambang, sehingga siswa tidak melanjutkan ke Level 2.
            </p>
          ) : (
            <>
              <p className="mt-1 text-slate-400">Instrumen lanjutan yang diisi orang tua/wali untuk domain yang memenuhi ambang</p>
              <ul className="mt-5 grid gap-4 md:grid-cols-3">
                {level2.map((t) => (
                  <li key={t.tes_skrining_id} className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="font-semibold text-slate-900">{t.nama}</p>
                    {t.selesai ? (
                      <>
                        <p className="mt-4 text-3xl font-bold text-orange-700">
                          {t.total_skor}
                          <span className="text-base font-medium text-slate-400"> / {t.skor_maksimal}</span>
                        </p>
                        {t.kategori_hasil && <p className="mt-1 text-sm font-medium text-slate-700">{t.kategori_hasil}</p>}
                        {t.rekomendasi_hasil && <p className="mt-2 text-sm text-slate-500">{t.rekomendasi_hasil}</p>}
                      </>
                    ) : (
                      <p className="mt-4 text-sm text-slate-400">Belum diisi</p>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <div className="mt-6 flex gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
          <InfoIcon className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
          <p>
            <strong>Penting:</strong> hasil skrining ini bukan diagnosis. Domain yang memerlukan tindak lanjut perlu
            ditelusuri lebih lanjut oleh tenaga profesional yang kompeten.
          </p>
        </div>
      </Card>

      <TinjauanCard token={token} hasil={h} />
    </>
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
      const t = await saveTinjauan(token, hasil.id, { status, catatan: catatan.trim() });
      setSaved(t);
      setMessage({ ok: true, text: "Tinjauan tersimpan." });
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="mt-8 p-4 sm:p-7">
      <h2 className="text-xl font-bold text-slate-900">Tinjauan Sekolah</h2>
      <p className="mt-1 text-slate-400">Catat tindak lanjut sekolah atas hasil skrining ini. Hanya terlihat oleh pihak sekolah.</p>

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
                  status === s ? "border-brand-500 bg-brand-50 text-brand-600" : "border-slate-200 text-slate-600 hover:bg-slate-50"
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
            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          />
          <div className="flex flex-wrap items-center justify-end gap-3">
            {saved.updated_at && <span className="mr-auto text-xs text-slate-400">Terakhir diperbarui {formatWaktu(saved.updated_at)}</span>}
            {message && <span className={`text-sm ${message.ok ? "text-emerald-600" : "text-red-600"}`}>{message.text}</span>}
            <button
              type="submit"
              disabled={!dirty || saving}
              className="rounded-lg bg-brand-500 px-6 py-2.5 font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {saving ? "Menyimpan..." : "Simpan Tinjauan"}
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}
