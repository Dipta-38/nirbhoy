import { useEffect, useState } from "react";
import { api } from "../api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Settings() {
  const [user, setUser] = useState(null);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadMe() {
    try {
      const me = await api.get("/api/v1/auth/me");
      setUser(me);
    } catch (e) {
      setMsg(e.message);
    }
  }

  useEffect(() => { loadMe(); }, []);

  async function connect() {
    setMsg("");
    setLoading(true);
    try {
      const res = await api.post("/api/v1/auth/me/telegram/connect");
      window.open(res.url, "_blank");
      setMsg('Press "Start Bot" in Telegram to connect. Then click "Refresh Status" below.');
    } catch (e) {
      setMsg(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function test() {
    setMsg("");
    try {
      await api.post("/api/v1/auth/me/telegram/test");
      setMsg("✅ Test message sent — check your Telegram.");
    } catch (e) {
      setMsg(e.message);
    }
  }

  const connected = !!user?.telegram_chat_id;

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Telegram Alerts</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {connected
              ? "✅ Telegram connected — you will receive alerts for your sites."
              : "⚠️ Not connected yet. Click the button below to connect your Telegram bot."}
          </p>
          <div className="flex gap-2">
            <Button onClick={connect} disabled={loading}>
              {connected ? "Reconnect Telegram" : "Connect Telegram"}
            </Button>
            {connected && (
              <Button variant="outline" onClick={test}>
                Send Test Message
              </Button>
            )}
            <Button variant="ghost" onClick={loadMe}>
              Refresh Status
            </Button>
          </div>
          {msg && <p className="text-sm">{msg}</p>}
        </CardContent>
      </Card>
    </div>
  );
}