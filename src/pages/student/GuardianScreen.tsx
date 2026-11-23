import { useState } from "react";
import {
  CardHeading,
  SessionActions,
  SessionCard,
  SessionField,
  sessionInputClass,
} from "../../components/layout/SessionShell";
import { HUBUNGAN, type Hubungan } from "../../lib/publicApi";

/** Orang tua/wali yang mengisi skrining atas nama anak. */
export interface Guardian {
  nama: string;
  hp: string;
  hubungan: Hubungan;
}

interface Props {
  initial: Guardian | null;
  onBack: () => void;
  onSubmit: (wali: Guardian) => void;
}

export default function GuardianScreen({ initial, onBack, onSubmit }: Props) {
  const [nama, setNama] = useState(initial?.nama ?? "");
  const [hp, setHp] = useState(initial?.hp ?? "");
  const [hubungan, setHubungan] = useState<Hubungan>(initial?.hubungan ?? "orang_tua");
  const [touched, setTouched] = useState(false);

  const errors = {
    nama: nama.trim().length < 2 ? "Nama lengkap wajib diisi." : null,
    hp: !/^(08|628)\d{8,11}$/.test(hp) ? "Masukkan nomor HP yang valid, mis. 081234567890." : null,
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.nama || errors.hp) return;
    onSubmit({ nama: nama.trim(), hp, hubungan });
  }

  return (
    <form onSubmit={submit} noValidate className="flex w-full justify-center">
      <SessionCard>
        <CardHeading
          title="Data Orang Tua/Wali"
          description="Masukkan informasi kontak orang tua atau wali yang mengisi skrining ini"
        />

        <div className="mt-8 space-y-6">
          <SessionField label="Nama Lengkap" htmlFor="wali-nama" error={touched ? errors.nama : null}>
            <input id="wali-nama" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Budi Santoso" className={sessionInputClass} />
          </SessionField>
          <SessionField label="Nomor HP/Whatsapp" htmlFor="wali-hp" error={touched ? errors.hp : null}>
            <input
              id="wali-hp"
              value={hp}
              inputMode="tel"
              maxLength={14}
              onChange={(e) => setHp(e.target.value.replace(/\D/g, ""))}
              placeholder="081234567890"
              className={sessionInputClass}
            />
          </SessionField>

          <fieldset>
            <legend className="text-sm font-semibold text-slate-600">Hubungan dengan anak</legend>
            <div className="mt-3 space-y-3">
              {(Object.keys(HUBUNGAN) as Hubungan[]).map((h) => (
                <label key={h} className="flex w-fit cursor-pointer items-center gap-3 text-slate-700">
                  <input
                    type="radio"
                    name="hubungan"
                    value={h}
                    checked={hubungan === h}
                    onChange={() => setHubungan(h)}
                    className="h-5 w-5 accent-slate-900"
                  />
                  {HUBUNGAN[h]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <SessionActions onBack={onBack} />
      </SessionCard>
    </form>
  );
}
