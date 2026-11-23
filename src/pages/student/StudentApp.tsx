import { useState } from "react";
import SessionShell, { SessionCard, primaryButtonClass } from "../../components/layout/SessionShell";
import { CheckCircleIcon } from "../../components/ui/Icons";
import { FOLLOW_UP_INSTRUMENTS, INITIAL_SCREENING } from "../../data/parentScreening";
import { assignedInstruments } from "../../lib/dsm";
import type { Child, Guardian } from "../../lib/session";
import { useStore } from "../../store/context";
import ChildConfirmScreen from "./ChildConfirmScreen";
import ChildSelectScreen from "./ChildSelectScreen";
import ConsentScreen from "./ConsentScreen";
import { FollowUpListScreen, FollowUpReadyScreen } from "./FollowUpScreens";
import GuardianScreen from "./GuardianScreen";
import JoinScreen from "./JoinScreen";
import QuestionScreen from "./QuestionScreen";
import SessionConfirmScreen from "./SessionConfirmScreen";
import SubmitConfirmScreen from "./SubmitConfirmScreen";
import WaitingScreen from "./WaitingScreen";

type Step =
  | "join"
  | "session"
  | "child"
  | "child-confirm"
  | "guardian"
  | "consent"
  | "waiting"
  | "quiz"
  | "submit"
  | "followup-ready"
  | "followup"
  | "instrument"
  | "instrument-submit"
  | "done"
  | "closed";

/** Soal yang sedang dikerjakan: skrining awal atau salah satu instrumen tindak lanjut. */
interface Sheet {
  answers: Record<string, number>;
  index: number;
}

const EMPTY_SHEET: Sheet = { answers: {}, index: 0 };

/**
 * Alur orang tua/wali: kode sesi → konfirmasi sesi → pilih & konfirmasi anak →
 * data wali → persetujuan → ruang tunggu → skrining awal → tindak lanjut.
 */
export default function StudentApp({ onExit }: { onExit: () => void }) {
  const { school, roster, sessions, joinSession, beginAnswering, submitAnswers, submitFollowUp } = useStore();
  const [step, setStep] = useState<Step>("join");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [child, setChild] = useState<Child | null>(null);
  const [wali, setWali] = useState<Guardian | null>(null);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [screening, setScreening] = useState<Sheet>(EMPTY_SHEET);
  const [instrumentId, setInstrumentId] = useState<string | null>(null);
  const [instrumentSheet, setInstrumentSheet] = useState<Sheet>(EMPTY_SHEET);

  const session = sessions.find((s) => s.id === sessionId);
  const student = session?.students.find((s) => s.id === studentId);
  const instrument = FOLLOW_UP_INSTRUMENTS.find((i) => i.id === instrumentId);
  const instruments = assignedInstruments(screening.answers);

  function go(next: Step) {
    setStep(next);
    window.scrollTo({ top: 0 });
  }

  if (step === "join" || !session) {
    return (
      <SessionShell header={false}>
        <JoinScreen
          onBack={onExit}
          onFound={(id) => {
            setSessionId(id);
            go("session");
          }}
        />
      </SessionShell>
    );
  }

  // Sebelum terdaftar, bilah atas menampilkan kode sesi; setelahnya berupa pil "Sesi Aktif".
  const preJoin = (content: React.ReactNode) => (
    <SessionShell title={`Kenali Potensi Anak — Sesi ${session.kode}`}>{content}</SessionShell>
  );
  const joined = (content: React.ReactNode, centered = true) => (
    <SessionShell badge={`Sesi Aktif: ${session.kode}`} centered={centered}>
      {content}
    </SessionShell>
  );

  switch (step) {
    case "session":
      return preJoin(<SessionConfirmScreen session={session} onBack={() => go("join")} onConfirm={() => go("child")} />);

    case "child":
      return preJoin(
        <ChildSelectScreen
          roster={roster}
          registeredIds={session.students.flatMap((s) => (s.childId ? [s.childId] : []))}
          initial={child}
          onBack={() => go("session")}
          onSelect={(c) => {
            setChild(c);
            go("child-confirm");
          }}
        />,
      );

    case "child-confirm":
      return preJoin(<ChildConfirmScreen child={child!} onBack={() => go("child")} onConfirm={() => go("guardian")} />);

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
          error={joinError}
          onBack={() => go("guardian")}
          onAgree={() => {
            const res = joinSession(session.id, child!, wali!);
            if (!res.ok) {
              setJoinError(res.error);
              return;
            }
            setJoinError(null);
            setStudentId(res.studentId);
            go("waiting");
          }}
        />,
      );
  }

  if (!student) return null;

  switch (step) {
    case "waiting":
      return joined(
        <WaitingScreen
          rows={[
            { label: "Nama Sekolah", value: school.nama },
            { label: "Nama Sesi", value: session.nama },
            { label: "Nama Anak", value: student.nama },
            { label: "Kelas", value: student.kelas },
          ]}
          started={session.status === "berjalan"}
          onStart={() => {
            beginAnswering(session.id, student.id);
            go("quiz");
          }}
        />,
      );

    case "quiz":
      return joined(
        <QuestionScreen
          title={INITIAL_SCREENING.nama}
          questions={INITIAL_SCREENING.questions}
          answers={screening.answers}
          index={screening.index}
          onAnswer={(qid, choice) => setScreening((s) => ({ ...s, answers: { ...s.answers, [qid]: choice } }))}
          onNavigate={(index) => setScreening((s) => ({ ...s, index }))}
          onFinish={() => go("submit")}
        />,
        false,
      );

    case "submit":
      return joined(
        <SubmitConfirmScreen
          answered={Object.keys(screening.answers).length}
          total={INITIAL_SCREENING.questions.length}
          onReview={() => go("quiz")}
          onSubmit={() => {
            if (!submitAnswers(session.id, student.id, screening.answers)) go("closed");
            // Tanpa domain yang memenuhi ambang, skrining selesai di Level 1.
            else go(instruments.length > 0 ? "followup-ready" : "done");
          }}
        />,
      );

    case "followup-ready":
      return joined(<FollowUpReadyScreen onOpen={() => go("followup")} />);

    case "followup":
      return joined(
        <FollowUpListScreen
          instruments={instruments}
          doneIds={Object.keys(student.followUp ?? {})}
          onStart={(id) => {
            setInstrumentId(id);
            setInstrumentSheet(EMPTY_SHEET);
            go("instrument");
          }}
          onFinish={() => go("done")}
        />,
      );

    case "instrument":
      return joined(
        <QuestionScreen
          title={instrument!.nama}
          questions={instrument!.questions}
          answers={instrumentSheet.answers}
          index={instrumentSheet.index}
          onAnswer={(qid, choice) => setInstrumentSheet((s) => ({ ...s, answers: { ...s.answers, [qid]: choice } }))}
          onNavigate={(index) => setInstrumentSheet((s) => ({ ...s, index }))}
          onFinish={() => go("instrument-submit")}
        />,
        false,
      );

    case "instrument-submit":
      return joined(
        <SubmitConfirmScreen
          answered={Object.keys(instrumentSheet.answers).length}
          total={instrument!.questions.length}
          onReview={() => go("instrument")}
          onSubmit={() => {
            submitFollowUp(session.id, student.id, instrument!.id, instrumentSheet.answers);
            go("followup");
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
      <h1 className="mt-6 text-2xl font-bold text-slate-900">{done ? "Terima kasih!" : "Sesi sudah diakhiri"}</h1>
      <p className="mt-3 leading-relaxed text-slate-500">
        {done
          ? `Seluruh skrining untuk ${student.nama} sudah terkirim. Pihak sekolah akan menghubungi Anda bila diperlukan tindak lanjut.`
          : "Pihak sekolah sudah mengakhiri sesi sebelum jawaban terkirim. Silakan hubungi pihak sekolah."}
      </p>
      <button onClick={onExit} className={`${primaryButtonClass} mt-8 w-full`}>
        Selesai
      </button>
    </SessionCard>,
  );
}
