import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";

export default function PublicStatus() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api.publicStatus(slug).then(setData).catch((e) => setErr(e.message));
  }, [slug]);

  if (err) return <p className="text-center mt-20 text-red-400">{err}</p>;
  if (!data) return <p className="text-center mt-20 text-slate-400">Loading…</p>;

  const stateColor =
    data.state === "operational" ? "text-emerald-400" :
    data.state === "degraded" ? "text-yellow-400" : "text-red-400";

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-3xl font-bold">{data.name}</h1>
      <a href={data.url} className="text-slate-400 text-sm hover:underline" target="_blank" rel="noreferrer">
        {data.url}
      </a>

      <div className="mt-6 grid grid-cols-2 gap-4">
        <div className="bg-slate-900 p-6 rounded-xl">
          <p className="text-xs text-slate-400">Current state</p>
          <p className={`text-2xl font-bold mt-1 ${stateColor}`}>{data.state}</p>
        </div>
        <div className="bg-slate-900 p-6 rounded-xl">
          <p className="text-xs text-slate-400">Uptime (recent checks)</p>
          <p className="text-2xl font-bold mt-1">{data.uptime_pct ?? "—"}%</p>
        </div>
      </div>

      <div className="mt-6 bg-slate-900 p-4 rounded-xl">
        <h2 className="font-semibold mb-3">Recent checks</h2>
        <div className="space-y-1 text-sm">
          {data.checks.map((c, i) => (
            <div key={i} className="flex justify-between border-b border-slate-800 py-1">
              <span className="text-slate-400">{new Date(c.at).toLocaleString()}</span>
              <span>
                {c.up ? "🟢" : "🔴"} {c.ms ? `${c.ms} ms` : "—"}
                {c.grade && <span className="ml-2 text-slate-400">{c.grade}</span>}
              </span>
            </div>
          ))}
        </div>
      </div>

      {data.incidents.length > 0 && (
        <div className="mt-6 bg-slate-900 p-4 rounded-xl">
          <h2 className="font-semibold mb-3">Incidents</h2>
          {data.incidents.map((inc, i) => (
            <div key={i} className="text-sm border-b border-slate-800 py-2">
              <p className="text-red-400">{inc.reason || "Unknown"}</p>
              <p className="text-slate-400 text-xs">
                {new Date(inc.started).toLocaleString()} → {inc.ended ? new Date(inc.ended).toLocaleString() : "ongoing"}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}