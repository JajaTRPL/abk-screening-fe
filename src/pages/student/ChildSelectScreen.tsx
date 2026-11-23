import { useEffect, useState } from "react";
import {
  CardHeading,
  SessionActions,
  SessionCard,
  SessionField,
  sessionInputClass,
} from "../../components/layout/SessionShell";
import { errorMessage } from "../../lib/api";
import { cariAnak, type AnakPublik } from "../../lib/publicApi";

interface Props {
  kode: string;
  initial: AnakPublik | null;
  onBack: () => void;
  onSelect: (anak: AnakPublik) => void;
}

const MIN_HURUF = 3;

/** Orang tua mengetik nama anak lalu memilihnya dari daftar siswa sekolah penyelenggara sesi. */
export default function ChildSelectScreen({ kode, initial, onBack, onSelect }: Props) {
  const [query, setQuery] = useState(initial?.nama ?? "");
  const [selected, setSelected] = useState<AnakPublik | null>(initial);
  const [matches, setMatches] = useState<AnakPublik[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const q = query.trim();

  // Pencarian ke server ditunda 300 ms setelah berhenti mengetik.
  useEffect(() => {
    if (q.length < MIN_HURUF) {
      setMatches([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      setError(null);
      cariAnak(kode, q, ctrl.signal)
        .then(setMatches)
        .catch((err) => {
          if (!ctrl.signal.aborted) setError(errorMessage(err));
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setLoading(false);
        });
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [kode, q]);

  return (
    <SessionCard>
      <CardHeading title="Pilih Data Anak" description="Ketik dan pilih data anak yang akan mengikuti skrining pada sesi ini" />

      <div className="mt-8">
        <SessionField label="Nama Lengkap" htmlFor="child-search">
          <input
            id="child-search"
            value={query}
            autoComplete="off"
            autoFocus
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(null);
            }}
            placeholder={`Ketik minimal ${MIN_HURUF} huruf nama anak`}
            className={`${sessionInputClass} bg-white`}
          />
        </SessionField>

        {q.length >= MIN_HURUF && !selected && (
          <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
            {error ? (
              <p className="px-3 py-2 text-sm text-red-700">{error}</p>
            ) : loading && matches.length === 0 ? (
              <p className="px-3 py-2 text-sm text-slate-500">Mencari...</p>
            ) : matches.length === 0 ? (
              <p className="px-3 py-2 text-sm text-slate-500">
                Data anak tidak ditemukan. Periksa ejaan nama atau hubungi pihak sekolah.
              </p>
            ) : (
              <ul className="space-y-1" role="listbox" aria-label="Daftar anak">
                {matches.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => {
                        setSelected(c);
                        setQuery(c.nama);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-md px-4 py-3 text-left text-slate-700 transition hover:bg-slate-50"
                    >
                      {c.nama} — Kelas {c.kelas}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {selected && (
          <p className="mt-3 rounded-lg bg-brand-50 px-4 py-3 font-semibold text-slate-900">
            {selected.nama} — Kelas {selected.kelas}
          </p>
        )}
      </div>

      <SessionActions onBack={onBack} disabled={!selected} onSubmit={() => selected && onSelect(selected)} />
    </SessionCard>
  );
}
