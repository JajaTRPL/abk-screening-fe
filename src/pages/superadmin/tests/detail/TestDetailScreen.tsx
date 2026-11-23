import { useState } from "react";
import ErrorBanner from "../../../../components/ui/ErrorBanner";
import { ArrowLeftIcon } from "../../../../components/ui/Icons";
import { fetchOverview, type TestOverview } from "../../../../lib/testsApi";
import { useApi } from "../../../../lib/useApi";
import InterpretationTab from "./InterpretationTab";
import MappingTab from "./MappingTab";
import OverviewTab from "./OverviewTab";
import QuestionsTab from "./QuestionsTab";
import ScoringTab from "./ScoringTab";

type Tab = "ringkasan" | "pertanyaan" | "penilaian" | "interpretasi" | "pemetaan";

const TABS: { id: Tab; label: string; level1Only?: boolean }[] = [
  { id: "ringkasan", label: "Ringkasan" },
  { id: "pertanyaan", label: "Pertanyaan" },
  { id: "penilaian", label: "Penilaian" },
  { id: "interpretasi", label: "Interpretasi" },
  // Backend hanya menyediakan pemetaan untuk Level 1 (domain → instrumen Level 2).
  { id: "pemetaan", label: "Pemetaan", level1Only: true },
];

/** Props yang dipakai bersama semua tab detail. */
export interface TabProps {
  token: string;
  test: TestOverview;
  /** Muat ulang ringkasan (jumlah soal, nama, status) setelah ada perubahan di tab. */
  onChanged: () => void;
}

interface Props {
  token: string;
  testId: number;
  onBack: () => void;
}

export default function TestDetailScreen({ token, testId, onBack }: Props) {
  const [tab, setTab] = useState<Tab>("ringkasan");
  const { data: test, error, reload } = useApi((signal) => fetchOverview(token, testId, signal), [token, testId]);

  const tabs = TABS.filter((t) => !t.level1Only || test?.level === 1);

  return (
    <>
      <nav className="text-xs text-slate-400" aria-label="Breadcrumb">
        <button onClick={onBack} className="hover:text-slate-600">
          Tes Skrining
        </button>
        <span className="mx-1.5">›</span>
        <span className="font-medium text-brand-500">{test?.nama ?? "Memuat..."}</span>
      </nav>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{test?.nama ?? "Memuat..."}</h1>
          <p className="mt-1 text-sm text-slate-500">Laporan lengkap kriteria dan parameter penilaian tes.</p>
        </div>
        <button
          onClick={onBack}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeftIcon />
          Kembali
        </button>
      </div>

      <div className="mt-5 overflow-x-auto border-b border-slate-200">
        <div role="tablist" className="flex gap-4 sm:gap-5">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`-mb-px shrink-0 border-b-2 pb-2.5 text-sm font-medium transition ${
                tab === t.id
                  ? "border-brand-500 text-brand-600"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        {error && <ErrorBanner message={error} onRetry={reload} />}
        {test && (
          <>
            {tab === "ringkasan" && <OverviewTab token={token} test={test} onChanged={reload} />}
            {tab === "pertanyaan" && <QuestionsTab token={token} test={test} onChanged={reload} />}
            {tab === "penilaian" && <ScoringTab token={token} test={test} onChanged={reload} />}
            {tab === "interpretasi" && <InterpretationTab token={token} test={test} onChanged={reload} />}
            {tab === "pemetaan" && test.level === 1 && <MappingTab token={token} test={test} onChanged={reload} />}
          </>
        )}
      </div>
    </>
  );
}
