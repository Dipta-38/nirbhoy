import { Routes, Route, Navigate } from "react-router-dom";
import { getToken } from "./api";
import AppShell from "./components/AppShell";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import SiteDetail from "./pages/SiteDetail";
import PublicStatus from "./pages/PublicStatus";
import Sites from "./pages/Sites";
import Landing from "./pages/Landing";

function Private({ children }) {
  return getToken() ? children : <Navigate to="/login" />;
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