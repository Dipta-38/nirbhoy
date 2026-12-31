import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { api } from "../api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function HealthGrade({ grade, score }) {
  if (!grade) return <span className="text-muted-foreground">—</span>;
  const color =
    grade.startsWith("A")
      ? "text-emerald-500"
      : grade.startsWith("B")
      ? "text-yellow-500"
      : grade.startsWith("C")
      ? "text-orange-500"
      : "text-destructive";
  return (
    <span className={`font-bold ${color}`}>
      {grade}{" "}
      <span className="text-xs text-muted-foreground">({score})</span>
    </span>
  );
}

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
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Site #{id}</h1>
      {err && <p className="text-destructive">{err}</p>}

      {latest && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground font-normal">
                Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-bold">{latest.status_code ?? "—"}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground font-normal">
                Response
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-bold">
                {latest.response_ms ? `${latest.response_ms} ms` : "—"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground font-normal">
                TLS days
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-bold">{latest.tls_days_left ?? "—"}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground font-normal">
                Health
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl">
                <HealthGrade
                  grade={latest.health_grade}
                  score={latest.health_score}
                />
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Response time</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="ms"
                stroke="currentColor"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}