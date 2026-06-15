export default function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-slate-400">
      <span className="inline-block w-5 h-5 border-2 border-slate-300 border-t-brand-600 rounded-full animate-spin" />
      {label && <span className="text-sm">{label}</span>}
    </div>
  );
}
