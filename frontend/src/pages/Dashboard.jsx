import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [err, setErr] = useState("");

  async function load() {
    setLoading(true);
    try {
      setSites(await api.listSites());
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addSite(e) {
    e.preventDefault();
    setErr("");
    try {
      await api.createSite({ url, name, is_public: isPublic });
      setUrl("");
      setName("");
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function remove(id) {
    if (!confirm("Delete this site?")) return;
    await api.deleteSite(id);
    await load();
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Your Sites</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a site</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={addSite} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                placeholder="https://example.com"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="md:col-span-2"
              />
              <Input
                placeholder="Name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              Public status page
            </label>
            {err && <p className="text-destructive text-sm">{err}</p>}
            <Button type="submit">Add</Button>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : sites.length === 0 ? (
        <p className="text-muted-foreground">No sites yet. Add one above.</p>
      ) : (
        <div className="space-y-3">
          {sites.map((s) => (
            <Card key={s.id}>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <Link
                    to={`/site/${s.id}`}
                    className="font-semibold hover:underline"
                  >
                    {s.name}
                  </Link>
                  <p className="text-sm text-muted-foreground">{s.url}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge state={s.last_state} />
                  {s.is_public && (
                    <Link
                      to={`/status/${s.slug}`}
                      className="text-xs text-primary hover:underline"
                    >
                      Public page →
                    </Link>
                  )}
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => remove(s.id)}
                  >
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}