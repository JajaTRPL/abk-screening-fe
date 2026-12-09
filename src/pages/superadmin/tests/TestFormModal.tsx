import { useState } from "react";
import { FormActions } from "../../../components/ui/Form";
import Modal from "../../../components/ui/Modal";
import { notifyCorner as toast } from "../../../lib/notify";
import { errorMessage } from "../../../lib/api";
import { createTest, fetchKategori } from "../../../lib/testsApi";
import { useApi } from "../../../lib/useApi";
import { useBlurred } from "../../../lib/useBlurred";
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
  const { data: domains } = useApi((signal) => fetchKategori(token, signal), [token]);
  const blurred = useBlurred();
  const valid = !hasTestInfoError(info, true);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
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
      toast.success("Tes skrining berhasil ditambahkan");
      onSaved(created.id);
    } catch (err) {
      toast.error("Tes skrining gagal ditambahkan. Periksa kembali data yang dimasukkan", errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title="Tambah Tes Skrining Baru" onClose={onClose}>
      <form onSubmit={submit} noValidate onBlurCapture={blurred.onBlurCapture} className="space-y-4">
        <TestInfoFields
          creating
          domains={domains ?? []}
          value={info}
          onChange={setInfo}
          showErrors={(id) => touched || blurred.seen(id)}
          statusHint="Tes dapat digunakan setelah dibuat aktif"
        />
        <FormActions onCancel={onClose} disabled={saving || !valid} submitLabel={saving ? "Menyimpan..." : "Simpan Tes Skrining"} />
      </form>
    </Modal>
  );
}
