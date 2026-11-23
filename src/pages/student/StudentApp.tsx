import { useRef, useState } from "react";
import SessionShell, { SessionCard, primaryButtonClass } from "../../components/layout/SessionShell";
import { CheckCircleIcon } from "../../components/ui/Icons";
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
import { FollowUpListScreen, FollowUpReadyScreen } from "./FollowUpScreens";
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
  | "done"
  | "error";

/** Lembar soal yang sedang dikerjakan: skrining awal atau satu bagian lanjutan. */
interface Sheet {
  soal: LembarSoal;
  /** pertanyaan_id → opsi_jawaban_id */
  answers: Record<number, number>;
  index: number;
  /** null = skrining awal, angka = tes_skrining_id bagian lanjutan */
  lanjutanId: number | null;
}

function toSheet(soal: LembarSoal, lanjutanId: number | null): Sheet {
  const answers: Record<number, number> = {};
  for (const p of soal.pertanyaan) if (p.jawaban_terpilih !== null) answers[p.id] = p.jawaban_terpilih;
  // Lanjutkan dari butir pertama yang belum dijawab.
  const firstOpen = soal.pertanyaan.findIndex((p) => answers[p.id] === undefined);
  return { soal, answers, index: firstOpen === -1 ? 0 : firstOpen, lanjutanId };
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
  const [closingMessage, setClosingMessage] = useState<string | null>(null);
  // Antrean autosave: jawaban dikirim berurutan agar jawaban terakhir yang menang.
  const saving = useRef<Promise<void>>(Promise.resolve());

  function go(next: Step) {
    setStep(next);
    window.scrollTo({ top: 0 });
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
        setClosingMessage(dash.pesan_penutup);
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
    if (!token) return;
    setSheet((s) => (s ? { ...s, answers: { ...s.answers, [questionId]: optionId } } : s));
    setSaveError(null);
    saving.current = saving.current
      .then(() => simpanJawaban(token, questionId, optionId))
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
          setClosingMessage(res.pesan);
          go("done");
        }
      } else {
        const res = await submitLanjutan(token, sheet.lanjutanId);
        if (res.selesai) {
          setClosingMessage(res.pesan);
          go("done");
        } else {
          setDashboard(await fetchDashboardLanjutan(token));
          go("followup");
        }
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
      <SessionShell header={false}>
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
    <SessionShell title={`Kenali Potensi Anak — Sesi ${sesi.kode}`}>{content}</SessionShell>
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
      return joined(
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
          questions={sheet!.soal.pertanyaan}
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
          answered={sheet!.soal.pertanyaan.filter((p) => sheet!.answers[p.id] !== undefined).length}
          total={sheet!.soal.pertanyaan.length}
          onReview={() => go("quiz")}
          onSubmit={() => void kirim()}
        />,
      );

    case "followup-ready":
      return joined(<FollowUpReadyScreen onOpen={() => go("followup")} />);

    case "followup":
      return joined(
        <FollowUpListScreen
          instruments={dashboard?.daftar_instrumen ?? []}
          onStart={(id) => void bukaLanjutan(id)}
          onFinish={() => {
            setClosingMessage(dashboard?.pesan_penutup ?? null);
            go("done");
          }}
        />,
      );
  }

  const done = step === "done";
  return joined(
    <SessionCard className="max-w-xl text-center">
      <span className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ${done ? "bg-emerald-50 text-emerald-600" : "bg-orange-50 text-orange-600"}`}>
        <CheckCircleIcon className="h-10 w-10" />
      </span>
      <h1 className="mt-6 text-2xl font-bold text-slate-900">{done ? "Terima kasih!" : "Terjadi kendala"}</h1>
      <p className="mt-3 leading-relaxed text-slate-500">
        {done
          ? (closingMessage ??
            `Seluruh skrining untuk ${anak?.nama ?? "anak Anda"} sudah terkirim. Pihak sekolah akan menghubungi Anda bila diperlukan tindak lanjut.`)
          : `${error ?? "Terjadi kesalahan."} Silakan coba lagi atau hubungi pihak sekolah.`}
      </p>
      {!done && token && (
        <button onClick={() => void lanjutkanDariServer(token)} className={`${primaryButtonClass} mt-8 w-full`}>
          Coba Lagi
        </button>
      )}
      <button onClick={onExit} className={`${done ? primaryButtonClass : "rounded-lg border border-slate-200 px-7 py-3 font-semibold text-slate-600"} mt-4 w-full`}>
        {done ? "Selesai" : "Keluar"}
      </button>
    </SessionCard>,
  );
}
