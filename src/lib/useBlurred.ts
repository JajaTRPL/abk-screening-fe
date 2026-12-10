import { useCallback, useState } from "react";

/**
 * Isian yang sudah ditinggalkan (blur), dicatat per id elemen.
 * Dipakai bersama tombol simpan yang nonaktif selama form belum valid: karena tombol tidak bisa diklik,
 * pesan error tiap isian ditampilkan setelah isian itu ditinggalkan.
 * Pasang `onBlurCapture` di <form>, lalu cek `seen("id-isian")`.
 */
export function useBlurred() {
  const [ids, setIds] = useState<Set<string>>(new Set());
  const onBlurCapture = useCallback((e: React.FocusEvent) => {
    const id = (e.target as HTMLElement).id;
    if (id) setIds((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }, []);
  const seen = useCallback((id: string) => ids.has(id), [ids]);
  const reset = useCallback(() => setIds(new Set()), []);
  return { onBlurCapture, seen, reset };
}
