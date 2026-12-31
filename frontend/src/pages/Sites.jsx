import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2 } from "lucide-react";

export default function Sites() {
  const [sites, setSites] = useState([]);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [err, setErr] = useState("");
  const [adding, setAdding] = useState(false);

  async function load() {
    try {
      setSites(await api.listSites());
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function add(e) {
    e.preventDefault();
    setErr("");
    setAdding(true);
    try {
      await api.createSite({ url, name, is_public: isPublic });
      setUrl(""); setName("");
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setAdding(false);
    }
  }

  async function remove(id) {
    if (!confirm("Delete this site?")) return;
    await api.deleteSite(id);
    await load();
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-bold">Sites</h1>

      <Card>
        <CardHeader><CardTitle className="text-base">Add a new site</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={add} className="space-y-3">
            <div className="grid md:grid-cols-3 gap-3">
              <Input className="md:col-span-2" placeholder="https://example.com" required value={url} onChange={(e) => setUrl(e.target.value)} />
              <Input placeholder="Name" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
              Public status page
            </label>
            {err && <p className="text-destructive text-sm">{err}</p>}
            <Button type="submit" disabled={adding}>
              {adding ? "Checking site…" : "Add Site"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Your sites ({sites.length})</CardTitle></CardHeader>
        <CardContent>
          <div className="divide-y">
            {sites.map((s) => (
              <div key={s.id} className="py-3 flex items-center justify-between">
                <div>
                  <Link to={`/site/${s.id}`} className="font-medium hover:underline">{s.name}</Link>
                  <p className="text-xs text-muted-foreground">{s.url}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={s.last_state === "operational" ? "default" : s.last_state === "down" ? "destructive" : "secondary"}>
                    {s.last_state}
                  </Badge>
                  <Button variant="ghost" size="icon" onClick={() => remove(s.id)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}