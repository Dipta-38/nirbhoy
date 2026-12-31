import { useEffect, useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import {
  ArrowLeft,
  RefreshCw,
  Clock,
  Activity,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

import { api } from "../api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

/* ---------- helpers ---------- */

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
      {grade}
      <span className="ml-1 text-xs text-muted-foreground">({score})</span>
    </span>
  );
}

function StatusDot({ up }) {
  return (
    <span
      className={`inline-block h-2.5 w-2.5 rounded-full ${
        up ? "bg-emerald-500" : "bg-red-500"
      }`}
    />
  );
}

function StatCard({ icon: Icon, label, value, sub, color = "text-foreground" }) {
  return (
    <Card>
      <CardContent className="p-5 flex items-start justify-between">
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
        </div>
        {Icon && <Icon className={`w-5 h-5 ${color} opacity-60`} />}
      </CardContent>
    </Card>
  );
}

/* ---------- main page ---------- */

export default function SiteDetail() {
  const { id } = useParams();
  const [checks, setChecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(false);

  async function load(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErr("");
    try {
      const data = await api.siteChecks(id, 100);
      setChecks(data);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }

    async function recheck() {
      setRefreshing(true);
      setErr("");
      try {
        await api.recheckSite(id);
        await load(true);
      } catch (e) {
        setErr(e.message);
        setRefreshing(false);
      }
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  // auto refresh every 30s
  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(() => load(true), 30000);
    return () => clearInterval(t);
  }, [autoRefresh, id]);

  /* derived data */
  const latest = checks[0];

  const chartData = useMemo(
    () =>
      [...checks].reverse().map((c) => ({
        time: new Date(c.checked_at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        ms: c.response_ms ?? 0,
        up: c.up,
      })),
    [checks]
  );

  const avgMs = useMemo(() => {
    const vals = chartData.map((d) => d.ms).filter((v) => v > 0);
    if (!vals.length) return 0;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }, [chartData]);

  const uptimePct = useMemo(() => {
    if (!checks.length) return null;
    const up = checks.filter((c) => c.up).length;
    return Math.round((up / checks.length) * 10000) / 100;
  }, [checks]);

  const p95 = useMemo(() => {
    const vals = chartData.map((d) => d.ms).filter((v) => v > 0).sort((a, b) => a - b);
    if (!vals.length) return 0;
    const idx = Math.floor(vals.length * 0.95);
    return vals[Math.min(idx, vals.length - 1)];
  }, [chartData]);

  const stateColor =
    !latest
      ? "text-muted-foreground"
      : latest.up
      ? "text-emerald-500"
      : "text-red-500";

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link to="/dashboard">
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Site #{id}
            </h1>
            <p className="text-xs text-muted-foreground">
              Last {checks.length} checks
              {latest && (
                <>
                  {" · "}last checked{" "}
                  {new Date(latest.checked_at).toLocaleString()}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh (30s)
          </label>
          <Button
            variant="outline"
            size="sm"
            onClick={recheck}
            disabled={refreshing}
          >
            <RefreshCw
              className={`w-4 h-4 mr-1 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {err && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {err}
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <>
          {/* Summary cards */}
          {latest && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                icon={Activity}
                label="Status"
                value={latest.status_code ?? "—"}
                sub={latest.up ? "operational" : latest.error || "down"}
                color={stateColor}
              />
              <StatCard
                icon={Clock}
                label="Latest response"
                value={latest.response_ms ? `${latest.response_ms} ms` : "—"}
                sub={avgMs ? `avg ${avgMs} ms · p95 ${p95} ms` : undefined}
              />
              <StatCard
                icon={ShieldCheck}
                label="TLS days left"
                value={latest.tls_days_left ?? "—"}
                sub={
                  typeof latest.tls_days_left === "number" &&
                  latest.tls_days_left <= 7
                    ? "expiring soon"
                    : undefined
                }
                color={
                  typeof latest.tls_days_left === "number" &&
                  latest.tls_days_left <= 7
                    ? "text-red-500"
                    : "text-foreground"
                }
              />
              <StatCard
                icon={AlertTriangle}
                label="Uptime"
                value={uptimePct != null ? `${uptimePct}%` : "—"}
                sub={`${checks.filter((c) => c.up).length}/${checks.length} up`}
              />
            </div>
          )}

          {/* Health score row */}
          {latest && (
            <Card>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Latest health score
                  </p>
                  <p className="mt-1">
                    <HealthGrade
                      grade={latest.health_grade}
                      score={latest.health_score}
                    />
                  </p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p>
                    SSL + security headers + speed + availability
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Response time chart */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Response time</CardTitle>
              <span className="text-xs text-muted-foreground">
                {chartData.length} points
              </span>
            </CardHeader>
            <CardContent>
              {chartData.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No checks yet. Run a check to see data.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="time" fontSize={12} />
                    <YAxis fontSize={12} unit=" ms" />
                    <Tooltip
                      formatter={(v) => [`${v} ms`, "Response"]}
                      labelFormatter={(l) => `Time: ${l}`}
                    />
                    {avgMs > 0 && (
                      <ReferenceLine
                        y={avgMs}
                        stroke="#f59e0b"
                        strokeDasharray="4 4"
                        label={{
                          value: `avg ${avgMs}ms`,
                          position: "insideTopRight",
                          fontSize: 11,
                          fill: "#f59e0b",
                        }}
                      />
                    )}
                    <Line
                      type="monotone"
                      dataKey="ms"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Recent checks table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent checks</CardTitle>
            </CardHeader>
            <CardContent>
              {checks.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No checks recorded.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-muted-foreground border-b">
                        <th className="py-2 pr-4 font-normal">Time</th>
                        <th className="py-2 pr-4 font-normal">Status</th>
                        <th className="py-2 pr-4 font-normal">HTTP</th>
                        <th className="py-2 pr-4 font-normal">Latency</th>
                        <th className="py-2 pr-4 font-normal">TLS</th>
                        <th className="py-2 font-normal">Health</th>
                      </tr>
                    </thead>
                    <tbody>
                      {checks.map((c, i) => (
                        <tr
                          key={i}
                          className="border-b last:border-0 hover:bg-muted/40"
                        >
                          <td className="py-2 pr-4 text-muted-foreground whitespace-nowrap">
                            {new Date(c.checked_at).toLocaleString()}
                          </td>
                          <td className="py-2 pr-4">
                            <span className="inline-flex items-center gap-2">
                              <StatusDot up={c.up} />
                              {c.up ? "Up" : "Down"}
                            </span>
                          </td>
                          <td className="py-2 pr-4">
                            {c.status_code ?? (
                              <span className="text-destructive">
                                {c.error || "—"}
                              </span>
                            )}
                          </td>
                          <td className="py-2 pr-4">
                            {c.response_ms != null
                              ? `${c.response_ms} ms`
                              : "—"}
                          </td>
                          <td className="py-2 pr-4">
                            {c.tls_days_left ?? "—"}
                          </td>
                          <td className="py-2">
                            <HealthGrade
                              grade={c.health_grade}
                              score={c.health_score}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}