import Toastify from "toastify-js";
import "toastify-js/src/toastify.css";
import "./notify.css";

type Tone = "success" | "error" | "info";

/** Lama toast tampil (ms). Berhenti sementara saat kursor di atas toast. */
const DURATION = 3000;

const ICONS: Record<Tone, string> = {
  success:
    '<path d="M20 6 9 17l-5-5" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  error:
    '<path d="M18 6 6 18M6 6l12 12" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  info:
    '<path d="M12 16v-4M12 8h.01" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
};

function buildNode(tone: Tone, title: string, detail?: string) {
  const root = document.createElement("div");
  root.className = "sipena-toast__body";

  const icon = document.createElement("span");
  icon.className = `sipena-toast__icon sipena-toast__icon--${tone}`;
  icon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">${ICONS[tone]}</svg>`;

  const text = document.createElement("div");
  text.className = "sipena-toast__text";
  const t = document.createElement("p");
  t.className = "sipena-toast__title";
  t.textContent = title;
  text.append(t);
  if (detail) {
    const d = document.createElement("p");
    d.className = "sipena-toast__detail";
    d.textContent = detail;
    text.append(d);
  }

  const bar = document.createElement("span");
  bar.className = `sipena-toast__bar sipena-toast__bar--${tone}`;
  bar.style.animationDuration = `${DURATION}ms`;

  root.append(icon, text, bar);
  return root;
}

/** Ikon ringkas tanpa latar bulat, untuk toast pojok. */
const COMPACT_ICONS: Record<Tone, string> = {
  success: '<path d="M21.8 10A10 10 0 1 1 17 3.34"/><path d="m9 11 3 3L22 4"/>',
  error: '<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="m15 9-6 6M9 9l6 6" stroke="#fff"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
};

function buildCompactNode(tone: Tone, title: string, detail?: string) {
  const root = document.createElement("div");
  root.className = "sipena-toast__body";
  const icon = document.createElement("span");
  icon.className = `sipena-toast__mini-icon sipena-toast__mini-icon--${tone}`;
  icon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${COMPACT_ICONS[tone]}</svg>`;
  const text = document.createElement("div");
  text.className = "sipena-toast__text";
  const t = document.createElement("p");
  t.className = "sipena-toast__title";
  t.textContent = title;
  text.append(t);
  if (detail) {
    const d = document.createElement("p");
    d.className = "sipena-toast__detail";
    d.textContent = detail;
    text.append(d);
  }
  root.append(icon, text);
  return root;
}

/** Pesan yang sama dalam jeda singkat (mis. effect yang terpanggil dua kali di StrictMode) hanya ditampilkan sekali. */
const DEDUP_MS = 1000;
const terakhir = new Map<string, number>();
function duplikat(key: string) {
  const now = Date.now();
  const prev = terakhir.get(key);
  terakhir.set(key, now);
  return prev !== undefined && now - prev < DEDUP_MS;
}

function show(tone: Tone, title: string, detail?: string) {
  if (duplikat(`c|${tone}|${title}|${detail ?? ""}`)) return;
  Toastify({
    node: buildNode(tone, title, detail),
    duration: DURATION,
    gravity: "top",
    position: "center",
    close: true,
    stopOnFocus: true,
    className: `sipena-toast sipena-toast--${tone}`,
    ariaLive: tone === "error" ? "assertive" : "polite",
  }).showToast();
}

function showCorner(tone: Tone, title: string, detail?: string) {
  if (duplikat(`r|${tone}|${title}|${detail ?? ""}`)) return;
  Toastify({
    node: buildCompactNode(tone, title, detail),
    duration: DURATION,
    gravity: "top",
    position: "right",
    close: true,
    stopOnFocus: true,
    className: `sipena-toast sipena-toast--compact sipena-toast--${tone}`,
    ariaLive: tone === "error" ? "assertive" : "polite",
  }).showToast();
}

/** Notifikasi toast di tengah atas layar (Toastify JS), tampil 3 detik. Khusus login/logout. */
export const notify = {
  success: (title: string, detail?: string) => show("success", title, detail),
  error: (title: string, detail?: string) => show("error", title, detail),
  info: (title: string, detail?: string) => show("info", title, detail),
};

/** Toast ringkas di pojok kanan atas (bergaris tepi hijau/merah), tampil 3 detik. Untuk semua pesan selain login/logout. */
export const notifyCorner = {
  success: (title: string, detail?: string) => showCorner("success", title, detail),
  error: (title: string, detail?: string) => showCorner("error", title, detail),
  info: (title: string, detail?: string) => showCorner("info", title, detail),
};
