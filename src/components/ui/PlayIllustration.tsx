/** Ilustrasi "Learn & Play" di halaman gabung sesi. */
export default function PlayIllustration({ className = "" }: { className?: string }) {
  const letters: [string, string][] = [
    ["L", "#ef4444"], ["E", "#f97316"], ["A", "#eab308"], ["R", "#22c55e"], ["N", "#3b82f6"],
  ];
  const play: [string, string][] = [["P", "#ef4444"], ["L", "#f97316"], ["A", "#22c55e"], ["Y", "#3b82f6"]];

  return (
    <svg viewBox="0 0 480 190" className={className} role="img" aria-label="Ilustrasi belajar dan bermain">
      {/* Judul */}
      <g fontFamily="'Comic Sans MS', 'Segoe Print', cursive" fontSize="24" fontWeight="600" textAnchor="middle">
        {letters.map(([c, color], i) => (
          <text key={`l${i}`} x={180 + i * 13} y="30" fill={color}>{c}</text>
        ))}
        <text x="247" y="30" fill="#1e293b">&amp;</text>
        {play.map(([c, color], i) => (
          <text key={`p${i}`} x={266 + i * 13} y="30" fill={color}>{c}</text>
        ))}
      </g>

      {/* Jejak titik-titik */}
      <path d="M70 140c30-70 70-60 90-30s50 40 70 0 60-60 90-10 50 40 80-10" fill="none" stroke="#334155" strokeWidth="1.2" strokeDasharray="2 4" />

      {/* Balok A */}
      <g transform="rotate(-12 70 85)">
        <rect x="48" y="62" width="44" height="44" rx="8" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="2" />
        <text x="70" y="96" textAnchor="middle" fontSize="30" fontWeight="700" fill="#dbeafe" stroke="#1e3a8a" strokeWidth="1">A</text>
      </g>
      {/* Balok B */}
      <g transform="rotate(-10 150 140)">
        <rect x="124" y="116" width="50" height="46" rx="6" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
        <rect x="134" y="124" width="30" height="30" rx="4" fill="#fca5a5" stroke="#7f1d1d" strokeWidth="1.5" />
        <text x="149" y="148" textAnchor="middle" fontSize="22" fontWeight="700" fill="#b91c1c">B</text>
      </g>
      {/* Matahari */}
      <g>
        <g stroke="#f59e0b" strokeWidth="3" strokeLinecap="round">
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i * Math.PI) / 5;
            return <line key={i} x1={145 + Math.cos(a) * 24} y1={50 + Math.sin(a) * 24} x2={145 + Math.cos(a) * 30} y2={50 + Math.sin(a) * 30} />;
          })}
        </g>
        <circle cx="145" cy="50" r="19" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
        <path d="M138 53q7 6 14 0" fill="none" stroke="#78350f" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      {/* Pensil */}
      <g transform="rotate(40 240 100)">
        <rect x="228" y="40" width="24" height="92" fill="#fbbf24" stroke="#92400e" strokeWidth="2" />
        <rect x="228" y="30" width="24" height="12" rx="3" fill="#f87171" stroke="#92400e" strokeWidth="2" />
        <path d="M228 132l12 26 12-26z" fill="#fde68a" stroke="#92400e" strokeWidth="2" />
        <path d="M236 150l4 8 4-8z" fill="#334155" />
      </g>
      {/* Segitiga */}
      <path d="M360 65l-22 38h44z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="353" cy="92" r="4" fill="#3b82f6" /><circle cx="367" cy="92" r="4" fill="#22c55e" />
      {/* Kotak hijau */}
      <g transform="rotate(-12 412 45)">
        <rect x="392" y="25" width="40" height="40" rx="7" fill="#22c55e" stroke="#14532d" strokeWidth="2" />
        <path d="M404 48q8 6 16 0" fill="none" stroke="#14532d" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      {/* Balok 1 */}
      <rect x="320" y="122" width="40" height="40" rx="6" fill="#fcd34d" stroke="#b45309" strokeWidth="2" />
      <text x="340" y="153" textAnchor="middle" fontSize="28" fontWeight="700" fill="#f59e0b" stroke="#b45309" strokeWidth="1">1</text>
      {/* Lingkaran tersenyum */}
      <circle cx="400" cy="120" r="20" fill="#fde047" stroke="#1d4ed8" strokeWidth="4" />
      <path d="M392 124q8 6 16 0" fill="none" stroke="#78350f" strokeWidth="1.5" strokeLinecap="round" />

      {/* Bintang */}
      {[
        [95, 45, "#facc15", 10], [62, 135, "#facc15", 11], [190, 70, "#facc15", 11], [320, 50, "#facc15", 11],
        [100, 95, "#3b82f6", 8], [270, 145, "#3b82f6", 10], [315, 95, "#3b82f6", 8], [440, 90, "#ef4444", 12],
        [355, 145, "#ef4444", 6], [178, 158, "#f97316", 5],
      ].map(([x, y, color, r], i) => (
        <path key={i} d={star(x as number, y as number, r as number)} fill={color as string} stroke="#334155" strokeWidth="1" strokeLinejoin="round" />
      ))}
      {/* Titik warna-warni */}
      {[
        [40, 120, "#facc15"], [52, 150, "#ef4444"], [200, 135, "#22c55e"], [215, 75, "#1e293b"],
        [345, 40, "#ef4444"], [445, 60, "#3b82f6"], [430, 140, "#3b82f6"], [280, 175, "#3b82f6"],
      ].map(([x, y, color], i) => (
        <circle key={i} cx={x as number} cy={y as number} r="3.5" fill={color as string} />
      ))}
    </svg>
  );
}

function star(cx: number, cy: number, r: number) {
  return (
    Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      return `${i ? "L" : "M"}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
    }).join("") + "Z"
  );
}
