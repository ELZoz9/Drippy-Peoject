type StatCardProps = {
  title: string;
  value: string;
  hint?: string;
};

export default function StatCard({ title, value, hint }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-neutral-500">{title}</p>
      <h3 className="mt-3 text-2xl font-bold text-neutral-900">{value}</h3>
      {hint ? <p className="mt-2 text-xs text-neutral-400">{hint}</p> : null}
    </div>
  );
}