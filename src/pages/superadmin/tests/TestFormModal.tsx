import { useState } from "react";
import ErrorBanner from "../../../components/ui/ErrorBanner";
import { FormActions } from "../../../components/ui/Form";
import Modal from "../../../components/ui/Modal";
import { errorMessage } from "../../../lib/api";
import { createTest, fetchKategori } from "../../../lib/testsApi";
import { useApi } from "../../../lib/useApi";
import TestInfoFields, { hasTestInfoError, type TestInfo } from "./TestInfoFields";

interface Props {
  token: string;
  onClose: () => void;
  /** Dipanggil dengan id tes yang baru dibuat. */
  onSaved: (id: number) => void;
}

export default function TestFormModal({ token, onClose, onSaved }: Props) {
  const [info, setInfo] = useState<TestInfo>({ nama: "", level: null, deskripsi: "", aktif: true, domainId: null });
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { data: domains } = useApi((signal) => fetchKategori(token, signal), [token]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setServerError(null);
    if (hasTestInfoError(info, true) || saving) return;
    setSaving(true);
    try {
      const created = await createTest(token, {
        level: info.level!,
        nama: info.nama.trim(),
        deskripsi: info.deskripsi.trim(),
        aktif: info.aktif,
        ...(info.level === 2 ? { kategori_asesmen_id: info.domainId! } : {}),
      });
      onSaved(created.id);
    } catch (err) {
      setServerError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title="Tambah Tes Skrining Baru" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <TestInfoFields
          creating
          domains={domains ?? []}
          value={info}
          onChange={setInfo}
          showErrors={touched}
          statusHint="Tes dapat digunakan setelah dibuat aktif"
        />
        {serverError && <ErrorBanner message={serverError} />}
        <FormActions onCancel={onClose} disabled={saving} submitLabel={saving ? "Menyimpan..." : "Simpan Tes Skrining"} />
      </form>
    </Modal>
  );
}
