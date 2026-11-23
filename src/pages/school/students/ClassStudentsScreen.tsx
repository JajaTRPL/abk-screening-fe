import { useState } from "react";
import DataTable, { type Column } from "../../../components/ui/DataTable";
import { Card } from "../../../components/ui/Form";
import { SearchIcon } from "../../../components/ui/Icons";
import PageHeader from "../../../components/ui/PageHeader";
import { JENIS_KELAMIN, type Child } from "../../../lib/session";
import { useStore } from "../../../store/context";

interface Props {
  kelas: string;
  onBack: () => void;
}

export default function ClassStudentsScreen({ kelas, onBack }: Props) {
  const { roster } = useStore();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const rows = roster
    .filter((c) => c.kelas === kelas && (!q || c.nama.toLowerCase().includes(q) || c.nisn.includes(q)))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));

  const columns: Column<Child & { no: number }>[] = [
    { key: "no", header: "No", card: "hidden", cell: (c) => <span className="text-slate-500">{c.no}</span> },
    { key: "nama", header: "Nama Siswa", card: "title", cell: (c) => <span className="font-semibold text-slate-900">{c.nama}</span> },
    { key: "nisn", header: "NISN", cell: (c) => <span className="text-slate-600">{c.nisn}</span> },
    { key: "jk", header: "Jenis Kelamin", cell: (c) => <span className="text-slate-600">{JENIS_KELAMIN[c.jenisKelamin]}</span> },
  ];

  return (
    <>
      <PageHeader
        breadcrumb={
          <>
            <button onClick={onBack} className="hover:text-slate-600">Kelola Siswa</button>
            <span className="mx-1.5">&gt;</span>
            <span>Kelas {kelas}</span>
          </>
        }
        title={`Kelas ${kelas}`}
        subtitle={`${roster.filter((c) => c.kelas === kelas).length} siswa terdaftar di kelas ini.`}
      />

      <Card className="mt-10 p-3 sm:p-7">
        <label className="mb-6 flex max-w-sm items-center gap-3 rounded-lg bg-slate-50 px-4 py-3">
          <SearchIcon className="h-5 w-5 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama atau NISN..."
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate-400"
          />
        </label>
        <DataTable rows={rows.map((c, i) => ({ ...c, no: i + 1 }))} columns={columns} rowKey={(c) => c.id} empty="Tidak ada siswa yang cocok." />
      </Card>
    </>
  );
}
