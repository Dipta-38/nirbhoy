import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import StatusBadge from "../components/StatusBadge";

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

  useEffect(() => { load(); }, []);

  async function addSite(e) {
    e.preventDefault();
    setErr("");
    try {
      await api.createSite({ url, name, is_public: isPublic });
      setUrl(""); setName("");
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
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Your Sites</h1>

      <form onSubmit={addSite} className="bg-slate-900 p-4 rounded-xl mb-6 space-y-3">
        <h2 className="font-semibold">Add a site</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            placeholder="https://example.com" required
            value={url} onChange={(e) => setUrl(e.target.value)}
            className="p-2 bg-slate-800 rounded md:col-span-2"
          />
          <input
            placeholder="Name" required
            value={name} onChange={(e) => setName(e.target.value)}
            className="p-2 bg-slate-800 rounded"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-400">
          <input type="checkbox" checked={isPublic}
                 onChange={(e) => setIsPublic(e.target.checked)} />
          Public status page
        </label>
        {err && <p className="text-red-400 text-sm">{err}</p>}
        <button className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded font-semibold">
          Add
        </button>
      </form>

      {loading ? (
        <p className="text-slate-400">Loading…</p>
      ) : sites.length === 0 ? (
        <p className="text-slate-400">No sites yet. Add one above.</p>
      ) : (
        <div className="space-y-3">
          {sites.map((s) => (
            <div key={s.id} className="bg-slate-900 p-4 rounded-xl flex items-center justify-between">
              <div>
                <Link to={`/site/${s.id}`} className="font-semibold hover:text-emerald-400">
                  {s.name}
                </Link>
                <p className="text-sm text-slate-400">{s.url}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge state={s.last_state} />
                {s.is_public && (
                  <Link to={`/status/${s.slug}`} className="text-xs text-emerald-400 hover:underline">
                    Public page →
                  </Link>
                )}
                <button onClick={() => remove(s.id)} className="text-red-400 text-sm hover:underline">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}