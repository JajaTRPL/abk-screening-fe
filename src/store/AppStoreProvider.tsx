import { useEffect, useState } from "react";
import { DEFAULT_SCHOOL } from "../data/mock";
import { SEED_ROSTER } from "../data/childrenMock";
import { seedSessions } from "../data/sessionMock";
import { INSTRUMENT_NAME, simulateFollowUp, simulateParentAnswers } from "../lib/dsm";
import type { School } from "../lib/school";
import { generateCode, type Child, type ScreeningSession, type SessionStudent } from "../lib/session";
import { newId } from "../lib/superadmin";
import { StoreContext, type AppStore } from "./context";

/** Nama siswa tiruan yang masuk ruang tunggu saat demo. */
const DEMO_JOINERS = ["Andi Pratama", "Budi Santoso", "Citra Lestari", "Dewi Rahmawati", "Eko Saputra"];
const SIM_TICK_MS = 2000;

/**
 * Penyimpanan data seluruh aplikasi selama backend belum ada. Semua data
 * hanya di memori dan kembali ke data awal ketika halaman di-refresh.
 */
export default function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [school, setSchool] = useState<School>(DEFAULT_SCHOOL);
  const [sessions, setSessions] = useState<ScreeningSession[]>(seedSessions);
  const [roster, setRoster] = useState<Child[]>(SEED_ROSTER);

  function patchSession(id: string, change: (s: ScreeningSession) => ScreeningSession) {
    setSessions((ss) => ss.map((s) => (s.id === id ? change(s) : s)));
  }

  // Demo: siswa tiruan bergabung ke ruang tunggu dan menyelesaikan tes satu per satu.
  useEffect(() => {
    const timer = setInterval(() => {
      setSessions((ss) =>
        ss.map((s) => {
          if (s.status === "menunggu" && s.simPendingJoins) {
            const nama = DEMO_JOINERS[DEMO_JOINERS.length - s.simPendingJoins];
            const joined: SessionStudent = {
              id: newId("stu"),
              nama,
              kelas: `${s.nama.match(/Kelas (\d+)/)?.[1] ?? ""}A`,
              status: "siap",
              answers: {},
              simulated: true,
            };
            return { ...s, simPendingJoins: s.simPendingJoins - 1, students: [...s.students, joined] };
          }
          if (s.status === "berjalan") {
            const next = s.students.find((st) => st.simulated && st.status === "mengerjakan");
            if (!next) return s;
            const answers = simulateParentAnswers();
            return {
              ...s,
              students: s.students.map((st) =>
                st === next ? { ...st, status: "selesai", answers, followUp: simulateFollowUp(answers) } : st,
              ),
            };
          }
          return s;
        }),
      );
    }, SIM_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const store: AppStore = {
    school,
    setSchool,

    sessions,
    createSession({ nama, tanggal }) {
      const session: ScreeningSession = {
        id: newId("ses"),
        kode: generateCode(sessions.map((s) => s.kode)),
        nama,
        instrumen: INSTRUMENT_NAME,
        tanggal,
        status: "menunggu",
        students: [],
        simPendingJoins: DEMO_JOINERS.length,
      };
      setSessions((ss) => [session, ...ss]);
      return session;
    },
    startSession(id) {
      patchSession(id, (s) => ({
        ...s,
        status: "berjalan",
        simPendingJoins: 0,
        students: s.students.map((st) => (st.status === "siap" ? { ...st, status: "mengerjakan" } : st)),
      }));
    },
    endSession(id) {
      patchSession(id, (s) => ({
        ...s,
        status: "selesai",
        simPendingJoins: 0,
        students: s.students.map((st) => (st.status === "selesai" ? st : { ...st, status: "tidak-selesai" })),
      }));
    },

    roster,
    addStudents(children) {
      const known = new Set(roster.map((c) => c.nisn));
      const fresh = children.filter((c) => !known.has(c.nisn) && known.add(c.nisn));
      setRoster((r) => [...r, ...fresh.map((c) => ({ ...c, id: newId("anak") }))]);
      return fresh.length;
    },

    findSession(kode) {
      const session = sessions.find((s) => s.kode === kode.trim().toUpperCase());
      if (!session) return { ok: false, error: "Kode sesi tidak ditemukan. Periksa kembali kode dari pihak sekolah." };
      if (session.status === "selesai") return { ok: false, error: "Sesi ini sudah diakhiri oleh pihak sekolah." };
      return { ok: true, sessionId: session.id };
    },
    joinSession(sessionId, child, wali) {
      const session = sessions.find((s) => s.id === sessionId);
      if (!session || session.status === "selesai") return { ok: false, error: "Sesi ini sudah diakhiri oleh pihak sekolah." };
      if (session.students.some((st) => st.childId === child.id))
        return { ok: false, error: "Data anak ini sudah terdaftar di sesi. Hubungi pihak sekolah bila ada kekeliruan." };
      const student: SessionStudent = {
        id: newId("stu"),
        nama: child.nama,
        kelas: child.kelas,
        childId: child.id,
        nisn: child.nisn,
        wali,
        status: session.status === "berjalan" ? "mengerjakan" : "siap",
        answers: {},
      };
      patchSession(session.id, (s) => ({ ...s, students: [...s.students, student] }));
      return { ok: true, sessionId: session.id, studentId: student.id };
    },
    beginAnswering(sessionId, studentId) {
      patchSession(sessionId, (s) => ({
        ...s,
        students: s.students.map((st) => (st.id === studentId ? { ...st, status: "mengerjakan" } : st)),
      }));
    },
    submitAnswers(sessionId, studentId, answers) {
      const session = sessions.find((s) => s.id === sessionId);
      if (!session || session.status === "selesai") return false;
      patchSession(sessionId, (s) => ({
        ...s,
        students: s.students.map((st) => (st.id === studentId ? { ...st, status: "selesai", answers } : st)),
      }));
      return true;
    },
    submitFollowUp(sessionId, studentId, instrumentId, answers) {
      patchSession(sessionId, (s) => ({
        ...s,
        students: s.students.map((st) =>
          st.id === studentId ? { ...st, followUp: { ...st.followUp, [instrumentId]: answers } } : st,
        ),
      }));
    },
  };

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}
