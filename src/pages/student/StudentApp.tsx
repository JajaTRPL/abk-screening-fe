import { useRef, useState } from "react";
import SessionShell, { SessionCard, primaryButtonClass, secondaryButtonClass } from "../../components/layout/SessionShell";
import { CheckCircleIcon, WarningIcon } from "../../components/ui/Icons";
import { errorMessage } from "../../lib/api";
import {
  fetchDashboardLanjutan,
  fetchSoalLanjutan,
  fetchSoalLevel1,
  konfirmasiAnak,
  mulaiSkrining,
  simpanJawaban,
  submitLanjutan,
  submitLevel1,
  type AnakPublik,
  type DashboardLanjutan,
  type KonfirmasiAnak,
  type LembarSoal,
  type SesiPublik,
} from "../../lib/publicApi";
import ChildConfirmScreen from "./ChildConfirmScreen";
import ChildSelectScreen from "./ChildSelectScreen";
import ConsentScreen from "./ConsentScreen";
import { FollowUpListScreen, FollowUpReadyScreen, FollowUpSentScreen } from "./FollowUpScreens";
import GuardianScreen, { type Guardian } from "./GuardianScreen";
import JoinScreen from "./JoinScreen";
import QuestionScreen from "./QuestionScreen";
import SessionConfirmScreen from "./SessionConfirmScreen";
import SubmitConfirmScreen from "./SubmitConfirmScreen";

type Step =
  | "join"
  | "session"
  | "child"
  | "child-confirm"
  | "guardian"
  | "consent"
  | "loading"
  | "quiz"
  | "submit"
  | "followup-ready"
  | "followup"
  | "followup-sent"
  | "done"
  | "error";

/** Lembar soal yang sedang dikerjakan: skrining awal atau satu bagian lanjutan. */
interface Sheet {
  soal: LembarSoal;
  /** pertanyaan_id → opsi_jawaban_id */
  answers: Record<number, number>;
  /** Posisi di daftar pertanyaan yang ditanyakan (lihat `terlihat`). */
  index: number;
  /** id pertanyaan yang ditanyakan; pertanyaan bercabang muncul/hilang mengikuti jawaban pemicunya. */
  tampil: Set<number>;
  /** null = skrining awal, angka = tes_skrining_id bagian lanjutan */
  lanjutanId: number | null;
}

/** Pertanyaan yang ditanyakan, urut nomor. */
function terlihat(s: Sheet) {
  return s.soal.pertanyaan.filter((p) => s.tampil.has(p.id));
}

function toSheet(soal: LembarSoal, lanjutanId: number | null): Sheet {
  const answers: Record<number, number> = {};
  for (const p of soal.pertanyaan) if (p.jawaban_terpilih !== null) answers[p.id] = p.jawaban_terpilih;
  const tampil = new Set(soal.pertanyaan.filter((p) => p.tampil !== false).map((p) => p.id));
  // Lanjutkan dari butir pertama yang belum dijawab.
  const firstOpen = soal.pertanyaan.filter((p) => tampil.has(p.id)).findIndex((p) => answers[p.id] === undefined);
  return { soal, answers, index: firstOpen === -1 ? 0 : firstOpen, tampil, lanjutanId };
}

/** Perbarui daftar pertanyaan yang ditanyakan tanpa memindahkan pertanyaan yang sedang dibuka. */
function aturTampil(s: Sheet, ids: number[]): Sheet {
  const sekarang = terlihat(s)[s.index]?.id;
  const next = { ...s, tampil: new Set(ids) };
  const index = terlihat(next).findIndex((p) => p.id === sekarang);
  return { ...next, index: index === -1 ? Math.min(s.index, Math.max(terlihat(next).length - 1, 0)) : index };
}

/**
 * Alur orang tua/wali: kode sesi → konfirmasi sesi → pilih & konfirmasi anak →
 * data wali → persetujuan → skrining awal → bagian lanjutan (bila ada).
 * Setiap jawaban disimpan otomatis ke server, jadi pengisian bisa dilanjutkan bila terputus.
 */
export default function StudentApp({ onExit }: { onExit: () => void }) {
  const [step, setStep] = useState<Step>("join");
  const [sesi, setSesi] = useState<SesiPublik | null>(null);
  const [anak, setAnak] = useState<AnakPublik | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<KonfirmasiAnak | null>(null);
  const [wali, setWali] = useState<Guardian | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [dashboard, setDashboard] = useState<DashboardLanjutan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** true bila selesai setelah skrining awal tanpa instrumen lanjutan. */
  const [hanyaAwal, setHanyaAwal] = useState(false);
  /** Nama instrumen lanjutan yang baru saja terkirim. */
  const [terkirim, setTerkirim] = useState<string | null>(null);
  // Antrean autosave: jawaban dikirim berurutan agar jawaban terakhir yang menang.
  const saving = useRef<Promise<void>>(Promise.resolve());

  function go(next: Step) {
    setStep(next);
    window.scrollTo({ top: 0 });
  }

  /** Kembali ke halaman kode sesi untuk mengisi skrining anak lain atau sesi lain. */
  function ulang() {
    setSesi(null);
    setAnak(null);
    setKonfirmasi(null);
    setWali(null);
    setToken(null);
    setSheet(null);
    setDashboard(null);
    setError(null);
    setSaveError(null);
    setHanyaAwal(false);
    setTerkirim(null);
    go("join");
  }

  function fail(err: unknown) {
    setError(errorMessage(err));
    go("error");
  }

  /** Menentukan langkah berikutnya dari status pengisian di server. */
  async function lanjutkanDariServer(t: string) {
    go("loading");
    try {
      const dash = await fetchDashboardLanjutan(t);
      setDashboard(dash);
      if (dash.seluruh_selesai && dash.status_skrining === "selesai") {
        setHanyaAwal(dash.total_instrumen === 0);
        go("done");
      } else if (dash.total_instrumen > 0) {
        go("followup");
      } else {
        setSheet(toSheet(await fetchSoalLevel1(t), null));
        go("quiz");
      }
    } catch (err) {
      fail(err);
    }
  }

  async function bukaLanjutan(tesId: number) {
    if (!token) return;
    go("loading");
    try {
      setSheet(toSheet(await fetchSoalLanjutan(token, tesId), tesId));
      setSaveError(null);
      go("quiz");
    } catch (err) {
      fail(err);
    }
  }

  function jawab(questionId: number, optionId: number) {
    if (!token || !sheet) return;
    const soal = sheet.soal;
    setSheet((s) => (s ? { ...s, answers: { ...s.answers, [questionId]: optionId } } : s));
    setSaveError(null);
    saving.current = saving.current
      .then(() => simpanJawaban(token, questionId, optionId))
      .then((ids) => {
        // Abaikan bila lembar sudah berganti sebelum respons datang.
        if (ids) setSheet((s) => (s && s.soal === soal ? aturTampil(s, ids) : s));
      })
      .catch((err) => setSaveError(errorMessage(err)));
  }

  async function kirim() {
    if (!token || !sheet) return;
    setBusy(true);
    try {
      await saving.current;
      if (sheet.lanjutanId === null) {
        const res = await submitLevel1(token);
        if (res.tindak_lanjut_tersedia) {
          setDashboard(await fetchDashboardLanjutan(token));
          go("followup-ready");
        } else {
          setHanyaAwal(true);
          go("done");
        }
      } else {
        await submitLanjutan(token, sheet.lanjutanId);
        const id = sheet.lanjutanId;
        const label = dashboard?.daftar_instrumen.find((i) => i.tes_skrining_id === id)?.label ?? sheet.soal.judul;
        // Muat ulang status instrumen untuk daftar tindak lanjut, lalu tampilkan konfirmasi terkirim.
        setDashboard(await fetchDashboardLanjutan(token));
        setTerkirim(label);
        go("followup-sent");
      }
    } catch (err) {
      setSaveError(errorMessage(err));
      go("quiz");
    } finally {
      setBusy(false);
    }
  }

  if (step === "join" || !sesi) {
    return (
      <SessionShell>
        <JoinScreen
          onBack={onExit}
          onFound={(s) => {
            setSesi(s);
            go("session");
          }}
        />
      </SessionShell>
    );
  }

  // Sebelum persetujuan, bilah atas menampilkan kode sesi; setelahnya berupa pil "Sesi Aktif".
  const preJoin = (content: React.ReactNode) => (
    <SessionShell title={`SIPENA — Sesi ${sesi.kode}`}>{content}</SessionShell>
  );
  const joined = (content: React.ReactNode, centered = true) => (
    <SessionShell badge={`Sesi Aktif: ${sesi.kode}`} centered={centered}>
      {content}
    </SessionShell>
  );

  switch (step) {
    case "session":
      return preJoin(<SessionConfirmScreen sesi={sesi} onBack={() => go("join")} onConfirm={() => go("child")} />);

    case "child":
      return preJoin(
        <ChildSelectScreen
          kode={sesi.kode}
          initial={anak}
          onBack={() => go("session")}
          onSelect={async (a) => {
            setAnak(a);
            try {
              setKonfirmasi(await konfirmasiAnak(sesi.kode, a.id));
              go("child-confirm");
            } catch (err) {
              fail(err);
            }
          }}
        />,
      );

    case "child-confirm":
      return preJoin(
        <ChildConfirmScreen anak={konfirmasi!} onBack={() => go("child")} onConfirm={() => go("guardian")} />,
      );

    case "guardian":
      return preJoin(
        <GuardianScreen
          initial={wali}
          onBack={() => go("child-confirm")}
          onSubmit={(w) => {
            setWali(w);
            go("consent");
          }}
        />,
      );

    case "consent":
      return preJoin(
        <ConsentScreen
          error={error}
          onBack={() => go("guardian")}
          onAgree={async () => {
            if (busy || !anak || !wali) return;
            setBusy(true);
            setError(null);
            try {
              const res = await mulaiSkrining({
                kode: sesi.kode,
                siswa_id: anak.id,
                nama_responden: wali.nama,
                nomor_hp_responden: wali.hp,
                hubungan_responden: wali.hubungan,
              });
              setToken(res.token);
              await lanjutkanDariServer(res.token);
            } catch (err) {
              setError(errorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        />,
      );

    case "loading":
      return joined(
        <SessionCard className="max-w-xl text-center">
          <p className="py-10 text-slate-500">Memuat...</p>
        </SessionCard>,
      );

    case "quiz":
      return joined(
        <QuestionScreen
          title={sheet!.soal.judul}
          petunjuk={sheet!.soal.petunjuk}
          questions={terlihat(sheet!)}
          answers={sheet!.answers}
          index={sheet!.index}
          saveError={saveError}
          onAnswer={jawab}
          onNavigate={(index) => setSheet((s) => (s ? { ...s, index } : s))}
          onFinish={() => go("submit")}
        />,
        false,
      );

    case "submit":
      return joined(
        <SubmitConfirmScreen
          answered={terlihat(sheet!).filter((p) => sheet!.answers[p.id] !== undefined).length}
          total={terlihat(sheet!).length}
          onReview={() => go("quiz")}
          onSubmit={() => void kirim()}
        />,
      );

    case "followup-ready":
      return joined(<FollowUpReadyScreen onOpen={() => go("followup")} />);

    case "followup-sent":
      return joined(<FollowUpSentScreen label={terkirim ?? "Instrumen"} onBack={() => go("followup")} />);

    case "followup":
      return joined(
        <FollowUpListScreen
          instruments={dashboard?.daftar_instrumen ?? []}
          onStart={(id) => void bukaLanjutan(id)}
          onFinish={() => {
            setHanyaAwal(false);
            go("done");
          }}
        />,
      );
  }

  const done = step === "done";
  if (done) {
    return joined(
      <SessionCard className="max-w-lg text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircleIcon className="h-8 w-8" />
        </span>
        {hanyaAwal ? (
          <>
            <h1 className="mt-5 text-xl font-bold text-slate-900">Skrining Awal Selesai</h1>
            <p className="mt-2 text-sm text-slate-500">Terima kasih telah mengisi instrumen skrining untuk {anak?.nama ?? "anak Anda"}.</p>
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-left">
              <p className="text-xs font-semibold text-slate-900">Tidak Ada Instrumen Lanjutan</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Saat ini tidak ada instrumen skrining lanjutan yang perlu Anda kerjakan. Anda dapat menutup halaman ini.
              </p>
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-5 text-xl font-bold text-slate-900">Skrining Lanjutan Selesai</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Terima kasih telah menyelesaikan pengisian skrining untuk {anak?.nama ?? "anak Anda"}. Jawaban Anda telah berhasil
              dikirim dan tersimpan. Anda dapat menutup halaman ini.
            </p>
          </>
        )}
        {/* Orang tua bisa langsung mengisi skrining untuk anak lain dengan kode sesi. */}
        <button onClick={ulang} className={`${secondaryButtonClass} mt-6 w-full`}>
          Kembali ke Halaman Kode Sesi
        </button>
      </SessionCard>,
    );
  }
  // Galat saat memuat atau mengirim.
  return joined(
    <SessionCard className="max-w-md text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-600">
        <WarningIcon className="h-8 w-8" />
      </span>
      <h1 className="mt-5 text-xl font-bold text-slate-900">Terjadi kendala</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-500">{error ?? "Terjadi kesalahan."} Silakan coba lagi atau hubungi pihak sekolah.</p>
      {token && (
        <button onClick={() => void lanjutkanDariServer(token)} className={`${primaryButtonClass} mt-6 w-full`}>
          Coba Lagi
        </button>
      )}
      <button onClick={onExit} className={`${secondaryButtonClass} mt-3 w-full`}>
        Keluar
      </button>
    </SessionCard>,
  );
}
