import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../api";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const nav = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setErr("");
    try {
      await api.register(email, password);
      await api.login(email, password);
      nav("/dashboard");
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div className="max-w-sm mx-auto mt-20 p-6 bg-slate-900 rounded-xl">
      <h1 className="text-2xl font-bold mb-4">Register</h1>
      <form onSubmit={submit} className="space-y-3">
        <input
          type="email" placeholder="Email" required
          value={email} onChange={(e) => setEmail(e.target.value)}
          className="w-full p-2 bg-slate-800 rounded"
        />
        <input
          type="password" placeholder="Password (min 8)" required minLength={8}
          value={password} onChange={(e) => setPassword(e.target.value)}
          className="w-full p-2 bg-slate-800 rounded"
        />
        {err && <p className="text-red-400 text-sm">{err}</p>}
        <button className="w-full bg-emerald-600 hover:bg-emerald-500 p-2 rounded font-semibold">
          Create account
        </button>
      </form>
      <p className="text-sm text-slate-400 mt-4">
        Already have an account? <Link to="/login" className="text-emerald-400">Login</Link>
      </p>
    </div>
  );
}