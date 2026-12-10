import heroChild from "../../assets/hero-child.jpg";
import logo from "../../assets/logo.png";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, InfoIcon } from "../../components/ui/Icons";

interface Props {
  onStart: () => void;
}

interface Point {
  judul: string;
  isi: string;
}

const INFO: Point[] = [
  {
    judul: "Tujuan skrining",
    isi: "Membantu mengidentifikasi area perkembangan, perilaku, atau suasana hati anak yang mungkin memerlukan perhatian lebih lanjut.",
  },
  {
    judul: "Batasan hasil",
    isi: "Hasil skrining bukan diagnosis. Hasil hanya menunjukkan apakah ada indikasi yang perlu ditelusuri lebih lanjut oleh guru atau tenaga profesional.",
  },
  {
    judul: "Penggunaan data",
    isi: "Data yang dikumpulkan digunakan untuk keperluan skrining, pengolahan hasil, dan membantu sekolah menentukan langkah tindak lanjut yang sesuai bagi anak.",
  },
  {
    judul: "Akses data",
    isi: "Data skrining hanya dapat diakses oleh pihak sekolah yang berwenang untuk keperluan tindak lanjut, dan tidak dibagikan kepada pihak lain tanpa persetujuan Anda.",
  },
  {
    judul: "Tindak lanjut",
    isi: "Apabila hasil skrining menunjukkan area yang perlu diperhatikan, pihak sekolah dapat menghubungi orang tua/wali untuk mendiskusikan langkah selanjutnya, termasuk rujukan ke tenaga profesional bila diperlukan.",
  },
];

const ALUR: Point[] = [
  {
    judul: "Gabung sesi",
    isi: "Masukkan kode sesi dari sekolah. Skrining ini gratis dan tanpa pendaftaran, tetapi kode sesi tetap diperlukan untuk memulai.",
  },
  {
    judul: "Cari data dan persetujuan",
    isi: "Konfirmasi informasi sekolah, pilih anak yang terdaftar, dan isi data orang tua/wali. Baca tujuan, batasan, serta penggunaan data sebelum memberi persetujuan.",
  },
  {
    judul: "Isi daftar skrining",
    isi: "Jawab seluruh pertanyaan sesuai kondisi anak dan periode waktu instrumen. Setelah selesai, kirim jawaban agar proses dapat dilanjutkan.",
  },
  {
    judul: "Lanjutkan (bila ada penugasan)",
    isi: "Jika sekolah menetapkan instrumen lanjutan, daftar instrumen akan muncul untuk dikerjakan. Jika tidak ada, pengisian selesai dan halaman dapat ditutup.",
  },
];

const PERSIAPAN: Point[] = [
  {
    judul: "Kode sesi dari sekolah",
    isi: "Pastikan kode sesi sudah diterima dari pihak sekolah sebelum memulai skrining.",
  },
  {
    judul: "Data anak yang terdaftar",
    isi: "Pastikan data anak sudah terdaftar dan dapat dipilih pada langkah berikutnya.",
  },
  {
    judul: "Data orang tua/wali",
    isi: "Siapkan nama lengkap, nomor HP/WhatsApp, dan hubungan Anda dengan anak.",
  },
  {
    judul: "Waktu dan instrumen",
    isi: "Jumlah pertanyaan mengikuti instrumen sekolah. Sediakan waktu cukup untuk menjawab seluruh pertanyaan sesuai periode waktu instrumen.",
  },
];

const NAV = [
  { href: "#sebelum-memulai", label: "Sebelum memulai" },
  { href: "#alur-skrining", label: "Alur skrining" },
  { href: "#persiapan", label: "Persiapan" },
];

/** Tiap bagian setinggi satu layar (dikurangi header h-14) dan menjadi titik snap scroll di layar besar. */
const SCREEN = "flex scroll-mt-14 flex-col justify-center lg:min-h-[calc(100svh-3.5rem)] lg:snap-start";

export default function HeroScreen({ onStart }: Props) {
  return (
    <div className="h-svh overflow-y-auto scroll-smooth bg-paper text-ink lg:snap-y lg:snap-mandatory">
      <header className="sticky top-0 z-20 border-b font-inter border-slate-200/70 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-8 text-sm">
            {NAV.map((n, i) => {
              const last = i === NAV.length - 1;
              return (
                <a
                  key={n.href}
                  href={n.href}
                  className={`items-center gap-2 transition hover:text-wordmark ${
                    last ? "flex font-medium text-wordmark" : "hidden text-[#526079] md:flex"
                  }`}
                >
                  {n.label}
                  {last && <ChevronDownIcon className="h-4 w-4" />}
                </a>
              );
            })}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className={`${SCREEN} mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-8`}>
          <div className="grid w-full items-center gap-10 lg:grid-cols-2">
            <div>
              <Eyebrow className="text-[#3159DB]">Gratis · Tanpa Pendaftaran</Eyebrow>
              <h1 className="mt-5 font-lora text-5xl leading-[1.1] font-medium tracking-tight text-wordmark sm:text-6xl xl:text-7xl lg:[@media(max-height:760px)]:text-5xl">
                Kenali Potensi Belajar Anak
              </h1>
              <p className="mt-5 max-w-lg font-inter text-lg lg:[@media(max-height:760px)]:mt-3 lg:[@media(max-height:760px)]:text-base leading-relaxed text-[#526079]">
                Skrining awal kemampuan kognitif anak usia 6–12 tahun untuk mengidentifikasi area
                perkembangan yang membutuhkan perhatian lebih lanjut.
              </p>
              <StartCta onStart={onStart} />
            </div>

            <figure>
              <figcaption className="mb-2 flex items-center justify-between gap-4 font-inter">
                <span className="text-[11px] font-bold tracking-widest text-[#3159DB] uppercase">
                  Skrining Online
                </span>
                <span className="text-sm text-[#526079]">Usia 6–12 tahun</span>
              </figcaption>
              <div className="overflow-hidden rounded-2xl bg-slate-100 shadow-sm">
                <img
                  src={heroChild}
                  alt="Anak bermain balok warna-warni sambil memegang lampu ide"
                  className="aspect-[4/3] w-full object-cover object-[50%_40%] lg:max-h-[46svh] lg:[@media(max-height:760px)]:max-h-[36svh]"
                />
              </div>
            </figure>
          </div>

          <div className="mt-10 flex w-full gap-3 rounded-xl bg-[#EAF0FE] px-5 py-4 font-inter sm:px-6 lg:mt-8 lg:[@media(max-height:760px)]:mt-5 lg:[@media(max-height:760px)]:py-3">
            <InfoIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#3159DB]" />
            <div className="space-y-1 text-sm leading-relaxed text-[#526079] lg:[@media(max-height:760px)]:space-y-0.5 lg:[@media(max-height:760px)]:text-[13px] lg:[@media(max-height:760px)]:leading-snug">
              <p className="font-semibold text-wordmark">Informasi Penting</p>
              <p>
                Skrining ini merupakan pemeriksaan awal untuk mengidentifikasi area perkembangan anak yang
                mungkin membutuhkan perhatian lebih lanjut.
              </p>
              <p className="font-semibold text-wordmark">
                Hasil skrining bukan diagnosis dan tidak dapat digunakan untuk menetapkan bahwa anak
                memiliki kebutuhan khusus.
              </p>
              <p>
                Penetapan diagnosis atau kebutuhan khusus hanya dapat dilakukan oleh tenaga profesional,
                seperti psikolog atau dokter, melalui asesmen yang menyeluruh.
              </p>
            </div>
          </div>
        </section>

        {/* 01 — Sebelum memulai */}
        <section id="sebelum-memulai" className={`${SCREEN} border-t border-slate-200 bg-white`}>
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_1.6fr] lg:[@media(max-height:760px)]:py-6">
            <div>
              <Eyebrow number="01" className="font-inter text-[#3159DB]">
                Sebelum memulai
              </Eyebrow>
              <h2 className="mt-4 font-lora text-4xl leading-tight font-medium text-wordmark">
                Apa yang perlu Anda ketahui
              </h2>
              <p className="mt-4 max-w-xs font-inter text-sm leading-relaxed text-[#526079]">
                Pahami tujuan, batasan hasil, dan penggunaan data sebelum mengisi skrining untuk anak Anda.
              </p>
            </div>
            <ol className="divide-y divide-slate-200 border-y border-slate-200 font-inter">
              {INFO.map((p, i) => (
                <li key={p.judul} className="grid grid-cols-[3.5rem_1fr] gap-x-3 py-5 lg:[@media(max-height:760px)]:py-3">
                  <span className="font-lora text-2xl text-[#3159DB]">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="text-lg text-wordmark">{p.judul}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#526079]">{p.isi}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 02 — Alur skrining */}
        <section id="alur-skrining" className={`${SCREEN} bg-[#172D58] font-inter text-white`}>
          <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
            <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
              <div>
                <Eyebrow number="02" dark>
                  Alur skrining
                </Eyebrow>
                <h2 className="mt-4 font-lora text-4xl leading-tight font-medium text-white">Alur umum skrining</h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#D1DBEE] lg:justify-self-end">
                Berikut langkah-langkah utama yang akan Anda lalui setelah memulai skrining. Jumlah
                pertanyaan mengikuti instrumen yang ditetapkan sekolah.
              </p>
            </div>

            <ol className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {/* Garis penghubung antar langkah */}
              <span aria-hidden="true" className="absolute top-4 right-0 left-0 hidden h-px bg-white/20 lg:block" />
              {ALUR.map((p, i) => (
                <li key={p.judul} className="relative">
                  <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-semibold text-ink">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 font-semibold text-white">{p.judul}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#D1DBEE]">{p.isi}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 03 — Persiapan */}
        <section id="persiapan" className={`${SCREEN} justify-between`}>
          <div className="mx-auto grid w-full max-w-6xl flex-1 content-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <Eyebrow number="03" className="font-inter text-[#3159DB]">
                Persiapan
              </Eyebrow>
              <h2 className="mt-4 font-lora text-4xl leading-tight font-medium text-wordmark sm:text-5xl">
                Siapkan informasi berikut
              </h2>
              <p className="mt-6 max-w-sm font-inter text-sm leading-relaxed text-[#526079]">
                Pastikan Anda memiliki informasi berikut sebelum memulai agar proses berjalan lebih cepat.
              </p>
              <StartCta onStart={onStart} note="Gratis · Tanpa Pendaftaran" />
            </div>
            <ul className="grid content-start gap-x-8 font-inter sm:grid-cols-2">
              {PERSIAPAN.map((p) => (
                <li key={p.judul} className="flex gap-3 border-t border-slate-200 py-5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EAF0FE] text-[#3159DB]">
                    <CheckIcon className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-wordmark">{p.judul}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#526079]">{p.isi}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <footer className="mx-auto w-full max-w-6xl px-4 font-inter sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 py-6 text-xs text-[#526079]">
              <Logo />
              <p>Skrining Online · Usia 6–12 tahun</p>
            </div>
          </footer>
        </section>
      </main>
    </div>
  );
}

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <img src={logo} alt="" className="h-7 w-7" />
      <span className="text-sm font-bold text-wordmark">SIPENA</span>
    </span>
  );
}

function Eyebrow({
  number,
  dark,
  className,
  children,
}: {
  number?: string;
  dark?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p
      className={`flex items-center gap-2 text-[11px] font-semibold tracking-widest uppercase ${
        className ?? (dark ? "text-white/60" : "text-brand-600")
      }`}
    >
      {number ? <span>{number} /</span> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </p>
  );
}

function StartCta({ onStart, note }: { onStart: () => void; note?: string }) {
  return (
    <div className="mt-8 font-inter">
      <button
        onClick={onStart}
        className="inline-flex items-center gap-12 rounded-xl bg-[#3159DB] py-3 pr-3 pl-6 text-base font-semibold text-white transition hover:bg-[#2849b8] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#3159DB]/30"
      >
        Mulai Skrining
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-wordmark">
          <ChevronRightIcon className="h-4 w-4" />
        </span>
      </button>
      {note ? (
        <p className="mt-4 text-xs text-[#526079]">{note}</p>
      ) : (
        <p className="mt-4 text-xs text-[#526079]">
          Siapkan kode sesi dari sekolah untuk memulai.{" "}
          <button onClick={onStart} className="font-semibold underline-offset-2 hover:underline">
            Mulai disini.
          </button>
        </p>
      )}
    </div>
  );
}
