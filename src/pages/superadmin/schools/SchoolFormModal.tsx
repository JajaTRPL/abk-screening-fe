import { useState } from "react";
import { Field, FormActions, Toggle, inputClass } from "../../../components/ui/Form";
import { EyeIcon, EyeOffIcon } from "../../../components/ui/Icons";
import Modal from "../../../components/ui/Modal";
import { errorMessage } from "../../../lib/api";
import type { SchoolAccount } from "../../../lib/superadmin";
import { createSchool, updateSchool } from "../../../lib/superadminApi";

interface Props {
  token: string;
  /** null = tambah sekolah baru. */
  school: SchoolAccount | null;
  onClose: () => void;
  onSaved: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SchoolFormModal({ token, school, onClose, onSaved }: Props) {
  const isNew = school === null;
  const [nama, setNama] = useState(school?.nama ?? "");
  const [email, setEmail] = useState(school?.email ?? "");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [aktif, setAktif] = useState(school?.aktif ?? true);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const emailLower = email.trim().toLowerCase();
  // Aturan sama dengan validator backend (nama ≥ 3, password ≥ 6); keunikan email dicek server.
  const errors = {
    nama: nama.trim().length < 3 ? "Nama sekolah minimal 3 karakter." : null,
    email: !EMAIL_RE.test(emailLower) ? "Format email tidak valid." : null,
    password:
      (isNew || password) && password.length < 6 ? "Kata sandi minimal 6 karakter." : null,
  };
  const valid = Object.values(errors).every((e) => !e);
  const show = (e: string | null) => (touched ? e : null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setServerError(null);
    if (!valid || saving) return;
    setSaving(true);
    try {
      const input = { nama: nama.trim(), email: emailLower, password, aktif };
      if (school) await updateSchool(token, school.id, input);
      else await createSchool(token, input);
      onSaved();
    } catch (err) {
      setServerError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={isNew ? "Tambah Sekolah Baru" : "Edit Sekolah"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Nama Sekolah" htmlFor="sch-nama" required error={show(errors.nama)}>
          <input id="sch-nama" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Masukkan nama sekolah..." className={inputClass} />
        </Field>
        <Field label="Email Admin Sekolah" htmlFor="sch-email" required error={show(errors.email)}>
          <input id="sch-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@sekolah.sch.id" className={inputClass} />
        </Field>
        <Field
          label={isNew ? "Password" : "Password Baru"}
          htmlFor="sch-pw"
          required={isNew}
          hint={isNew ? undefined : "Kosongkan jika tidak ingin mengubah password"}
          error={show(errors.password)}
        >
          <div className="relative">
            <input
              id="sch-pw"
              type={showPw ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className={`${inputClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              aria-label={showPw ? "Sembunyikan password" : "Tampilkan password"}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
            >
              {showPw ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
        </Field>
        <Toggle
          checked={aktif}
          onChange={setAktif}
          label="Status Sekolah"
          description={isNew ? "Aktifkan sekolah setelah dibuat" : aktif ? "Sekolah aktif dan dapat login" : "Sekolah tidak dapat login"}
        />
        {serverError && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
            {serverError}
          </p>
        )}
        <FormActions
          onCancel={onClose}
          disabled={saving}
          submitLabel={saving ? "Menyimpan..." : isNew ? "Simpan Sekolah" : "Simpan Perubahan"}
        />
      </form>
    </Modal>
  );
}
