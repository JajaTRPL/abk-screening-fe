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
      className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600"
    >
      <PlusIcon className="h-4 w-4" />
      {label}
    </button>
  );
}
