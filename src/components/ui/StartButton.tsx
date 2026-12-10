import { PlusIcon } from "./Icons";

export default function StartButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-lg bg-[#3159DB] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2849b8]"
    >
      <PlusIcon className="h-4 w-4" />
      {label}
    </button>
  );
}
