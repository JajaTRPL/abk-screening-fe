import { createContext, useContext } from "react";
import type { School } from "../lib/school";
import type { Child, Guardian, ScreeningSession } from "../lib/session";

export type FindSessionResult = { ok: true; sessionId: string } | { ok: false; error: string };

export type JoinResult =
  | { ok: true; sessionId: string; studentId: string }
  | { ok: false; error: string };

export interface AppStore {
  // --- Akun sekolah yang sedang login
  school: School;
  setSchool: (s: School) => void;

  // --- Sesi skrining sekolah
  sessions: ScreeningSession[];
  createSession: (input: { nama: string; tanggal: Date }) => ScreeningSession;
  startSession: (id: string) => void;
  endSession: (id: string) => void;

  // --- Daftar siswa sekolah
  roster: Child[];
  /** Menambah siswa; mengembalikan jumlah yang ditambahkan (NISN kembar dilewati). */
  addStudents: (children: Omit<Child, "id">[]) => number;

  // --- Orang tua/wali yang mengisi skrining untuk anak
  findSession: (kode: string) => FindSessionResult;
  joinSession: (sessionId: string, child: Child, wali: Guardian) => JoinResult;
  beginAnswering: (sessionId: string, studentId: string) => void;
  submitAnswers: (sessionId: string, studentId: string, answers: Record<string, number>) => boolean;
  submitFollowUp: (sessionId: string, studentId: string, instrumentId: string, answers: Record<string, number>) => void;
}

export const StoreContext = createContext<AppStore | null>(null);

export function useStore(): AppStore {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore harus dipakai di dalam <AppStoreProvider>");
  return store;
}
