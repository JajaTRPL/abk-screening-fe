// Butir skrining yang diisi orang tua/wali. Skrining awal mengikuti
// DSM-5 Level 1 Cross-Cutting Symptom Measure (versi orang tua, anak 6–17 tahun).

export interface ScaleOption {
  label: string;
  deskripsi?: string;
}

export interface ParentQuestion {
  id: string;
  /** Kalimat pengantar di atas pertanyaan. */
  petunjuk: string;
  teks: string;
  opsi: ScaleOption[];
}

export interface FollowUpInstrument {
  id: string;
  nama: string;
  deskripsi: string;
  questions: ParentQuestion[];
}

const DUA_MINGGU = "Selama DUA (2) MINGGU terakhir, seberapa sering anak Anda mengalami hal berikut?";
const DUA_MINGGU_YA_TIDAK = "Selama DUA (2) MINGGU terakhir, apakah anak Anda…";
const PERNAH = "Sepanjang hidupnya, apakah anak Anda PERNAH…";

export const FREQUENCY_SCALE: ScaleOption[] = [
  { label: "Tidak sama sekali", deskripsi: "Tidak pernah" },
  { label: "Sangat ringan", deskripsi: "Jarang, kurang dari satu atau dua hari" },
  { label: "Ringan", deskripsi: "Selama beberapa hari" },
  { label: "Sedang", deskripsi: "Lebih dari separuh hari dalam periode tersebut" },
  { label: "Berat", deskripsi: "Hampir setiap hari" },
];

const YES_NO: ScaleOption[] = [{ label: "Ya" }, { label: "Tidak" }, { label: "Tidak tahu" }];

const scale = (id: string, teks: string): ParentQuestion => ({ id, petunjuk: DUA_MINGGU, teks, opsi: FREQUENCY_SCALE });
const yesNo = (id: string, teks: string, petunjuk = DUA_MINGGU_YA_TIDAK): ParentQuestion => ({ id, petunjuk, teks, opsi: YES_NO });

export const INITIAL_SCREENING = {
  nama: "Skrining Awal",
  questions: [
    scale("l1-1", "Mengeluhkan sakit perut, sakit kepala, atau nyeri lainnya?"),
    scale("l1-2", "Mengatakan khawatir tentang kesehatannya atau takut jatuh sakit?"),
    scale("l1-3", "Mengalami gangguan tidur, seperti sulit tertidur, sering terbangun, atau bangun terlalu pagi?"),
    scale("l1-4", "Sulit memusatkan perhatian saat di kelas, mengerjakan PR, membaca buku, atau bermain?"),
    scale("l1-5", "Kurang menikmati kegiatan yang biasanya ia sukai?"),
    scale("l1-6", "Tampak sedih atau murung selama beberapa jam?"),
    scale("l1-7", "Tampak lebih mudah kesal atau terganggu dibandingkan biasanya?"),
    scale("l1-8", "Tampak marah atau kehilangan kendali emosi?"),
    scale("l1-9", "Memulai jauh lebih banyak kegiatan dari biasanya atau melakukan hal yang lebih berisiko?"),
    scale("l1-10", "Tidur lebih sedikit dari biasanya, tetapi tetap sangat bertenaga?"),
    scale("l1-11", "Mengatakan merasa gugup, cemas, atau takut?"),
    scale("l1-12", "Tidak bisa berhenti merasa khawatir?"),
    scale("l1-13", "Mengatakan tidak bisa melakukan hal yang ingin atau seharusnya ia lakukan karena merasa gugup?"),
    scale("l1-14", "Mengatakan mendengar suara, padahal tidak ada siapa pun, yang membicarakannya atau menyuruhnya melakukan sesuatu?"),
    scale("l1-15", "Mengatakan melihat sesuatu atau seseorang yang tidak dapat dilihat orang lain, padahal ia sedang terjaga?"),
    scale("l1-16", "Mengatakan terus terpikir bahwa ia akan melakukan hal buruk, atau hal buruk akan terjadi padanya atau orang lain?"),
    scale("l1-17", "Merasa perlu memeriksa sesuatu berulang kali, misalnya pintu sudah terkunci atau kompor sudah mati?"),
    scale("l1-18", "Tampak sangat khawatir bahwa benda yang disentuhnya kotor, penuh kuman, atau beracun?"),
    scale("l1-19", "Mengatakan harus melakukan sesuatu dengan cara tertentu, seperti menghitung atau mengucapkan hal khusus, agar hal buruk tidak terjadi?"),
    yesNo("l1-20", "Meminum minuman beralkohol?"),
    yesNo("l1-21", "Merokok, atau menggunakan produk tembakau lainnya?"),
    yesNo("l1-22", "Menggunakan obat-obatan terlarang, seperti ganja atau inhalan (misalnya lem)?"),
    yesNo("l1-23", "Menggunakan obat tanpa resep dokter untuk merasa senang atau mengubah suasana hati?"),
    yesNo("l1-24", "Berbicara tentang keinginan untuk menyakiti atau mengakhiri hidupnya?"),
    yesNo("l1-25", "Mencoba menyakiti atau mengakhiri hidupnya?", PERNAH),
  ],
};

/** Instrumen lanjutan yang ditetapkan pihak sekolah setelah skrining awal (data demo). */
export const FOLLOW_UP_INSTRUMENTS: FollowUpInstrument[] = [
  {
    id: "ins-a",
    nama: "Instrumen A",
    deskripsi: "Perhatian dan konsentrasi",
    questions: [
      scale("a-1", "Kurang teliti sehingga sering membuat kesalahan saat mengerjakan tugas sekolah?"),
      scale("a-2", "Sulit mempertahankan perhatian saat mengerjakan tugas atau bermain?"),
      scale("a-3", "Tampak tidak mendengarkan ketika diajak berbicara langsung?"),
      scale("a-4", "Tidak menuntaskan tugas atau pekerjaan rumah yang diberikan?"),
      scale("a-5", "Sering kehilangan barang yang diperlukan, seperti buku atau alat tulis?"),
    ],
  },
  {
    id: "ins-b",
    nama: "Instrumen B",
    deskripsi: "Suasana hati dan emosi",
    questions: [
      scale("b-1", "Mudah tersinggung atau marah karena hal kecil?"),
      scale("b-2", "Tampak tidak bersemangat atau kehilangan minat bermain?"),
      scale("b-3", "Menangis tanpa sebab yang jelas?"),
      scale("b-4", "Mengatakan bahwa dirinya tidak berharga atau tidak disukai?"),
      scale("b-5", "Menarik diri dari teman atau keluarga?"),
    ],
  },
  {
    id: "ins-c",
    nama: "Instrumen C",
    deskripsi: "Kecemasan",
    questions: [
      scale("c-1", "Tampak gelisah atau tegang tanpa alasan yang jelas?"),
      scale("c-2", "Menghindari situasi tertentu karena merasa takut?"),
      scale("c-3", "Sulit berpisah dengan orang tua atau pengasuhnya?"),
      scale("c-4", "Mengeluh sakit fisik saat akan menghadapi situasi yang membuatnya cemas?"),
      scale("c-5", "Membutuhkan banyak penenangan dari orang dewasa?"),
    ],
  },
];
