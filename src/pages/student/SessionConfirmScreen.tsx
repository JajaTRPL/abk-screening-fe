import { CardHeading, ReadonlyField, SessionActions, SessionCard } from "../../components/layout/SessionShell";
import type { SesiPublik } from "../../lib/publicApi";
import { formatTanggalPanjang, tanggalSesi } from "../../lib/school";

interface Props {
  sesi: SesiPublik;
  onBack: () => void;
  onConfirm: () => void;
}

export default function SessionConfirmScreen({ sesi, onBack, onConfirm }: Props) {
  return (
    <SessionCard>
      <CardHeading
        title="Konfirmasi Sesi"
        description="Pastikan informasi sesi berikut sesuai dengan informasi yang diberikan oleh pihak sekolah"
      />
      <div className="mt-8 space-y-6">
        <ReadonlyField label="Nama Sekolah" value={sesi.sekolah.nama} />
        <ReadonlyField label="NPSN" value={sesi.sekolah.npsn} />
        <ReadonlyField label="Nama Sesi" value={sesi.nama} />
        <ReadonlyField label="Tanggal Sesi" value={formatTanggalPanjang(tanggalSesi(sesi.tanggal_pelaksanaan))} />
      </div>
      <SessionActions onBack={onBack} onSubmit={onConfirm} submitLabel="Ya, Data Sudah Benar" />
    </SessionCard>
  );
}
