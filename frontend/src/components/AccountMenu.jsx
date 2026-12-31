import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, LayoutDashboard, LogOut, Settings, Bell } from "lucide-react";
import { api, getToken, subscribeAuth } from "@/api";

export default function AccountMenu({ compact = false }) {
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const menuRef = useRef(null);
  const nav = useNavigate();
  const token = getToken();

  useEffect(() => {
    if (!token) {
      setProfile(null);
      return;
    }
    let active = true;
    api.me().then((data) => active && setProfile(data)).catch(() => {});
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    function close(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  useEffect(() => subscribeAuth(() => setOpen(false)), []);

  function logout() {
    api.logout();
    setProfile(null);
    setOpen(false);
    nav("/login");
  }

  if (!token) return null;

  const email = profile?.email || "Account";
  const initials = email === "Account" ? "U" : email.charAt(0).toUpperCase();

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Open account menu"
        className="flex max-w-52 items-center gap-2.5 rounded-full border bg-background px-2 py-1.5 text-left transition hover:bg-muted"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-700 dark:text-emerald-400">
          {initials}
        </span>
        {!compact && (
          <span className="min-w-0">
            <span className="block truncate text-xs font-semibold leading-tight">My account</span>
            <span className="block max-w-28 truncate text-[11px] text-muted-foreground leading-tight">{email}</span>
          </span>
        )}
        <ChevronDown className={`size-3.5 shrink-0 text-muted-foreground transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+0.5rem)] z-[60] w-64 overflow-hidden rounded-xl border bg-popover p-1.5 shadow-xl">
          <div className="border-b px-3 py-2.5">
            <p className="truncate text-sm font-semibold">{email}</p>
            <p className="text-xs text-muted-foreground">Nirbhoy workspace</p>
          </div>
          <Link to="/dashboard" onClick={() => setOpen(false)} className="account-menu-item"><LayoutDashboard /> Dashboard</Link>
          <Link to="/sites" onClick={() => setOpen(false)} className="account-menu-item"><Settings /> Manage sites</Link>
          <Link to="/settings" onClick={() => setOpen(false)} className="account-menu-item"><Bell /> Alert settings</Link>
          <button type="button" onClick={logout} className="account-menu-item w-full text-destructive"><LogOut /> Sign out</button>
        </div>
      )}
    </div>
  );
}
