import { useEffect, useRef, useState } from "react";
import { SessionCard, primaryButtonClass, sessionInputClass } from "../../components/layout/SessionShell";
import { InfoIcon } from "../../components/ui/Icons";
import PlayIllustration from "../../components/ui/PlayIllustration";
import { errorMessage } from "../../lib/api";
import { validasiSesi, type SesiPublik } from "../../lib/publicApi";

interface Props {
  onBack: () => void;
  onFound: (sesi: SesiPublik) => void;
  /** Kode dari tautan undangan; langsung diperiksa tanpa perlu diketik. */
  kodeAwal?: string | null;
}

/** Orang tua/wali memasukkan kode sesi yang diberikan pihak sekolah. */
export default function JoinScreen({ onBack, onFound, kodeAwal }: Props) {
  const [kode, setKode] = useState(kodeAwal ?? "");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const otomatis = useRef(false);

  async function periksa(k: string) {
    if (k.trim().length !== 6) {
      setError("Kode sesi terdiri dari 6 karakter.");
      return;
    }
    setChecking(true);
    try {
      onFound(await validasiSesi(k));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setChecking(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    void periksa(kode);
  }

  // Dibuka dari tautan undangan: kode langsung diperiksa sekali (ref mencegah dobel di StrictMode).
  useEffect(() => {
    if (!kodeAwal || otomatis.current) return;
    otomatis.current = true;
    void periksa(kodeAwal);
  }, [kodeAwal]);

  const lengkap = kode.length === 6;

  return (
    <form onSubmit={submit} noValidate className="w-full max-w-md">
      <SessionCard className="max-w-md text-center">
        <PlayIllustration className="mx-auto h-auto w-full max-w-xs" />

        <h1 className="mt-4 text-lg font-bold text-slate-900 sm:mt-5 sm:text-xl">Ikuti Skrining</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
          Masukkan kode sesi yang diberikan oleh pihak sekolah untuk mengisi skrining bagi anak Anda
        </p>

        <label htmlFor="join-kode" className="mt-6 block text-left text-xs font-medium text-slate-700">
          Kode Sesi
        </label>
        <input
          id="join-kode"
          value={kode}
          maxLength={6}
          autoComplete="off"
          autoFocus
          onChange={(e) => {
            setKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
            setError(null);
          }}
          placeholder="Masukkan Kode Sesi"
          className={`${sessionInputClass} mt-1.5 py-3 text-center ${kode ? "text-lg font-bold tracking-widest" : "text-base"}`}
        />
        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-left text-sm text-red-700">{error}</p>}

        {/* Tombol aktif setelah 6 karakter kode terisi. */}
        <button type="submit" disabled={!lengkap || checking} className={`${primaryButtonClass} mt-3 w-full`}>
          {checking ? "Memeriksa kode..." : "Gabung Sesi"}
        </button>

        <div className="mt-5 flex gap-2.5 rounded-xl bg-[#EAF0FE] p-4 text-left sm:mt-6">
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#3159DB]" />
          <div>
            <p className="text-xs font-semibold text-slate-900">Perlu Diketahui</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Skrining ini merupakan pemeriksaan awal, <strong>bukan diagnosis</strong>. Hasil skrining tidak menggantikan asesmen
              oleh psikolog atau dokter.
            </p>
          </div>
        </div>
      </SessionCard>

      <button type="button" onClick={onBack} className="mx-auto mt-5 block text-xs text-slate-500 hover:text-slate-700">
        ← Kembali ke halaman masuk
      </button>
    </form>
  );
}
