export default function HealthScore({ grade, score }) {
  if (!grade) return <span className="text-slate-500">—</span>;
  const color =
    grade.startsWith("A") ? "text-emerald-400" :
    grade.startsWith("B") ? "text-yellow-400" :
    grade.startsWith("C") ? "text-orange-400" : "text-red-400";
  return (
    <span className={`font-bold ${color}`}>
      {grade} <span className="text-xs text-slate-400">({score})</span>
    </span>
  );
}