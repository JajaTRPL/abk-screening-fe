import { CardHeading, ReadonlyField, SessionActions, SessionCard } from "../../components/layout/SessionShell";
import { JENIS_KELAMIN, type Child } from "../../lib/session";

interface Props {
  child: Child;
  onBack: () => void;
  onConfirm: () => void;
}

export default function ChildConfirmScreen({ child, onBack, onConfirm }: Props) {
  return (
    <SessionCard>
      <CardHeading
        title="Konfirmasi Data Anak"
        description="Pastikan anak yang dipilih sudah sesuai sebelum melanjutkan pengisian skrining"
      />
      <div className="mt-8 space-y-6">
        <ReadonlyField label="Nama Lengkap" value={child.nama} />
        <ReadonlyField label="NISN" value={child.nisn} />
        <ReadonlyField label="Kelas" value={child.kelas} />
        <ReadonlyField label="Jenis Kelamin" value={JENIS_KELAMIN[child.jenisKelamin]} />
      </div>
      <SessionActions onBack={onBack} onSubmit={onConfirm} submitLabel="Ya, Data Sudah Benar" />
    </SessionCard>
  );
}
