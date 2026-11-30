import { notify } from "../../lib/notify";

/**
 * Toast aplikasi. Semua toast memakai Toastify JS lewat `notify`
 * (tengah atas, 3 detik), sama dengan toast login/logout.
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
  return notify;
}
