import { Link, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Globe, LogOut, ShieldCheck, Menu, X, Bell } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getToken, api } from "@/api";
import AccountMenu from "@/components/AccountMenu";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/sites", label: "Sites", icon: Globe },
  { to: "/settings", label: "Alert settings", icon: Bell },
];

export default function AppShell({ children }) {
  const loc = useLocation();
  const nav = useNavigate();
  const loggedIn = !!getToken();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-muted/20">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 border-r bg-card transition-transform md:relative md:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="h-16 px-5 flex items-center justify-between border-b">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg" aria-label="Go to Nirbhoy home">
            <span className="brand-mark size-8"><ShieldCheck /></span>Nirbhoy
          </Link>
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen(false)}><X /></Button>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                loc.pathname.startsWith(to)
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t bg-card">
          {loggedIn ? (
            <div className="space-y-2">
              <AccountMenu compact />
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2 text-muted-foreground"
                onClick={() => {
                  api.logout();
                  nav("/login");
                }}
              >
                <LogOut className="w-4 h-4" /> Logout
              </Button>
            </div>
          ) : (
            <Button asChild size="sm" className="w-full">
              <Link to="/login">Login</Link>
            </Button>
          )}
        </div>
      </aside>
      {mobileOpen && <button className="fixed inset-0 z-40 bg-black/30 md:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 border-b px-4 sm:px-6 flex items-center justify-between glass sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen(true)}><Menu /></Button>
            <div>
              <p className="text-xs text-muted-foreground">Workspace</p>
              <p className="text-sm font-semibold">{loc.pathname === "/dashboard" ? "Overview" : "Sites"}</p>
            </div>
          </div>
          {loggedIn && (
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-flex text-xs px-2.5 py-1.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium">
                <span className="inline-block size-1.5 rounded-full bg-emerald-500 mr-1.5" /> API connected
              </span>
              <AccountMenu compact />
            </div>
          )}
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">{children}</main>
      </div>
    </div>
  );
}