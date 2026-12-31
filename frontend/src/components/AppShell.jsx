import { Link, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Globe, Settings, LogOut, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getToken, api } from "@/api";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/sites", label: "Sites", icon: Globe },
];

export default function AppShell({ children }) {
  const loc = useLocation();
  const nav = useNavigate();
  const loggedIn = !!getToken();

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <aside className="w-60 border-r bg-card hidden md:flex flex-col">
        <div className="p-5 flex items-center gap-2 font-bold text-lg border-b">
          <Shield className="w-5 h-5 text-emerald-500" />
          Nirbhoy
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                loc.pathname.startsWith(to)
                  ? "bg-secondary text-foreground font-medium"
                  : "text-muted-foreground hover:bg-secondary/50"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t">
          {loggedIn ? (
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
          ) : (
            <Button asChild size="sm" className="w-full">
              <Link to="/login">Login</Link>
            </Button>
          )}
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col">
        <header className="h-14 border-b px-6 flex items-center justify-between bg-background/80 backdrop-blur">
          <div className="text-sm text-muted-foreground">
            {loc.pathname === "/dashboard" ? "Overview" : "Monitor"}
          </div>
          {loggedIn && (
            <span className="text-xs px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-500">
              ● API Connected
            </span>
          )}
        </header>
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}