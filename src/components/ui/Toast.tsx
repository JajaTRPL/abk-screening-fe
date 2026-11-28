import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircleIcon, CloseIcon, XCircleIcon } from "./Icons";

type Tone = "success" | "error";

interface ToastItem {
  id: number;
  tone: Tone;
  title: string;
  /** Penjelasan tambahan, mis. pesan galat dari server. */
  detail?: string;
}

interface ToastApi {
  success: (title: string, detail?: string) => void;
  error: (title: string, detail?: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

/** Lama toast tampil; toast galat sedikit lebih lama agar sempat dibaca. */
const DURATION: Record<Tone, number> = { success: 4000, error: 7000 };

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setItems((list) => list.filter((t) => t.id !== id)), []);
  const push = useCallback((tone: Tone, title: string, detail?: string) => {
    const id = nextId.current++;
    // Maksimal 3 toast sekaligus; yang paling lama dibuang.
    setItems((list) => [...list.slice(-2), { id, tone, title, detail }]);
  }, []);

  const [api] = useState<ToastApi>(() => ({
    success: (title, detail) => push("success", title, detail),
    error: (title, detail) => push("error", title, detail),
  }));

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed right-4 bottom-20 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 sm:bottom-6">
        {items.map((t) => (
          <ToastCard key={t.id} item={t} onClose={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ item, onClose }: { item: ToastItem; onClose: () => void }) {
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (hover) return;
    const t = setTimeout(onClose, DURATION[item.tone]);
    return () => clearTimeout(t);
  }, [hover, item.tone, onClose]);

  const ok = item.tone === "success";
  return (
    <div
      role={ok ? "status" : "alert"}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-lg shadow-slate-900/10"
    >
      {ok ? (
        <CheckCircleIcon className="mt-px h-4 w-4 shrink-0 text-emerald-600" />
      ) : (
        <XCircleIcon className="mt-px h-4 w-4 shrink-0 text-red-600" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-800">{item.title}</p>
        {item.detail && <p className="mt-0.5 text-xs text-slate-500">{item.detail}</p>}
      </div>
      <button onClick={onClose} aria-label="Tutup notifikasi" className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
        <CloseIcon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/** Akses toast dari komponen mana pun di dalam <ToastProvider>. */
export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast harus dipakai di dalam <ToastProvider>.");
  return ctx;
}
