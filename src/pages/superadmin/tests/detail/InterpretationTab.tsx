import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { AlertIcon } from "../../../../components/ui/Icons";
import { errorMessage } from "../../../../lib/api";
import { notifyCorner as toast } from "../../../../lib/notify";
import { fetchInterpretation, resetInterpretation, saveInterpretation } from "../../../../lib/testsApi";
import { useApi } from "../../../../lib/useApi";
import DomainInterpretation from "./DomainInterpretation";
import RangeInterpretation from "./RangeInterpretation";
import type { TabProps } from "./TestDetailScreen";

export default function InterpretationTab({ token, test }: TabProps) {
  const { data, loading, error, reload } = useApi((signal) => fetchInterpretation(token, test.id, signal), [token, test.id]);

  async function kosongkan(id: string | number) {
    try {
      const { message } = await resetInterpretation(token, test.id, id);
      toast.success(message || "Narasi interpretasi berhasil dikosongkan");
      reload();
    } catch (err) {
      toast.error("Narasi interpretasi gagal dikosongkan", errorMessage(err));
    }
  }

  async function kosongkanSemua(ids: string[]) {
    try {
      await Promise.all(ids.map((id) => resetInterpretation(token, test.id, id)));
      toast.success("Narasi interpretasi berhasil dikosongkan");
    } catch (err) {
      toast.error("Narasi interpretasi gagal dikosongkan", errorMessage(err));
    } finally {
      reload();
    }
  }

  return (
    <>
      {error && <ErrorBanner className="mb-4" message={error} onRetry={reload} />}
      {test.level === 1 && (data?.level === 1 || !data) && (
        <DomainInterpretation
          items={data?.level === 1 ? data.items : []}
          loading={loading}
          onSave={async (ids, d, r) => {
            // Narasi umum: simpan ke tiap domain. reload() tetap jalan walau sebagian gagal, agar tabel jujur.
            try {
              await Promise.all(ids.map((id) => saveInterpretation(token, test.id, id, { deskripsi: d, rekomendasi: r })));
            } finally {
              reload();
            }
          }}
          onReset={kosongkanSemua}
        />
      )}

      {test.level === 2 && (data?.level === 2 || !data) && (
        <RangeInterpretation
          items={data?.level === 2 ? data.items : []}
          loading={loading}
          onSave={async (id, d, r) => {
            await saveInterpretation(token, test.id, id, { deskripsi: d, rekomendasi: r });
            reload();
          }}
          onReset={kosongkan}
        />
      )}

      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <AlertIcon className="mt-px h-4 w-4 shrink-0 text-amber-500" />
        <p>
          Screening ini merupakan skrining awal dan bukan diagnosis. Hasil perlu ditindaklanjuti dengan observasi atau asesmen
          profesional apabila diperlukan.
        </p>
      </div>
    </>
  );
}
