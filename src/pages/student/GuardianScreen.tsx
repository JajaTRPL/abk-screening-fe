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
  const [hubungan, setHubungan] = useState<Hubungan | "">(initial?.hubungan ?? "");
  const [hpTouched, setHpTouched] = useState(false);

  const errors = {
    nama: nama.trim().length < 2 ? "Nama lengkap wajib diisi." : null,
    hp: !/^(08|628)\d{8,11}$/.test(hp) ? "Masukkan nomor HP yang valid, mis. 081234567890." : null,
  };
  // Tombol Lanjutkan aktif setelah semua isian valid dan hubungan dipilih.
  const lengkap = !errors.nama && !errors.hp && hubungan !== "";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!lengkap) return;
    onSubmit({ nama: nama.trim(), hp, hubungan });
  }

  return (
    <form onSubmit={submit} noValidate className="flex w-full justify-center">
      <SessionCard>
        <CardHeading
          title="Data Orang Tua/Wali"
          description="Masukkan informasi kontak orang tua atau wali yang mengisi skrining ini"
        />

        <div className="mt-6 space-y-4">
          <SessionField label="Nama Lengkap" htmlFor="wali-nama">
            <input id="wali-nama" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Masukkan nama Anda" className={`${sessionInputClass} bg-white`} />
          </SessionField>
          <SessionField label="Nomor HP/Whatsapp" htmlFor="wali-hp" error={hpTouched && hp ? errors.hp : null}>
            <input
              id="wali-hp"
              value={hp}
              inputMode="tel"
              maxLength={14}
              onChange={(e) => setHp(e.target.value.replace(/\D/g, ""))}
              onBlur={() => setHpTouched(true)}
              placeholder="contoh: 081234567890"
              className={`${sessionInputClass} bg-white`}
            />
            {!(hpTouched && hp && errors.hp) && (
              <p className="mt-1.5 text-xs text-slate-400">Cantumkan nomor WhatsApp aktif untuk keperluan komunikasi dengan pihak sekolah.</p>
            )}
          </SessionField>

          <fieldset>
            <legend className="text-xs font-medium text-slate-700">Hubungan dengan anak</legend>
            <div className="mt-2 space-y-2">
              {(Object.keys(HUBUNGAN) as Hubungan[]).map((h) => (
                <label key={h} className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="radio"
                    name="hubungan"
                    value={h}
                    checked={hubungan === h}
                    onChange={() => setHubungan(h)}
                    className="h-4 w-4 accent-[#3159DB]"
                  />
                  {HUBUNGAN[h]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <SessionActions onBack={onBack} disabled={!lengkap} />
      </SessionCard>
    </form>
  );
}
