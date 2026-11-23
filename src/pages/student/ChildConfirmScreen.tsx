import { CardHeading, ReadonlyField, SessionActions, SessionCard } from "../../components/layout/SessionShell";
import type { KonfirmasiAnak } from "../../lib/publicApi";

interface Props {
  anak: KonfirmasiAnak;
  onBack: () => void;
  onConfirm: () => void;
}

/** NISN dan jenis kelamin sengaja tidak ditampilkan; backend hanya membuka nama dan kelas di rute publik. */
export default function ChildConfirmScreen({ anak, onBack, onConfirm }: Props) {
  const selesai = anak.status_percobaan === "selesai";
  return (
    <SessionCard>
      <CardHeading
        title="Konfirmasi Data Anak"
        description="Pastikan anak yang dipilih sudah sesuai sebelum melanjutkan pengisian skrining"
      />
      <div className="mt-8 space-y-6">
        <ReadonlyField label="Nama Lengkap" value={anak.nama} />
        <ReadonlyField label="Kelas" value={anak.kelas} />
      </div>
      {selesai && (
        <p className="mt-6 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Skrining untuk anak ini pada sesi ini sudah selesai diisi. Hubungi pihak sekolah bila ada kekeliruan.
        </p>
      )}
      {anak.status_percobaan === "sedang_berjalan" && (
        <p className="mt-6 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-700">
          Pengisian untuk anak ini sudah pernah dimulai. Anda akan melanjutkan dari jawaban yang tersimpan.
        </p>
      )}
      <SessionActions onBack={onBack} onSubmit={onConfirm} disabled={selesai} submitLabel="Ya, Data Sudah Benar" />
    </SessionCard>
  );
}
