import { Routes, Route, Link, Navigate, useNavigate } from "react-router-dom";
import { getToken, api } from "./api";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import SiteDetail from "./pages/SiteDetail";
import PublicStatus from "./pages/PublicStatus";

function Nav() {
  const nav = useNavigate();
  const loggedIn = !!getToken();
  return (
    <nav className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
      <Link to="/" className="font-bold text-lg">
        🛡️ Nirbhoy
      </Link>
      <div className="flex gap-4 text-sm">
        {loggedIn ? (
          <>
            <Link to="/dashboard" className="hover:text-emerald-400">Dashboard</Link>
            <button
              onClick={() => { api.logout(); nav("/login"); }}
              className="hover:text-red-400"
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="hover:text-emerald-400">Login</Link>
            <Link to="/register" className="hover:text-emerald-400">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}

function Private({ children }) {
  return getToken() ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <div className="min-h-screen">
      <Nav />
      <Routes>
        <Route path="/" element={<Navigate to={getToken() ? "/dashboard" : "/login"} />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
        <Route path="/site/:id" element={<Private><SiteDetail /></Private>} />
        <Route path="/status/:slug" element={<PublicStatus />} />
      </Routes>
    </div>
  );
}