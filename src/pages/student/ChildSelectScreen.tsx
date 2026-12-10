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

/** Teks kolom setelah anak dipilih, sesuai desain: "Nama, Kelas 5A". */
const labelAnak = (a: AnakPublik) => `${a.nama}, Kelas ${a.kelas}`;

/** Orang tua mengetik nama anak lalu memilihnya dari daftar siswa sekolah penyelenggara sesi. */
export default function ChildSelectScreen({ kode, initial, onBack, onSelect }: Props) {
  const [query, setQuery] = useState(initial ? labelAnak(initial) : "");
  const [selected, setSelected] = useState<AnakPublik | null>(initial);
  const [matches, setMatches] = useState<AnakPublik[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const q = query.trim();
  // Setelah anak dipilih, daftar ditutup dan pencarian berhenti sampai orang tua mengetik lagi.
  const mencari = selected === null && q.length >= MIN_HURUF;

  // Pencarian ke server ditunda 300 ms setelah berhenti mengetik.
  useEffect(() => {
    if (!mencari) {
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
  }, [kode, q, mencari]);

  return (
    <SessionCard>
      <CardHeading title="Pilih Data Anak" description="Ketik dan pilih data anak yang akan mengikuti skrining pada sesi ini" />

      <div className="mt-6">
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
            placeholder="Cari nama anak Anda..."
            className={`${sessionInputClass} bg-white`}
          />
        </SessionField>
        {/* Pencarian baru berjalan setelah beberapa huruf; beri tahu bila belum cukup. */}
        {q.length > 0 && q.length < MIN_HURUF && (
          <p className="mt-1.5 text-xs text-slate-400">Ketik minimal {MIN_HURUF} huruf nama anak.</p>
        )}

        {mencari && (
          <div className="mt-3 rounded-lg border border-slate-200 bg-white p-2">
            {error ? (
              <p className="px-3 py-2 text-xs text-red-700">{error}</p>
            ) : loading && matches.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-500">Mencari...</p>
            ) : matches.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-500">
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
                        setQuery(labelAnak(c));
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left text-sm text-slate-700 transition hover:bg-[#EAF0FE] hover:font-semibold hover:text-slate-900 focus-visible:bg-[#EAF0FE] focus-visible:outline-none"
                    >
                      {labelAnak(c)}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

      </div>

      <SessionActions onBack={onBack} disabled={!selected} onSubmit={() => selected && onSelect(selected)} />
    </SessionCard>
  );
}
