import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useSyncExternalStore } from "react";
import { getToken, subscribeAuth } from "./api";
import AppShell from "./components/AppShell";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import SiteDetail from "./pages/SiteDetail";
import PublicStatus from "./pages/PublicStatus";
import Sites from "./pages/Sites";
import Settings from "./pages/Settings";
import Landing from "./pages/Landing";

function Private({ children }) {
  const location = useLocation();
  const token = useSyncExternalStore(subscribeAuth, getToken, () => null);
  return token ? children : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/status/:slug" element={<PublicStatus />} />

      {/* Private app shell */}
      <Route
        path="/dashboard"
        element={
          <Private>
            <AppShell><Dashboard /></AppShell>
          </Private>
        }
      />
      <Route
        path="/sites"
        element={
          <Private>
            <AppShell><Sites /></AppShell>
          </Private>
        }
      />
      <Route
        path="/settings"
        element={
          <Private>
            <AppShell><Settings /></AppShell>
          </Private>
        }
      />
      <Route
        path="/site/:id"
        element={
          <Private>
            <AppShell><SiteDetail /></AppShell>
          </Private>
        }
      />
    </Routes>
  );
}