import { Link } from "react-router-dom";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Zap, Bell, BarChart3, Lock, ArrowRight, Activity, Check } from "lucide-react";
import AccountMenu from "@/components/AccountMenu";
import { getToken, subscribeAuth } from "@/api";

export default function Landing() {
  const token = useSyncExternalStore(subscribeAuth, getToken, () => null);

  return (
    <div className="min-h-screen bg-background landing-glow">
      <nav className="relative z-10 border-b border-border/70 px-5 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link to="/" className="font-bold text-lg flex items-center gap-2.5" aria-label="Go to Nirbhoy home">
            <span className="brand-mark"><ShieldCheck /></span>Nirbhoy
          </Link>
          {token ? (
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost" size="sm"><Link to="/dashboard">Workspace</Link></Button>
              <AccountMenu />
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost" size="sm"><Link to="/login">Sign in</Link></Button>
              <Button asChild size="sm" className="h-9 px-4">
                <Link to="/register" className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span>Get started</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </nav>

      <main>
        <section className="max-w-6xl mx-auto px-5 pt-20 pb-16 sm:pt-28 sm:pb-24">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
              <span className="size-1.5 rounded-full bg-emerald-500" /> Fast, reliable uptime monitoring
            </div>
            <h1 className="mt-6 text-4xl sm:text-6xl lg:text-7xl font-bold tracking-[-0.045em] leading-[1.05]">
              Know when your site goes down <span className="text-emerald-600">before your customers do.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg leading-relaxed text-muted-foreground">
              Monitor uptime, SSL health, and performance from one focused workspace—with smart alerts that help you respond faster.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild size="lg" className="h-12 px-7 font-semibold">
                <Link to="/register" className="inline-flex items-center gap-2.5 whitespace-nowrap">
                  <span>Start monitoring free</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-7 font-semibold">
                <Link to="/login">Sign in to workspace</Link>
              </Button>
            </div>
            <p className="mt-4 flex items-center justify-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Check className="size-3 text-emerald-500" /> No credit card</span>
              <span className="inline-flex items-center gap-1"><Check className="size-3 text-emerald-500" /> Self-hosted</span>
            </p>
          </div>

          <div className="relative mt-16 sm:mt-20 rounded-2xl border bg-card/80 p-2 shadow-2xl shadow-emerald-950/10">
            <div className="rounded-xl border bg-background p-5 sm:p-7">
              <div className="flex items-center justify-between border-b pb-4">
                <div><p className="font-semibold">System overview</p><p className="text-xs text-muted-foreground">Live monitoring workspace</p></div>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700">All systems operational</span>
              </div>
              <div className="grid sm:grid-cols-3 gap-3 pt-5">
                {[["Uptime", "99.99%", Activity], ["Response", "142 ms", Zap], ["Alerts", "Active", Bell]].map(([label, value, Icon]) => (
                  <div key={label} className="rounded-xl border bg-muted/30 p-4">
                    <Icon className="size-4 text-emerald-600" />
                    <p className="mt-3 text-2xl font-bold">{value}</p>
                    <p className="text-xs text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="border-y bg-muted/25">
          <div className="max-w-6xl mx-auto px-5 py-20 grid md:grid-cols-3 gap-5">
            {[
              [Activity, "Continuous monitoring", "Check performance and availability on a schedule that fits your stack."],
              [Bell, "Actionable alerts", "Get clear Telegram notifications enriched with AI-powered explanations."],
              [Lock, "SSL & security insights", "Track certificate expiry and health signals before they become incidents."],
              [BarChart3, "Clear health scores", "Understand uptime, response speed, headers, and SSL at a glance."],
              [ShieldCheck, "Safe by default", "Built-in URL validation helps protect your monitoring infrastructure."],
              [ArrowRight, "Public status pages", "Share dependable status updates with customers and stakeholders."],
            ].map(([Icon, title, desc]) => (
              <div key={title} className="rounded-xl border bg-card p-6 transition hover:-translate-y-0.5 hover:shadow-lg">
                <span className="grid size-9 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600"><Icon className="size-4" /></span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="max-w-6xl mx-auto px-5 py-8 flex flex-col sm:flex-row gap-3 items-center justify-between text-sm text-muted-foreground">
        <Link to="/" className="flex items-center gap-2" aria-label="Go to Nirbhoy home"><span className="brand-mark size-7"><ShieldCheck /></span><strong className="text-foreground">Nirbhoy</strong></Link>
        <p>Reliable monitoring, built for teams that care.</p>
      </footer>
    </div>
  );
}