import { notifyCorner } from "../../lib/notify";

/**
 * Toast aplikasi lewat Toastify JS: pojok kanan atas, 3 detik.
 * Toast login/logout memakai `notify` (tengah atas) langsung dari lib/notify.
 */
interface ToastApi {
  success: (title: string, detail?: string) => void;
  error: (title: string, detail?: string) => void;
  info: (title: string, detail?: string) => void;
}

/** Toastify menempel langsung ke <body>, jadi provider cukup meneruskan children. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

/** Akses toast dari komponen mana pun. */
export function useToast(): ToastApi {
  return notifyCorner;
}
