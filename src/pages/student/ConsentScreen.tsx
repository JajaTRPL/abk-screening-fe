import { useState } from "react";
import { CardHeading, SessionActions, SessionCard } from "../../components/layout/SessionShell";

interface Props {
  error: string | null;
  onBack: () => void;
  onAgree: () => void;
}

const SECTIONS: { title: string; body: React.ReactNode }[] = [
  {
    title: "1. Tujuan Skrining",
    body: (
      <p>
        Skrining ini bertujuan untuk membantu mengidentifikasi area perkembangan, perilaku, atau fungsi anak yang
        mungkin membutuhkan perhatian lebih lanjut. Hasilnya akan membantu sekolah memahami kebutuhan anak dan
        menentukan langkah tindak lanjut yang sesuai berdasarkan instrumen yang digunakan.
      </p>
    ),
  },
  {
    title: "2. Batasan Hasil Skrining",
    body: (
      <p>
        Skrining merupakan proses penjaringan awal dan{" "}
        <strong className="font-semibold text-slate-700">bukan pemeriksaan untuk menetapkan diagnosis</strong>. Hasil
        skrining tidak secara otomatis menunjukkan bahwa anak memiliki kondisi atau gangguan tertentu. Jika diperlukan,
        tindak lanjut dapat berupa pengumpulan informasi tambahan atau evaluasi oleh tenaga profesional yang kompeten.
      </p>
    ),
  },
  {
    title: "3. Penggunaan Data",
    body: (
      <>
        <p>
          Dalam proses skrining, sistem dapat mengumpulkan data identitas anak, informasi orang tua/wali, jawaban
          skrining, serta hasil pengolahan jawaban sesuai pedoman instrumen yang digunakan.
        </p>
        <p className="mt-4">Data tersebut digunakan untuk:</p>
        <ul className="mt-1 list-disc space-y-1 pl-6">
          <li>Melaksanakan dan mengelola proses skrining;</li>
          <li>Menyusun hasil skrining bagi pihak sekolah;</li>
          <li>Menentukan instrumen tindak lanjut yang perlu diisi;</li>
          <li>Menghubungi orang tua/wali terkait tindak lanjut skrining.</li>
        </ul>
      </>
    ),
  },
  {
    title: "4. Kerahasiaan Data",
    body: (
      <p>
        Data hanya dapat diakses oleh pihak sekolah dan petugas yang berwenang. Data tidak akan dibagikan kepada pihak
        lain tanpa persetujuan orang tua/wali, kecuali diwajibkan oleh ketentuan peraturan perundang-undangan.
      </p>
    ),
  },
  {
    title: "5. Pengisian oleh Orang Tua/Wali",
    body: (
      <p>
        Skrining diisi oleh orang tua/wali yang mengenal keseharian anak. Jawablah setiap pertanyaan dengan jujur
        sesuai kondisi anak yang sebenarnya. Tidak ada jawaban benar atau salah, dan Anda dapat meninjau kembali
        jawaban sebelum mengirimkannya.
      </p>
    ),
  },
  {
    title: "6. Hak Orang Tua/Wali",
    body: (
      <p>
        Orang tua/wali berhak menanyakan tujuan, proses, dan hasil skrining kepada pihak sekolah, serta mengajukan
        perbaikan data apabila terdapat kekeliruan.
      </p>
    ),
  },
];

export default function ConsentScreen({ error, onBack, onAgree }: Props) {
  const [agreed, setAgreed] = useState(false);

  return (
    <SessionCard className="max-w-4xl">
      <CardHeading
        title="Informasi dan Persetujuan Skrining"
        description="Sebelum memulai skrining, mohon baca informasi berikut untuk memahami tujuan, penggunaan data, dan proses tindak lanjut skrining anak."
      />

      <div className="mt-8 max-h-[400px] space-y-6 overflow-y-auto pr-4 leading-relaxed text-slate-500" tabIndex={0}>
        {SECTIONS.map((s) => (
          <section key={s.title}>
            <h2 className="font-semibold text-slate-600">{s.title}</h2>
            <div className="mt-2">{s.body}</div>
          </section>
        ))}
      </div>

      <label className="mt-8 flex cursor-pointer items-start gap-3 text-slate-700">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-slate-900"
        />
        Saya telah membaca dan memahami informasi serta persetujuan skrining di atas.
      </label>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <SessionActions onBack={onBack} disabled={!agreed} onSubmit={onAgree} submitLabel="Setuju dan Lanjutkan" />
    </SessionCard>
  );
}
