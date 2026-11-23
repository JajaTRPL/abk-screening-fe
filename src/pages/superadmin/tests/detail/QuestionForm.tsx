import { useState } from "react";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card, Field, FormActions, Toggle, inputClass } from "../../../../components/ui/Form";
import { PlusIcon, TrashIcon } from "../../../../components/ui/Icons";
import { errorMessage } from "../../../../lib/api";
import {
  createQuestion,
  updateQuestion,
  type AnswerType,
  type Kategori,
  type QuestionDto,
  type QuestionInput,
} from "../../../../lib/testsApi";
import type { TabProps } from "./TestDetailScreen";

interface Props extends Pick<TabProps, "token" | "test"> {
  /** null = tambah pertanyaan baru. */
  question: QuestionDto | null;
  domains: Kategori[];
  onCancel: () => void;
  onSaved: () => void;
}

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

const TYPE_LABEL: Record<AnswerType, string> = { skala: "Skala 0–4", ya_tidak: "Ya / Tidak / Tidak tahu" };

/** Skor dan label sebagai teks agar input boleh kosong sementara diketik. `id` ada bila opsi sudah tersimpan. */
interface DraftOption {
  id?: number;
  label: string;
  teks: string;
  skor: string;
}

const SCALE_TEXT = ["Tidak sama sekali", "Sangat ringan", "Ringan", "Sedang", "Berat"];

/** Pilihan bawaan sesuai format; "Ya" dan "Tidak tahu" bernilai 2 (memenuhi ambang), sama dengan seed backend. */
function defaultOptions(tipe: AnswerType): DraftOption[] {
  return tipe === "skala"
    ? SCALE_TEXT.map((teks, i) => ({ label: String(i), teks, skor: String(i) }))
    : [
        { label: "T", teks: "Tidak", skor: "0" },
        { label: "Y", teks: "Ya", skor: "2" },
        { label: "TT", teks: "Tidak tahu", skor: "2" },
      ];
}

const fromDto = (q: QuestionDto): DraftOption[] =>
  [...q.opsi_jawaban]
    .sort((a, b) => a.urutan - b.urutan)
    .map((o) => ({ id: o.id, label: o.label, teks: o.teks, skor: String(o.skor) }));

export default function QuestionForm({ token, test, question, domains, onCancel, onSaved }: Props) {
  const isNew = question === null;
  const level1 = test.level === 1;

  const [domainId, setDomainId] = useState<number | "">(question?.kategori?.id ?? "");
  const [tipe, setTipe] = useState<AnswerType>(question?.tipe_jawaban ?? "skala");
  const [pengantar, setPengantar] = useState(question?.kalimat_pengantar ?? "");
  const [teks, setTeks] = useState(question?.teks ?? "");
  const [opsi, setOpsi] = useState<DraftOption[]>(() => (question ? fromDto(question) : defaultOptions("skala")));
  // Pilihan jawaban mengikuti format sampai admin mengubahnya sendiri.
  const [opsiEdited, setOpsiEdited] = useState(!isNew);
  const [aktif, setAktif] = useState(question?.aktif ?? true);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const errors = {
    domain: level1 && domainId === "" ? "Pilih nama domain." : null,
    teks: teks.trim().length < 3 ? "Pertanyaan minimal 3 karakter." : null,
    opsi: opsi.some((o) => !o.label.trim() || !o.teks.trim())
      ? "Kode dan teks semua pilihan jawaban wajib diisi."
      : opsi.some((o) => o.label.trim().length > 10)
        ? "Kode jawaban maksimal 10 karakter."
        : opsi.some((o) => o.skor === "" || !Number.isInteger(Number(o.skor)) || Number(o.skor) < 0)
          ? "Skor jawaban berupa bilangan bulat 0 atau lebih."
          : null,
  };
  const show = (e: string | null) => (touched ? e : null);

  function chooseType(t: AnswerType) {
    setTipe(t);
    if (!opsiEdited) setOpsi(defaultOptions(t));
  }

  function editOption(i: number, patch: Partial<DraftOption>) {
    setOpsiEdited(true);
    setOpsi((arr) => arr.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setServerError(null);
    if (Object.values(errors).some(Boolean) || saving) return;
    setSaving(true);
    const input: QuestionInput = {
      teks: teks.trim(),
      kalimat_pengantar: pengantar.trim() || null,
      tipe_jawaban: tipe,
      aktif,
      ...(level1 ? { kategori_asesmen_id: Number(domainId) } : {}),
      opsi_jawaban: opsi.map((o, i) => ({
        ...(o.id ? { id: o.id } : {}),
        label: o.label.trim(),
        teks: o.teks.trim(),
        skor: Number(o.skor),
        urutan: i + 1,
      })),
    };
    try {
      if (question) await updateQuestion(token, test.id, question.id, input);
      else await createQuestion(token, test.id, input);
      onSaved();
    } catch (err) {
      setServerError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-semibold text-slate-900">{isNew ? "Tambah Pertanyaan Baru" : "Edit Pertanyaan"}</h2>
      {question?.memiliki_riwayat_jawaban && (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Pertanyaan ini sudah pernah dijawab siswa. Perubahan pilihan jawaban dapat ditolak server.
        </p>
      )}

      <form onSubmit={submit} noValidate className="mt-5 space-y-5">
        {level1 ? (
          <Field label="Nama Domain" htmlFor="q-domain" required error={show(errors.domain)}>
            <select
              id="q-domain"
              value={domainId}
              onChange={(e) => setDomainId(e.target.value ? Number(e.target.value) : "")}
              className={`${inputClass} ${domainId === "" ? "text-slate-400" : ""}`}
            >
              <option value="" disabled>
                Pilih nama domain
              </option>
              {domains.map((d) => (
                <option key={d.id} value={d.id} className="text-slate-900">
                  {d.nama}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field label="Domain" hint="Tes Level 2 menelusuri satu domain, jadi domain mengikuti tes.">
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{test.domain?.nama ?? "-"}</p>
          </Field>
        )}

        <Field label="Format Jawaban" htmlFor="q-tipe" required>
          <select id="q-tipe" value={tipe} onChange={(e) => chooseType(e.target.value as AnswerType)} className={inputClass}>
            {(Object.keys(TYPE_LABEL) as AnswerType[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Kalimat Pengantar (opsional)"
          htmlFor="q-petunjuk"
          hint="Digunakan jika pertanyaan memiliki kalimat pengantar. Boleh dikosongkan jika tidak ada"
        >
          <input
            id="q-petunjuk"
            value={pengantar}
            onChange={(e) => setPengantar(e.target.value)}
            placeholder="Contoh: Selama DUA (2) MINGGU terakhir, seberapa sering anak Anda…"
            className={inputClass}
          />
        </Field>

        <Field label="Pertanyaan" htmlFor="q-teks" required error={show(errors.teks)}>
          <textarea
            id="q-teks"
            rows={3}
            value={teks}
            onChange={(e) => setTeks(e.target.value)}
            placeholder="Masukkan pertanyaan..."
            className={`${inputClass} resize-y`}
          />
        </Field>

        <Field label="Pilihan Jawaban" required error={show(errors.opsi)}>
          <div className="space-y-3">
            {opsi.map((o, i) => (
              <div key={o.id ?? `new-${i}`} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-800">Pilihan {i + 1}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setOpsiEdited(true);
                      setOpsi((arr) => arr.filter((_, j) => j !== i));
                    }}
                    disabled={opsi.length <= MIN_OPTIONS}
                    aria-label={`Hapus pilihan ${i + 1}`}
                    className="rounded p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <TrashIcon />
                  </button>
                </div>
                <div className="mt-2 grid gap-3 sm:grid-cols-[6rem_1fr_6rem]">
                  <Mini id={`opsi-label-${i}`} label="Kode">
                    <input
                      id={`opsi-label-${i}`}
                      value={o.label}
                      maxLength={10}
                      onChange={(e) => editOption(i, { label: e.target.value })}
                      placeholder="0"
                      className={`${inputClass} mt-1`}
                    />
                  </Mini>
                  <Mini id={`opsi-teks-${i}`} label="Teks Jawaban">
                    <input
                      id={`opsi-teks-${i}`}
                      value={o.teks}
                      onChange={(e) => editOption(i, { teks: e.target.value })}
                      placeholder="Masukkan teks jawaban"
                      className={`${inputClass} mt-1`}
                    />
                  </Mini>
                  <Mini id={`opsi-skor-${i}`} label="Skor">
                    <input
                      id={`opsi-skor-${i}`}
                      type="number"
                      min={0}
                      value={o.skor}
                      onChange={(e) => editOption(i, { skor: e.target.value })}
                      className={`${inputClass} mt-1`}
                    />
                  </Mini>
                </div>
              </div>
            ))}
            {opsi.length < MAX_OPTIONS && (
              <button
                type="button"
                onClick={() => {
                  setOpsiEdited(true);
                  setOpsi((arr) => [...arr, { label: String(arr.length), teks: "", skor: String(arr.length) }]);
                }}
                className="inline-flex items-center gap-1 text-sm font-medium text-brand-500 hover:underline"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Tambah pilihan
              </button>
            )}
          </div>
        </Field>

        <Toggle
          checked={aktif}
          onChange={setAktif}
          label="Status Pertanyaan"
          description={aktif ? "Pertanyaan aktif dan akan muncul dalam tes" : "Pertanyaan tidak ditampilkan dalam tes"}
        />

        {serverError && <ErrorBanner message={serverError} />}
        <FormActions
          onCancel={onCancel}
          disabled={saving}
          submitLabel={saving ? "Menyimpan..." : isNew ? "Simpan Pertanyaan" : "Simpan Perubahan"}
        />
      </form>
    </Card>
  );
}

function Mini({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-slate-600">
        {label}
      </label>
      {children}
    </div>
  );
}
