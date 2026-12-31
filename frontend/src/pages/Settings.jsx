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
  }, []);

  async function save(event) {
    event.prevent.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const profile = await api.updateTelegram(chatId);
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
                Start a chat with your configured bot, send it a message, then use the chat ID returned by Telegram. The server must also have <code>TELEGRAM_BOT_TOKEN</code> configured.
              </div>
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
