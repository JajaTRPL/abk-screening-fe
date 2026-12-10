import { CardHeading, ReadonlyField, SessionActions, SessionCard } from "../../components/layout/SessionShell";
import type { KonfirmasiAnak } from "../../lib/publicApi";

interface Props {
  anak: KonfirmasiAnak;
  onBack: () => void;
  onConfirm: () => void;
}

/** NISN dan tanggal lahir sengaja tidak ditampilkan; backend hanya membuka nama, kelas, dan jenis kelamin di rute publik. */
export default function ChildConfirmScreen({ anak, onBack, onConfirm }: Props) {
  const selesai = anak.status_percobaan === "selesai";
  return (
    <SessionCard>
      <CardHeading
        title="Konfirmasi Data Anak"
        description="Pastikan anak yang dipilih sudah sesuai sebelum melanjutkan pengisian skrining"
      />
      <div className="mt-6 space-y-4">
        <ReadonlyField label="Nama Lengkap" value={anak.nama} />
        <ReadonlyField label="Kelas" value={anak.kelas} />
        {anak.jenis_kelamin && <ReadonlyField label="Jenis Kelamin" value={anak.jenis_kelamin === "P" ? "Perempuan" : "Laki-laki"} />}
      </div>
      {selesai && (
        <p className="mt-5 rounded-lg bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          Skrining untuk anak ini pada sesi ini sudah selesai diisi. Hubungi pihak sekolah bila ada kekeliruan.
        </p>
      )}
      {anak.status_percobaan === "sedang_berjalan" && (
        <p className="mt-5 rounded-lg bg-brand-50 px-4 py-3 text-xs text-brand-700">
          Pengisian untuk anak ini sudah pernah dimulai. Anda akan melanjutkan dari jawaban yang tersimpan.
        </p>
      )}
      <SessionActions onBack={onBack} onSubmit={onConfirm} disabled={selesai} submitLabel="Ya, Data Sudah Benar" />
    </SessionCard>
  );
}
