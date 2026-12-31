import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { api } from "../api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck, ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const location = useLocation();

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await api.login(email, password, keepSignedIn);
      nav(location.state?.from || "/dashboard", { replace: true });
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <Link to="/" className="auth-back"><ArrowLeft className="size-4" /> Back to home</Link>
      <Link to="/" className="auth-brand" aria-label="Go to Nirbhoy home"><span className="brand-mark"><ShieldCheck /></span><strong>Nirbhoy</strong></Link>
      <Card className="auth-card">
        <CardHeader className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">Welcome back</div>
          <CardTitle className="text-2xl">Sign in to your workspace</CardTitle>
          <p className="text-sm text-muted-foreground">Monitor your sites, incidents, and uptime in one place.</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <label className="grid gap-1.5 text-sm font-medium">Email
              <Input type="email" placeholder="you@company.com" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">Password
              <div className="relative">
                <Input type={showPassword ? "text" : "password"} placeholder="Enter your password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </label>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={keepSignedIn} onChange={(e) => setKeepSignedIn(e.target.checked)} className="accent-emerald-600" />
              Keep me signed in
            </label>
            {err && <div role="alert" className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">{err}</div>}
            <Button type="submit" className="w-full h-10" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : null}{loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-muted-foreground">New to Nirbhoy? <Link to="/register" className="font-medium text-emerald-600 hover:underline">Create an account</Link></p>
        </CardContent>
      </Card>
    </div>
  );
}