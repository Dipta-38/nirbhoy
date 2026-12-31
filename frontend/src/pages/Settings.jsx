import { useEffect, useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell, CheckCircle2, Loader2, Send } from "lucide-react";

export default function Settings() {
  const [chatId, setChatId] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [connectUrl, setConnectUrl] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.me()
      .then((profile) => {
        setChatId(profile.telegram_chat_id || "");
        setSaved(Boolean(profile.telegram_chat_id));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    api.telegramStatus()
      .then((status) => {
        if (!status.configured) setError(status.reason);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!connectUrl) return;
    let attempts = 0;
    const timer = window.setInterval(async () => {
      attempts += 1;
      try {
        const profile = await api.me();
        if (profile.telegram_chat_id) {
          setChatId(profile.telegram_chat_id);
          setSaved(true);
          setMessage("Telegram connected successfully.");
          window.clearInterval(timer);
        }
      } catch {
        // Keep polling until the connection link expires.
      }
      if (attempts >= 15) window.clearInterval(timer);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [connectUrl]);

  async function save(event) {
    event.prevent.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const profile = await api.updateTelegram(chatId.trim());
      setSaved(Boolean(profile.telegram_chat_id));
      setMessage("Telegram chat ID saved.");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function test() {
    setTesting(true);
    setError("");
    setMessage("");
    try {
      await api.testTelegram();
      setMessage("Test message sent. Check your Telegram chat.");
    } catch (e) {
      setError(e.message);
    } finally {
      setTesting(false);
    }
  }

  async function connectTelegram() {
    setConnecting(true);
    setError("");
    setMessage("");
    try {
      const result = await api.telegramConnectLink();
      setConnectUrl(result.url);
      window.open(result.url, "_blank", "noopener,noreferrer");
      setMessage("Telegram opened. Complete the connection by pressing Start.");
    } catch (e) {
      setError(e.message);
    } finally {
      setConnecting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Alert settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Configure Telegram notifications for monitored site changes.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Bell className="size-4 text-emerald-600" /> Telegram alerts</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading settings…</div>
          ) : (
            <form onSubmit={save} className="space-y-4">
              <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
                Connect in one click: Telegram verifies your chat and securely links it to your Nirbhoy account. The server must have <code>TELEGRAM_BOT_TOKEN</code> and <code>TELEGRAM_BOT_USERNAME</code> configured.
              </div>
              <Button type="button" onClick={connectTelegram} disabled={connecting}>
                {connecting ? <Loader2 className="animate-spin" /> : <Send />}
                {connecting ? "Creating secure link…" : "Connect Telegram"}
              </Button>
              {connectUrl && (
                <p className="text-sm text-muted-foreground">
                  Telegram did not open? <a href={connectUrl} target="_blank" rel="noreferrer" className="font-medium text-emerald-600 hover:underline">Open the connection link</a>
                </p>
              )}
              <label className="grid gap-1.5 text-sm font-medium">
                Telegram chat ID
                <Input value={chatId} onChange={(e) => setChatId(e.target.value)} placeholder="e.g. 123456789" required />
              </label>
              {error && <div role="alert" className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
              {message && <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"><CheckCircle2 className="size-4" />{message}</div>}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="animate-spin" /> : null}{saving ? "Saving…" : "Save chat ID"}
                </Button>
                <Button type="button" variant="outline" disabled={!saved || testing} onClick={test}>
                  {testing ? <Loader2 className="animate-spin" /> : <Send />}{testing ? "Sending…" : "Send test message"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
