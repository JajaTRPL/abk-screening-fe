import { useState } from "react";

export interface DonutSlice {
  id: number;
  label: string;
  value: number;
}

/**
 * 13 warna kategori, diurutkan supaya setiap pasangan segmen yang bersebelahan (termasuk
 * segmen terakhir dengan segmen pertama) tetap mudah dibedakan, juga oleh pembaca buta warna
 * (dicek dengan validator palet dataviz: ΔE CVD ≥ 12,9, ΔE normal ≥ 21,7). Warna mengikuti
 * urutan domain, jadi satu domain selalu berwarna sama.
 */
const PALETTE = [
  "#3159DB", // biru (brand)
  "#D97706", // amber
  "#A855F7", // ungu
  "#F97316", // oranye
  "#7C3AED", // violet
  "#E11D48", // rose
  "#84CC16", // lime
  "#DC2626", // merah
  "#0D9488", // teal
  "#CA8A04", // kuning tua
  "#DB2777", // pink
  "#0EA5E9", // biru langit
  "#16A34A", // hijau
];

const SIZE = 200;
const R = 78; // jari-jari tengah cincin
const STROKE = 26;
const GAP_DEG = 1.6; // celah antarsegmen

function polar(deg: number, r = R) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: SIZE / 2 + r * Math.cos(rad), y: SIZE / 2 + r * Math.sin(rad) };
}

function arc(start: number, end: number) {
  const a = polar(start);
  const b = polar(end);
  const large = end - start > 180 ? 1 : 0;
  return `M ${a.x} ${a.y} A ${R} ${R} 0 ${large} 1 ${b.x} ${b.y}`;
}

/** Diagram donat persebaran soal per domain, dengan tooltip saat segmen disorot. */
export default function DomainDonut({ slices, unit = "Pertanyaan" }: { slices: DonutSlice[]; unit?: string }) {
  const [active, setActive] = useState<number | null>(null);
  const total = slices.reduce((n, s) => n + s.value, 0);
  const gap = slices.length > 1 ? GAP_DEG : 0;

  let cursor = 0;
  const segs = slices.map((s, i) => {
    const sweep = (s.value / total) * 360;
    const start = cursor + gap / 2;
    const end = cursor + sweep - gap / 2;
    cursor += sweep;
    return { ...s, color: PALETTE[i % PALETTE.length], start, end, pct: Math.round((s.value / total) * 100) };
  });
  const current = segs.find((s) => s.id === active) ?? null;

  return (
    <div className="relative mx-auto w-full max-w-[260px]">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full" role="img" aria-label={`Persebaran ${total} ${unit.toLowerCase()} per domain`}>
        {segs.map((s) =>
          slices.length === 1 ? (
            <circle key={s.id} cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={s.color} strokeWidth={STROKE} />
          ) : (
            <path
              key={s.id}
              d={arc(s.start, s.end)}
              fill="none"
              stroke={s.color}
              strokeWidth={active === s.id ? STROKE + 6 : STROKE}
              opacity={active === null || active === s.id ? 1 : 0.35}
              tabIndex={0}
              aria-label={`${s.label}: ${s.value} dari ${total} (${s.pct}%)`}
              onMouseEnter={() => setActive(s.id)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(s.id)}
              onBlur={() => setActive(null)}
              className="cursor-pointer outline-none transition-[opacity,stroke-width] duration-150"
            />
          ),
        )}
        <text x="50%" y="48%" textAnchor="middle" className="fill-slate-900 text-[30px] font-semibold">
          {total}
        </text>
        <text x="50%" y="60%" textAnchor="middle" className="fill-slate-500 text-[10px]">
          {unit}
        </text>
      </svg>

      {current && (
        <div
          role="status"
          className="pointer-events-none absolute -top-1 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-md"
        >
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: current.color }} />
          <span className="font-medium text-slate-800">{current.label}</span>
          <span className="text-slate-400">
            {current.value}/{total} · {current.pct}%
          </span>
        </div>
      )}

      {/* Versi tabel untuk pembaca layar. */}
      <table className="sr-only">
        <caption>Persebaran soal per domain</caption>
        <thead>
          <tr>
            <th>Domain</th>
            <th>Jumlah soal</th>
            <th>Persentase</th>
          </tr>
        </thead>
        <tbody>
          {segs.map((s) => (
            <tr key={s.id}>
              <td>{s.label}</td>
              <td>{s.value}</td>
              <td>{s.pct}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
