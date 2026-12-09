import { useState } from "react";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { Card, Field, FormActions, Toggle, inputClass } from "../../../../components/ui/Form";
import { ChevronDownIcon, PlusIcon, TrashIcon } from "../../../../components/ui/Icons";
import { errorMessage } from "../../../../lib/api";
import { notifyCorner as toast } from "../../../../lib/notify";
import { useApi } from "../../../../lib/useApi";
import {
  createQuestion,
  fetchKandidatPemicu,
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
  penjelasan: string;
  skor: string;
}

const SCALE_TEXT = ["Tidak sama sekali", "Sangat ringan", "Ringan", "Sedang", "Berat"];

/** Pilihan bawaan sesuai format (Level 2); "Ya" dan "Tidak tahu" bernilai 2 (memenuhi ambang), sama dengan seed backend. */
function defaultOptions(tipe: AnswerType): DraftOption[] {
  return tipe === "skala"
    ? SCALE_TEXT.map((teks, i) => ({ label: String(i), teks, penjelasan: "", skor: String(i) }))
    : [
        { label: "T", teks: "Tidak", penjelasan: "", skor: "0" },
        { label: "Y", teks: "Ya", penjelasan: "", skor: "2" },
        { label: "TT", teks: "Tidak tahu", penjelasan: "", skor: "2" },
      ];
}

const emptyOption = (): DraftOption => ({ label: "", teks: "", penjelasan: "", skor: "" });

/**
 * Nilai/Kode untuk instrumen Level 1 (DSM-5-TR): kode sekaligus menentukan skor dan format jawaban.
 * "Ya" dan "Tidak tahu" bernilai 2 agar memenuhi ambang, sama dengan seed backend.
 */
const KODE_LEVEL1: { kode: string; skor: number; tipe: AnswerType; keterangan: string }[] = [
  { kode: "0", skor: 0, tipe: "skala", keterangan: "0" },
  { kode: "1", skor: 1, tipe: "skala", keterangan: "1" },
  { kode: "2", skor: 2, tipe: "skala", keterangan: "2" },
  { kode: "3", skor: 3, tipe: "skala", keterangan: "3" },
  { kode: "4", skor: 4, tipe: "skala", keterangan: "4" },
  { kode: "Y", skor: 2, tipe: "ya_tidak", keterangan: "Ya" },
  { kode: "T", skor: 0, tipe: "ya_tidak", keterangan: "Tidak" },
  { kode: "TT", skor: 2, tipe: "ya_tidak", keterangan: "Tidak Tahu" },
];
type Kode = (typeof KODE_LEVEL1)[number];
const skala = (from: number, to: number): Kode[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i).map((n) => ({ kode: String(n), skor: n, tipe: "skala", keterangan: String(n) }));

/**
 * Nilai/Kode Level 2 mengikuti domain tes (rentang skala instrumen lanjutan per domain).
 * Kunci dicocokkan dengan nama domain (huruf kecil, mengandung kata kunci).
 * "Tidak Tahu" pada Penggunaan Zat diberi skor 0 agar tidak menambah total skor.
 */
const KODE_LEVEL2: { kunci: string[]; kode: Kode[] }[] = [
  { kunci: ["somatik"], kode: skala(0, 2) },
  { kunci: ["tidur"], kode: skala(1, 5) },
  { kunci: ["inatensi", "perhatian"], kode: skala(0, 3) },
  { kunci: ["depresi"], kode: skala(1, 5) },
  { kunci: ["marah"], kode: skala(1, 5) },
  { kunci: ["iritabilitas"], kode: skala(0, 2) },
  { kunci: ["mania"], kode: skala(0, 4) },
  { kunci: ["cemas"], kode: skala(1, 5) },
  { kunci: ["zat"], kode: [...skala(0, 4), { kode: "TT", skor: 0, tipe: "skala", keterangan: "Tidak Tahu" }] },
];
/** Domain di luar tabel memakai skala 0–4. */
function kodeLevel2(namaDomain: string | undefined): Kode[] {
  const n = (namaDomain ?? "").toLowerCase();
  return KODE_LEVEL2.find((d) => d.kunci.some((k) => n.includes(k)))?.kode ?? skala(0, 4);
}

const fromDto = (q: QuestionDto): DraftOption[] =>
  [...q.opsi_jawaban]
    .sort((a, b) => a.urutan - b.urutan)
    .map((o) => ({ id: o.id, label: o.label, teks: o.teks, penjelasan: o.penjelasan ?? "", skor: o.skor === null ? "" : String(o.skor) }));

/** Select dengan panah kustom; teks abu-abu selama belum ada pilihan. */
function SelectBox({ value, className = "", children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        value={value}
        {...props}
        className={`${inputClass.replace("text-slate-900", value === "" ? "text-slate-400" : "text-slate-900")} appearance-none pr-10 ${className}`}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

export default function QuestionForm({ token, test, question, domains, onCancel, onSaved }: Props) {
  const isNew = question === null;
  const level1 = test.level === 1;
  /** Tampilan baru (Label/Penjelasan/Nilai-Kode) hanya untuk menambah pertanyaan; edit tetap tampilan lama. */
  const simple = isNew;
  const kodeList = level1 ? KODE_LEVEL1 : kodeLevel2(test.domain?.nama);
  const kodeInfo = (kode: string) => kodeList.find((k) => k.kode === kode);

  const [domainId, setDomainId] = useState<number | "">(question?.kategori?.id ?? "");
  const [tipe, setTipe] = useState<AnswerType>(question?.tipe_jawaban ?? "skala");
  const [pengantar, setPengantar] = useState(question?.kalimat_pengantar ?? "");
  const [teks, setTeks] = useState(question?.teks ?? "");
  const [opsi, setOpsi] = useState<DraftOption[]>(() =>
    question ? fromDto(question) : simple ? [emptyOption(), emptyOption()] : defaultOptions("skala"),
  );
  // Level 2: pilihan jawaban mengikuti format sampai admin mengubahnya sendiri.
  const [opsiEdited, setOpsiEdited] = useState(!isNew);
  const [aktif, setAktif] = useState(question?.aktif ?? true);
  // Percabangan: pertanyaan ini hanya ditanyakan bila pertanyaan pemicu dijawab dengan opsi tertentu.
  const pemicuLama = question?.kondisi_pemicu ?? null;
  const [bercabang, setBercabang] = useState(pemicuLama !== null);
  const [pemicuId, setPemicuId] = useState<number | "">(pemicuLama?.pemicu_pertanyaan_id ?? "");
  const [pemicuOpsiId, setPemicuOpsiId] = useState<number | "">(pemicuLama?.pemicu_opsi_id ?? "");
  const kandidatReq = useApi(
    (signal) => fetchKandidatPemicu(token, test.id, question?.id ?? null, signal),
    [token, test.id, question?.id],
  );
  const kandidat = kandidatReq.data ?? [];
  const pemicuTerpilih = kandidat.find((k) => k.id === pemicuId);
  // Kondisi lama tanpa opsi (mis. operator skor ≥ nilai) dipertahankan selama pertanyaan pemicunya tidak diganti.
  const pakaiKondisiLama = pemicuLama !== null && pemicuLama.pemicu_opsi_id === null && pemicuId === pemicuLama.pemicu_pertanyaan_id;
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Tampilan baru: format jawaban mengikuti kode yang dipilih (0–4 = skala, Y/T/TT = ya/tidak).
  const tipeKode = new Set(opsi.map((o) => kodeInfo(o.label)?.tipe).filter(Boolean));
  const tipeFinal: AnswerType = simple ? (tipeKode.has("ya_tidak") ? "ya_tidak" : "skala") : tipe;
  const labels = opsi.map((o) => o.label.trim()).filter(Boolean);

  const errors = {
    domain: level1 && domainId === "" ? "Pilih nama domain." : null,
    teks: teks.trim().length < 3 ? "Pertanyaan minimal 3 karakter." : null,
    opsi: simple
      ? opsi.some((o) => !o.teks.trim() || !o.label)
        ? "Label jawaban dan nilai/kode semua pilihan wajib diisi."
        : new Set(labels).size !== labels.length
          ? "Setiap pilihan harus memakai nilai/kode yang berbeda."
          : tipeKode.size > 1
            ? "Jangan campur nilai skala (0–4) dengan kode Ya/Tidak dalam satu pertanyaan."
            : null
      : opsi.some((o) => !o.label.trim() || !o.teks.trim())
        ? "Kode dan teks semua pilihan jawaban wajib diisi."
        : opsi.some((o) => o.label.trim().length > 10)
          ? "Kode jawaban maksimal 10 karakter."
          : opsi.some((o) => o.skor === "" || !Number.isInteger(Number(o.skor)) || Number(o.skor) < 0)
            ? "Skor jawaban berupa bilangan bulat 0 atau lebih."
            : null,
    pemicu:
      bercabang && (pemicuId === "" || (pemicuOpsiId === "" && !pakaiKondisiLama))
        ? "Pilih pertanyaan pemicu dan jawaban yang memunculkan pertanyaan ini."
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

  function removeOption(i: number) {
    setOpsiEdited(true);
    setOpsi((arr) => arr.filter((_, j) => j !== i));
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
      tipe_jawaban: tipeFinal,
      aktif,
      ...(level1 ? { kategori_asesmen_id: Number(domainId) } : {}),
      opsi_jawaban: opsi.map((o, i) => ({
        ...(o.id ? { id: o.id } : {}),
        label: o.label.trim(),
        teks: o.teks.trim(),
        penjelasan: o.penjelasan.trim() || null,
        skor: Number(o.skor),
        urutan: i + 1,
      })),
      kondisi_pemicu: !bercabang
        ? null
        : pakaiKondisiLama && pemicuOpsiId === ""
          ? { pemicu_pertanyaan_id: pemicuLama.pemicu_pertanyaan_id, pemicu_opsi_id: null, operator: pemicuLama.operator, nilai: pemicuLama.nilai }
          : { pemicu_pertanyaan_id: Number(pemicuId), pemicu_opsi_id: Number(pemicuOpsiId), operator: "eq", nilai: null },
    };
    try {
      if (question) await updateQuestion(token, test.id, question.id, input);
      else await createQuestion(token, test.id, input);
      toast.success(isNew ? "Pertanyaan berhasil ditambahkan" : "Perubahan pertanyaan berhasil disimpan");
      onSaved();
    } catch (err) {
      setServerError(errorMessage(err));
      toast.error(
        isNew
          ? "Pertanyaan gagal ditambahkan. Periksa kembali data yang dimasukkan"
          : "Perubahan pertanyaan gagal disimpan. Periksa kembali data yang dimasukkan",
        errorMessage(err),
      );
      setSaving(false);
    }
  }

  const trashButton = (i: number) => (
    <button
      type="button"
      onClick={() => removeOption(i)}
      disabled={opsi.length <= MIN_OPTIONS}
      aria-label={`Hapus pilihan ${i + 1}`}
      title={opsi.length <= MIN_OPTIONS ? `Minimal ${MIN_OPTIONS} pilihan jawaban` : `Hapus pilihan ${i + 1}`}
      className="rounded p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
    >
      <TrashIcon />
    </button>
  );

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
            <SelectBox id="q-domain" value={domainId} onChange={(e) => setDomainId(e.target.value ? Number(e.target.value) : "")}>
              <option value="" disabled>
                Pilih nama domain
              </option>
              {domains.map((d) => (
                <option key={d.id} value={d.id} className="text-slate-900">
                  {d.nama}
                </option>
              ))}
            </SelectBox>
          </Field>
        ) : simple ? (
          <Field label="Nama Domain" htmlFor="q-domain" required>
            <input
              id="q-domain"
              value={test.domain?.nama ?? "-"}
              disabled
              className={`${inputClass.replace("bg-white", "bg-slate-100").replace("text-slate-900", "text-slate-700")} cursor-not-allowed`}
            />
          </Field>
        ) : (
          <Field label="Domain" hint="Tes Level 2 menelusuri satu domain, jadi domain mengikuti tes.">
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{test.domain?.nama ?? "-"}</p>
          </Field>
        )}

        {!simple && (
          <Field label="Format Jawaban" htmlFor="q-tipe" required>
            <SelectBox id="q-tipe" value={tipe} onChange={(e) => chooseType(e.target.value as AnswerType)}>
              {(Object.keys(TYPE_LABEL) as AnswerType[]).map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABEL[t]}
                </option>
              ))}
            </SelectBox>
          </Field>
        )}

        <Field
          label="Kalimat Pengantar (opsional)"
          htmlFor="q-petunjuk"
          hint="Digunakan jika pertanyaan memiliki kalimat pengantar. Boleh dikosongkan jika tidak ada"
        >
          <input
            id="q-petunjuk"
            value={pengantar}
            onChange={(e) => setPengantar(e.target.value)}
            placeholder={simple ? "Masukkan kalimat pengantar..." : "Contoh: Selama DUA (2) MINGGU terakhir, seberapa sering anak Anda…"}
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
            {opsi.map((o, i) =>
              simple ? (
                <div key={o.id ?? `new-${i}`} className="rounded-lg border border-slate-200 p-3 sm:p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-800">Pilihan {i + 1}</p>
                    {trashButton(i)}
                  </div>
                  <div className="mt-2 grid gap-3 sm:grid-cols-3">
                    <Mini id={`opsi-teks-${i}`} label="Label Jawaban" required>
                      <input
                        id={`opsi-teks-${i}`}
                        value={o.teks}
                        maxLength={255}
                        onChange={(e) => editOption(i, { teks: e.target.value })}
                        placeholder="Masukkan jawaban..."
                        className={`${inputClass} mt-1`}
                      />
                    </Mini>
                    <Mini id={`opsi-penjelasan-${i}`} label="Penjelasan (opsional)">
                      <input
                        id={`opsi-penjelasan-${i}`}
                        value={o.penjelasan}
                        maxLength={255}
                        onChange={(e) => editOption(i, { penjelasan: e.target.value })}
                        placeholder="Masukkan penjelasan..."
                        className={`${inputClass} mt-1`}
                      />
                    </Mini>
                    <Mini id={`opsi-kode-${i}`} label="Nilai/Kode" required>
                      <div className="mt-1">
                        <SelectBox
                          id={`opsi-kode-${i}`}
                          value={o.label}
                          onChange={(e) => {
                            const k = kodeInfo(e.target.value);
                            editOption(i, { label: e.target.value, skor: k ? String(k.skor) : o.skor });
                          }}
                        >
                          <option value="" disabled>
                            Pilih nilai/kode
                          </option>
                          {/* Kode lama di luar daftar tetap ditampilkan agar tidak hilang saat diedit. */}
                          {o.label && !kodeInfo(o.label) && (
                            <option value={o.label} className="text-slate-900">
                              {o.label} (skor {o.skor})
                            </option>
                          )}
                          {kodeList.map((k) => (
                            <option key={k.kode} value={k.kode} className="text-slate-900">
                              {k.keterangan}
                            </option>
                          ))}
                        </SelectBox>
                      </div>
                    </Mini>
                  </div>
                </div>
              ) : (
                <div key={o.id ?? `new-${i}`} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-800">Pilihan {i + 1}</p>
                    {trashButton(i)}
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
              ),
            )}

            {opsi.length < MAX_OPTIONS &&
              (simple ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpsiEdited(true);
                    setOpsi((arr) => [...arr, emptyOption()]);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 py-3 text-sm font-medium text-slate-700 transition hover:border-[#3159DB] hover:bg-[#EAF0FE]/50 hover:text-[#3159DB]"
                >
                  <PlusIcon className="h-4 w-4" />
                  Tambah Pilihan Jawaban
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpsiEdited(true);
                    setOpsi((arr) => [...arr, { label: String(arr.length), teks: "", penjelasan: "", skor: String(arr.length) }]);
                  }}
                  className="inline-flex items-center gap-1 text-sm font-medium text-brand-500 hover:underline"
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  Tambah pilihan
                </button>
              ))}
          </div>
        </Field>

        <div className="space-y-3 rounded-lg border border-slate-200 p-3 sm:p-4">
          <Toggle
            checked={bercabang}
            onChange={setBercabang}
            label="Pertanyaan Bercabang (opsional)"
            description={
              bercabang
                ? "Pertanyaan ini hanya ditanyakan bila pertanyaan pemicu dijawab dengan jawaban tertentu"
                : "Pertanyaan ini selalu ditanyakan"
            }
          />
          {bercabang && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Mini id="q-pemicu" label="Pertanyaan Pemicu" required>
                <div className="mt-1">
                  <SelectBox
                    id="q-pemicu"
                    value={pemicuId}
                    disabled={kandidatReq.loading && !kandidatReq.data}
                    onChange={(e) => {
                      setPemicuId(e.target.value ? Number(e.target.value) : "");
                      setPemicuOpsiId("");
                    }}
                  >
                    <option value="" disabled>
                      {kandidatReq.loading && !kandidatReq.data ? "Memuat pertanyaan..." : "Pilih pertanyaan pemicu"}
                    </option>
                    {kandidat.map((k) => (
                      <option key={k.id} value={k.id} className="text-slate-900">
                        {k.nomor_urut}. {k.teks.length > 80 ? `${k.teks.slice(0, 80)}…` : k.teks}
                      </option>
                    ))}
                  </SelectBox>
                </div>
              </Mini>
              <Mini id="q-pemicu-opsi" label="Jawaban Pemicu" required>
                <div className="mt-1">
                  <SelectBox
                    id="q-pemicu-opsi"
                    value={pemicuOpsiId}
                    disabled={!pemicuTerpilih}
                    onChange={(e) => setPemicuOpsiId(e.target.value ? Number(e.target.value) : "")}
                  >
                    <option value="" disabled>
                      {pakaiKondisiLama
                        ? `Kondisi tersimpan: skor ${pemicuLama.operator === "gte" ? "≥" : "="} ${pemicuLama.nilai ?? "-"}`
                        : "Pilih jawaban"}
                    </option>
                    {(pemicuTerpilih?.opsi_jawaban ?? []).map((o) => (
                      <option key={o.id} value={o.id} className="text-slate-900">
                        {o.teks}
                      </option>
                    ))}
                  </SelectBox>
                </div>
              </Mini>
            </div>
          )}
          {bercabang && kandidatReq.error && <ErrorBanner message={kandidatReq.error} onRetry={kandidatReq.reload} />}
          {show(errors.pemicu) && <p className="text-xs text-red-600">{show(errors.pemicu)}</p>}
        </div>

        <Toggle
          checked={aktif}
          onChange={setAktif}
          label={simple ? "Status Soal" : "Status Pertanyaan"}
          description={
            simple
              ? aktif
                ? "Soal aktif akan ditampilkan pada tes skrining"
                : "Soal nonaktif tidak ditampilkan pada tes skrining"
              : aktif
                ? "Pertanyaan aktif dan akan muncul dalam tes"
                : "Pertanyaan tidak ditampilkan dalam tes"
          }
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

function Mini({ id, label, required, children }: { id: string; label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-slate-600">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      {children}
    </div>
  );
}
