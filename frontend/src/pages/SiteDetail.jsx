import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { api } from "../api";
import HealthScore from "../components/HealthScore";

export default function SiteDetail() {
  const { id } = useParams();
  const [checks, setChecks] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    api.siteChecks(id).then(setChecks).catch((e) => setErr(e.message));
  }, [id]);

  const chartData = [...checks].reverse().map((c) => ({
    time: new Date(c.checked_at).toLocaleTimeString(),
    ms: c.response_ms || 0,
  }));

  const latest = checks[0];

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Site #{id}</h1>
      {err && <p className="text-red-400">{err}</p>}

      {latest && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card label="Status" value={latest.status_code || "—"} />
          <Card label="Response" value={latest.response_ms ? `${latest.response_ms} ms` : "—"} />
          <Card label="TLS days" value={latest.tls_days_left ?? "—"} />
          <Card label="Health" value={<HealthScore grade={latest.health_grade} score={latest.health_score} />} />
        </div>
      )}

      <div className="bg-slate-900 p-4 rounded-xl">
        <h2 className="font-semibold mb-3">Response time</h2>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
            <YAxis stroke="#64748b" fontSize={12} />
            <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }} />
            <Line type="monotone" dataKey="ms" stroke="#10b981" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Card({ label, value }) {
  return (
    <div className="bg-slate-900 p-4 rounded-xl">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="text-xl font-bold mt-1">{value}</p>
    </div>
  );
}