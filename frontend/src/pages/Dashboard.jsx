import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Globe, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

function StatusBadge({ state }) {
  const variant =
    state === "operational" ? "default" :
    state === "degraded" ? "secondary" :
    state === "down" ? "destructive" : "outline";
  return <Badge variant={variant}>{state || "unknown"}</Badge>;
}

export default function Dashboard() {
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    api.listSites()
      .then(setSites)
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  const stats = {
    total: sites.length,
    up: sites.filter((s) => s.last_state === "operational").length,
    degraded: sites.filter((s) => s.last_state === "degraded").length,
    down: sites.filter((s) => s.last_state === "down").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
        <Link to="/sites" className="text-sm text-emerald-500 hover:underline">
          Manage sites →
        </Link>
      </div>

      {err && <p className="text-destructive text-sm">{err}</p>}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total sites", value: stats.total, icon: Globe, color: "text-foreground" },
          { label: "Operational", value: stats.up, icon: CheckCircle2, color: "text-emerald-500" },
          { label: "Degraded", value: stats.degraded, icon: AlertTriangle, color: "text-yellow-500" },
          { label: "Down", value: stats.down, icon: XCircle, color: "text-red-500" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
              </div>
              <Icon className={`w-6 h-6 ${color} opacity-60`} />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent sites table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Monitored sites</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : sites.length === 0 ? (
            <p className="text-muted-foreground text-sm">No sites yet.</p>
          ) : (
            <div className="divide-y">
              {sites.map((s) => (
                <div key={s.id} className="py-3 flex items-center justify-between">
                  <div>
                    <Link to={`/site/${s.id}`} className="font-medium hover:underline">
                      {s.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{s.url}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge state={s.last_state} />
                    {s.is_public && (
                      <Link to={`/status/${s.slug}`} className="text-xs text-emerald-500 hover:underline">
                        Public →
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}