import InfoStrip from "../../../components/school/InfoStrip";
import { Card } from "../../../components/ui/Form";
import { InfoIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import { assignedInstruments, scoreInstrument, scoreLevel1 } from "../../../lib/dsm";
import { HUBUNGAN, formatTanggalPanjang } from "../../../lib/session";
import { useStore } from "../../../store/context";
import { ExportButton, downloadRows } from "./SessionResultScreen";

interface Props {
  sessionId: string;
  studentId: string;
  onBackToList: () => void;
  onBack: () => void;
}

export default function StudentResultScreen({ sessionId, studentId, onBackToList, onBack }: Props) {
  const { sessions } = useStore();
  const session = sessions.find((s) => s.id === sessionId);
  const student = session?.students.find((s) => s.id === studentId);
  if (!session || !student) return <p className="text-sm text-slate-500">Hasil tidak ditemukan.</p>;

  const level1 = scoreLevel1(student.answers);
  const instruments = assignedInstruments(student.answers);
  const level2 = instruments.map((ins) => ({
    ins,
    score: student.followUp?.[ins.id] ? scoreInstrument(ins.id, student.followUp[ins.id]) : null,
  }));

  function exportCsv() {
    downloadRows(`hasil-${session!.kode}-${student!.nama.replace(/\s+/g, "-").toLowerCase()}.csv`, [
      ["Domain", "Nama Domain", "Skor Domain Tertinggi", "Keterangan"],
      ...level1.map((r) => [r.domain.roman, r.domain.nama, r.tertinggi, r.perluTindakLanjut ? "Perlu Tindak Lanjut" : "Tidak Perlu Tindak Lanjut"]),
      [],
      ["Instrumen Level 2", "Area", "Skor", "Rata-rata"],
      ...level2.map(({ ins, score }) => [ins.nama, ins.deskripsi, score ? `${score.total}/${score.max}` : "Belum diisi", score?.label ?? ""]),
    ]);
  }

  return (
    <>
      <PageHeader
        breadcrumb={
          <>
            <button onClick={onBackToList} className="hover:text-slate-600">Hasil Sesi</button>
            <span className="mx-1.5">&gt;</span>
            <button onClick={onBack} className="hover:text-slate-600">{session.kode}</button>
            <span className="mx-1.5">&gt;</span>
            <span>{student.nama}</span>
          </>
        }
        title="Hasil Skrining Detail"
        action={<ExportButton onClick={exportCsv} />}
      />

      <div className="mt-10">
        <InfoStrip
          items={[
            { label: "Nama Siswa", value: student.nama },
            { label: "Kelas", value: student.kelas },
            { label: "Kode Sesi", value: session.kode },
            { label: "Tanggal Sesi", value: formatTanggalPanjang(session.tanggal) },
            ...(student.wali
              ? [{ label: `Diisi oleh (${HUBUNGAN[student.wali.hubungan]})`, value: student.wali.nama }]
              : []),
          ]}
        />
      </div>

      <Card className="mt-10 p-4 sm:p-7">
        <h2 className="text-xl font-bold text-slate-900">Hasil Skrining</h2>
        <p className="mt-1 text-slate-400">
          Ringkasan hasil setiap tahap skrining dan area yang memerlukan perhatian lebih lanjut, sesuai dengan aturan instrumen
        </p>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <h3 className="font-semibold text-slate-900">Level 1: Skrining Awal</h3>
          <p className="mt-1 text-slate-400">Skor tertinggi pada butir setiap domain dibandingkan dengan ambang tindak lanjut DSM-5-TR</p>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="bg-slate-200/60 text-slate-700">
                  <th className="rounded-l-lg px-5 py-3.5 font-semibold">Domain</th>
                  <th className="px-5 py-3.5 font-semibold">Nama Domain</th>
                  <th className="px-5 py-3.5 font-semibold">Skor Domain Tertinggi</th>
                  <th className="rounded-r-lg px-5 py-3.5 font-semibold">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {level1.map((r) => (
                  <tr key={r.domain.roman} className="border-b border-slate-200 last:border-0">
                    <td className="px-5 py-4 text-slate-600">{r.domain.roman}</td>
                    <td className="px-5 py-4 font-semibold text-slate-900">{r.domain.nama}</td>
                    <td className="px-5 py-4 text-slate-700">{r.tertinggi}</td>
                    <td className={`px-5 py-4 font-semibold ${r.perluTindakLanjut ? "text-brand-500" : "text-emerald-600"}`}>
                      {r.perluTindakLanjut ? "Perlu Tindak Lanjut" : "Tidak Perlu Tindak Lanjut"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
                {level2.map(({ ins, score }) => (
                  <li key={ins.id} className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="font-semibold text-slate-900">{ins.nama}</p>
                    <p className="text-sm text-slate-500">{ins.deskripsi}</p>
                    {score ? (
                      <>
                        <p className="mt-4 text-3xl font-bold text-orange-700">
                          {score.total}
                          <span className="text-base font-medium text-slate-400"> / {score.max}</span>
                        </p>
                        <p className="mt-1 text-sm text-slate-600">Rata-rata: {score.label}</p>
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
    </>
  );
}
