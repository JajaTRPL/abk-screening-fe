import { useState } from "react";
import {
  CardHeading,
  SessionActions,
  SessionCard,
  SessionField,
  sessionInputClass,
} from "../../components/layout/SessionShell";
import type { Child } from "../../lib/session";

interface Props {
  roster: Child[];
  /** Anak yang sudah terdaftar di sesi ini dan tidak bisa dipilih lagi. */
  registeredIds: string[];
  initial: Child | null;
  onBack: () => void;
  onSelect: (child: Child) => void;
}

const MAX_SUGGESTIONS = 6;

/** Orang tua mengetik nama anak lalu memilihnya dari daftar siswa sekolah. */
export default function ChildSelectScreen({ roster, registeredIds, initial, onBack, onSelect }: Props) {
  const [query, setQuery] = useState(initial?.nama ?? "");
  const [selected, setSelected] = useState<Child | null>(initial);

  const q = query.trim().toLowerCase();
  const matches = q.length >= 2 ? roster.filter((c) => c.nama.toLowerCase().includes(q)).slice(0, MAX_SUGGESTIONS) : [];

  return (
    <SessionCard>
      <CardHeading
        title="Pilih Data Anak"
        description="Ketik dan pilih data anak yang akan mengikuti skrining pada sesi ini"
      />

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
            placeholder="Ketik minimal 2 huruf nama anak"
            className={`${sessionInputClass} bg-white`}
          />
        </SessionField>

        {q.length >= 2 && (
          <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
            {matches.length === 0 ? (
              <p className="px-3 py-2 text-sm text-slate-500">
                Data anak tidak ditemukan. Periksa ejaan nama atau hubungi pihak sekolah.
              </p>
            ) : (
              <ul className="space-y-1" role="listbox" aria-label="Daftar anak">
                {matches.map((c) => {
                  const registered = registeredIds.includes(c.id);
                  const active = selected?.id === c.id;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        disabled={registered}
                        onClick={() => {
                          setSelected(c);
                          setQuery(c.nama);
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-md px-4 py-3 text-left transition ${
                          active
                            ? "bg-brand-50 font-semibold text-slate-900"
                            : "text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-transparent"
                        }`}
                      >
                        <span>
                          {c.nama} — Kelas {c.kelas}
                        </span>
                        {registered && <span className="text-xs">Sudah terdaftar</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      <SessionActions onBack={onBack} disabled={!selected} onSubmit={() => selected && onSelect(selected)} />
    </SessionCard>
  );
}
