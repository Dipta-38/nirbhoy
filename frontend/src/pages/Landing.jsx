import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Shield, Zap, Bell, BarChart3, Lock } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="border-b px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <div className="font-bold text-lg flex items-center gap-2">
          <Shield className="w-5 h-5 text-emerald-500" /> Nirbhoy
        </div>
        <div className="flex gap-2">
          <Button asChild variant="ghost" size="sm"><Link to="/login">Login</Link></Button>
          <Button asChild size="sm"><Link to="/register">Get Started</Link></Button>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-4xl mx-auto text-center px-6 py-24">
        <h1 className="text-5xl font-bold tracking-tight mb-4">
          Know when your site goes down — <span className="text-emerald-500">before your customers do.</span>
        </h1>
        <p className="text-muted-foreground text-lg mb-8">
          Self-hosted uptime & SSL monitoring with AI-powered explanations and instant Telegram alerts. 100% free to run.
        </p>
        <div className="flex gap-3 justify-center">
          <Button asChild size="lg"><Link to="/register">Start Monitoring Free</Link></Button>
          <Button asChild size="lg" variant="outline"><Link to="/login">Sign in</Link></Button>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 pb-24 grid md:grid-cols-3 gap-6">
        {[
          { icon: Zap, title: "Async Checks", desc: "50+ sites checked in seconds with httpx + asyncio." },
          { icon: Bell, title: "Smart Alerts", desc: "Telegram alerts with AI analysis + inline actions." },
          { icon: BarChart3, title: "Health Score", desc: "SSL, headers, speed graded A+ to F." },
          { icon: Lock, title: "SSL Tracking", desc: "Expiry warnings 7 days before." },
          { icon: Shield, title: "SSRF Protected", desc: "Safe URL validation built-in." },
          { icon: BarChart3, title: "Public Status", desc: "Shareable status pages for your clients." },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="p-6 rounded-xl border bg-card">
            <Icon className="w-5 h-5 text-emerald-500 mb-3" />
            <h3 className="font-semibold mb-1">{title}</h3>
            <p className="text-sm text-muted-foreground">{desc}</p>
          </div>
        ))}
      </section>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        Built with FastAPI, PostgreSQL, React, and 0 ₹ infrastructure.
      </footer>
    </div>
  );
}