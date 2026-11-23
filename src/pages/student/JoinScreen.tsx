import { useState } from "react";
import { SessionCard, primaryButtonClass, sessionInputClass } from "../../components/layout/SessionShell";
import PlayIllustration from "../../components/ui/PlayIllustration";
import { errorMessage } from "../../lib/api";
import { validasiSesi, type SesiPublik } from "../../lib/publicApi";

interface Props {
  onBack: () => void;
  onFound: (sesi: SesiPublik) => void;
}

/** Orang tua/wali memasukkan kode sesi yang diberikan pihak sekolah. */
export default function JoinScreen({ onBack, onFound }: Props) {
  const [kode, setKode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (kode.trim().length !== 6) {
      setError("Kode sesi terdiri dari 6 karakter.");
      return;
    }
    setChecking(true);
    try {
      onFound(await validasiSesi(kode));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setChecking(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="w-full max-w-xl">
      <SessionCard className="max-w-xl text-center">
        <PlayIllustration className="mx-auto h-auto w-full max-w-md" />

        <h1 className="mt-8 text-2xl font-bold text-slate-900 sm:text-3xl">Ikuti Skrining</h1>
        <p className="mt-3 leading-relaxed text-slate-500">
          Masukkan kode sesi yang diberikan oleh pihak sekolah untuk mengisi skrining bagi anak Anda
        </p>

        <label htmlFor="join-kode" className="mt-10 block text-left text-sm font-semibold text-slate-600">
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
          placeholder="ABC123"
          className={`${sessionInputClass} mt-2 py-5 text-center text-3xl font-bold tracking-wider`}
        />
        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-left text-sm text-red-700">{error}</p>}

        <button type="submit" disabled={checking} className={`${primaryButtonClass} mt-5 w-full py-4 text-lg`}>
          {checking ? "Memeriksa kode..." : "Gabung Sesi"}
        </button>
      </SessionCard>

      <button type="button" onClick={onBack} className="mx-auto mt-6 block text-sm text-slate-500 hover:text-slate-700">
        ← Kembali ke halaman masuk
      </button>
    </form>
  );
}
