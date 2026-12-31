export default function StatusBadge({ state }) {
  const styles = {
    operational: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
    degraded: "bg-yellow-500/20 text-yellow-400 border-yellow-500/40",
    down: "bg-red-500/20 text-red-400 border-red-500/40",
    unknown: "bg-slate-500/20 text-slate-400 border-slate-500/40",
  };
  return (
    <span className={`px-2 py-0.5 text-xs rounded border ${styles[state] || styles.unknown}`}>
      {state || "unknown"}
    </span>
  );
}