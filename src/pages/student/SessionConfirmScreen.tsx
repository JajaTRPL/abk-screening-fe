import { CardHeading, ReadonlyField, SessionActions, SessionCard } from "../../components/layout/SessionShell";
import type { ScreeningSession } from "../../lib/session";
import { useStore } from "../../store/context";

interface Props {
  session: ScreeningSession;
  onBack: () => void;
  onConfirm: () => void;
}

export default function SessionConfirmScreen({ session, onBack, onConfirm }: Props) {
  const { school } = useStore();

  return (
    <SessionCard>
      <CardHeading
        title="Konfirmasi Sesi"
        description="Pastikan informasi sesi berikut sesuai dengan informasi yang diberikan oleh pihak sekolah"
      />
      <div className="mt-8 space-y-6">
        <ReadonlyField label="Nama Sekolah" value={school.nama} />
        <ReadonlyField label="NPSN" value={school.npsn} />
        <ReadonlyField label="Nama Sesi" value={session.nama} />
      </div>
      <SessionActions onBack={onBack} onSubmit={onConfirm} submitLabel="Ya, Data Sudah Benar" />
    </SessionCard>
  );
}
