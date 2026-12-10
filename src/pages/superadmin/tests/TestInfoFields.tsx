import { Field, Toggle, inputClass } from "../../../components/ui/Form";
import { ChevronDownIcon } from "../../../components/ui/Icons";
import { TEST_LEVELS, testLevelLabel, type TestLevel } from "../../../lib/superadmin";
import type { Kategori } from "../../../lib/testsApi";

export interface TestInfo {
  nama: string;
  /** null = belum dipilih (hanya saat membuat tes baru). */
  level: TestLevel | null;
  deskripsi: string;
  aktif: boolean;
  /** Domain yang ditelusuri; wajib untuk tes Level 2 baru. */
  domainId: number | null;
}

export function testInfoErrors(info: TestInfo, needsDomain: boolean) {
  return {
    nama: info.nama.trim().length < 3 ? "Nama tes minimal 3 karakter." : null,
    level: info.level === null ? "Pilih level tes." : null,
    deskripsi: !info.deskripsi.trim() ? "Deskripsi tes wajib diisi." : null,
    domain: needsDomain && info.level === 2 && info.domainId === null ? "Pilih domain yang ditelusuri." : null,
  };
}

export function hasTestInfoError(info: TestInfo, needsDomain: boolean) {
  return Object.values(testInfoErrors(info, needsDomain)).some(Boolean);
}

/** Isian informasi tes, dipakai di modal "Buat Tes" dan edit ringkasan. */
export default function TestInfoFields({
  value,
  onChange,
  showErrors,
  statusHint,
  creating = false,
  domains = [],
}: {
  value: TestInfo;
  onChange: (v: TestInfo) => void;
  /** true = semua error tampil; fungsi = per isian (id elemen), mis. setelah isian ditinggalkan. */
  showErrors: boolean | ((id: string) => boolean);
  statusHint: string;
  /** true = tes baru: level dan domain masih bisa dipilih. Setelah dibuat keduanya terkunci. */
  creating?: boolean;
  domains?: Kategori[];
}) {
  const set = <K extends keyof TestInfo>(k: K, v: TestInfo[K]) => onChange({ ...value, [k]: v });
  const semua = testInfoErrors(value, creating);
  const tampil = (id: string) => (typeof showErrors === "function" ? showErrors(id) : showErrors);
  const errors = {
    nama: tampil("test-nama") ? semua.nama : null,
    level: tampil("test-level") ? semua.level : null,
    domain: tampil("test-domain") ? semua.domain : null,
    deskripsi: tampil("test-desc") ? semua.deskripsi : null,
  };

  const namaField = (
    <Field label="Nama Tes" htmlFor="test-nama" required error={errors?.nama} hint={creating ? "Maks. 150 karakter." : undefined}>
      <textarea
        id="test-nama"
        rows={value.nama.length > 60 ? 2 : 1}
        value={value.nama}
        maxLength={150}
        onChange={(e) => set("nama", e.target.value)}
        placeholder="Masukkan nama tes..."
        className={`${inputClass} resize-none`}
      />
    </Field>
  );

  return (
    <>
      {/* Saat edit, nama tes tampil paling atas; saat membuat tes, level dipilih dulu karena menentukan isian domain. */}
      {!creating && namaField}
      <Field
        label="Level"
        htmlFor="test-level"
        required
        error={errors?.level}
        hint={creating ? undefined : "Level tidak dapat diubah setelah tes dibuat."}
      >
        <div className="relative">
          <select
            id="test-level"
            title={creating ? undefined : "Level tidak dapat diubah setelah tes dibuat."}
            value={value.level ?? ""}
            disabled={!creating}
            onChange={(e) =>
              onChange({
                ...value,
                level: e.target.value ? (Number(e.target.value) as TestLevel) : null,
                domainId: null,
              })
            }
            className={`${inputClass.replace("text-slate-900", value.level === null ? "text-slate-400" : "text-slate-900")} appearance-none pr-10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500`}
          >
            <option value="" disabled>
              Pilih Level Tes
            </option>
            {TEST_LEVELS.map((l) => (
              <option key={l} value={l} className="text-slate-900">
                {testLevelLabel(l)}
              </option>
            ))}
          </select>
          {creating && (
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          )}
        </div>
      </Field>
      {creating && value.level === 2 && (
        <Field label="Nama Domain" htmlFor="test-domain" required error={errors?.domain}>
          <select
            id="test-domain"
            value={value.domainId ?? ""}
            onChange={(e) => set("domainId", e.target.value ? Number(e.target.value) : null)}
            className={`${inputClass} ${value.domainId === null ? "text-slate-400" : ""}`}
          >
            <option value="" disabled>
              Pilih domain
            </option>
            {domains.map((d) => (
              <option key={d.id} value={d.id} className="text-slate-900">
                {d.nama}
              </option>
            ))}
          </select>
        </Field>
      )}
      {creating && namaField}
      <Field label="Deskripsi" htmlFor="test-desc" required error={errors?.deskripsi}>
        <textarea
          id="test-desc"
          rows={2}
          value={value.deskripsi}
          onChange={(e) => set("deskripsi", e.target.value)}
          placeholder="Masukkan deskripsi tes..."
          className={`${inputClass} resize-y`}
        />
      </Field>
      <Toggle checked={value.aktif} onChange={(v) => set("aktif", v)} label="Status Tes" description={statusHint} />
    </>
  );
}
