import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { AlertIcon } from "../../../../components/ui/Icons";
import { fetchInterpretation, saveInterpretation } from "../../../../lib/testsApi";
import { useApi } from "../../../../lib/useApi";
import DomainInterpretation from "./DomainInterpretation";
import NarrativeEditor from "./NarrativeEditor";
import type { TabProps } from "./TestDetailScreen";

export default function InterpretationTab({ token, test }: TabProps) {
  const { data, loading, error, reload } = useApi((signal) => fetchInterpretation(token, test.id, signal), [token, test.id]);

  return (
    <>
      <h2 className="font-semibold text-slate-900">Interpretasi Hasil</h2>
      <p className="mt-0.5 text-sm text-slate-500">
        {test.level === 1
          ? "Atur deskripsi dan rekomendasi tiap domain, saat memenuhi dan belum memenuhi ambang."
          : "Atur deskripsi dan rekomendasi untuk setiap kategori hasil."}
      </p>

      {error && <ErrorBanner className="mt-4" message={error} onRetry={reload} />}
      {loading && !data && <p className="mt-6 text-sm text-slate-400">Memuat interpretasi...</p>}

      {data?.level === 1 && (
        <DomainInterpretation
          items={data.items}
          onSave={async (id, d, r) => {
            await saveInterpretation(token, test.id, id, { deskripsi: d, rekomendasi: r });
            reload();
          }}
        />
      )}

      {data?.level === 2 &&
        (data.items.length === 0 ? (
          <p className="mt-6 text-sm text-slate-400">Belum ada rentang penilaian. Tambahkan dulu di tab Penilaian.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {data.items.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-600">{r.kategori}</span>
                  <span className="text-xs text-slate-400">Skor {r.rentang_label}</span>
                </div>
                <NarrativeEditor
                  id={`r${r.id}`}
                  deskripsi={r.deskripsi}
                  rekomendasi={r.rekomendasi}
                  onSave={async (d, rek) => {
                    await saveInterpretation(token, test.id, r.id, { deskripsi: d, rekomendasi: rek });
                    reload();
                  }}
                />
              </div>
            ))}
          </div>
        ))}

      <div className="mt-4 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
        <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <p>{data?.catatan_klinis ?? "Hasil skrining bukan diagnosis; gunakan bahasa yang tidak memberi label pada siswa."}</p>
      </div>
    </>
  );
}
