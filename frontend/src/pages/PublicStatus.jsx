import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSyncExternalStore } from "react";
import { api } from "../api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AccountMenu from "@/components/AccountMenu";
import { getToken, subscribeAuth } from "@/api";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function PublicStatus() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const token = useSyncExternalStore(subscribeAuth, getToken, () => null);

  useEffect(() => {
    api.publicStatus(slug).then(setData).catch((e) => setErr(e.message));
  }, [slug]);

  if (err) return <p className="text-center mt-20 text-destructive">{err}</p>;
  if (!data) {
    return <p className="text-center mt-20 text-muted-foreground">Loading status…</p>;
  }

  const stateColor =
    data.state === "operational"
      ? "text-emerald-500"
      : data.state === "degraded"
      ? "text-yellow-500"
      : "text-destructive";

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="sticky top-0 z-30 glass border-b">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-2 font-bold"><span className="brand-mark size-8"><ShieldCheck /></span>Nirbhoy</Link>
          {token ? <AccountMenu /> : <Link to="/login" className="text-sm font-medium text-emerald-600">Sign in</Link>}
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-6 p-5 sm:p-8">
        <Link to={token ? "/dashboard" : "/"} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> {token ? "Back to workspace" : "Back to home"}</Link>
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{data.name}</h1>
        <a
          href={data.url}
          className="text-muted-foreground text-sm hover:underline"
          target="_blank"
          rel="noreferrer"
        >
          {data.url}
        </a>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-normal">
              Current state
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${stateColor}`}>{data.state}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-normal">
              Uptime (recent checks)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{data.uptime_pct ?? "—"}%</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent checks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1 text-sm">
            {data.checks.map((c, i) => (
              <div
                key={i}
                className="flex justify-between border-b py-1 last:border-0"
              >
                <span className="text-muted-foreground">
                  {new Date(c.at).toLocaleString()}
                </span>
                <span>
                  {c.up ? "🟢" : "🔴"} {c.ms ? `${c.ms} ms` : "—"}
                  {c.grade && (
                    <span className="ml-2 text-muted-foreground">{c.grade}</span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {data.incidents.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Incidents</CardTitle>
          </CardHeader>
          <CardContent>
            {data.incidents.map((inc, i) => (
              <div
                key={i}
                className="text-sm border-b py-2 last:border-0"
              >
                <p className="text-destructive">
                  {inc.reason || "Unknown"}
                </p>
                <p className="text-muted-foreground text-xs">
                  {new Date(inc.started).toLocaleString()} →{" "}
                  {inc.ended ? new Date(inc.ended).toLocaleString() : "ongoing"}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      </main>
    </div>
  );
}