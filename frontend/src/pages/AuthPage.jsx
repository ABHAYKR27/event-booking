import { useState } from "react";
import { apiRequest, parseJwtUser } from "../services/api";

export default function AuthPage({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    setLoading(true);
    const address = email.trim().toLowerCase();

    try {
      if (register) {
        await apiRequest("/api/auth/register", {
          method: "POST",
          body: { email: address, password },
        });
      }

      const { token } = await apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: address, password },
      });

      const account = parseJwtUser(token, address);
      if (!account) throw new Error("Invalid session token.");
      onLogin(account);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/15 font-bold text-teal-400 ring-1 ring-teal-500/30">
            EB
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">
              {register ? "Create an account" : "Welcome back"}
            </h1>
            <p className="text-xs text-slate-400">
              Event Booking Platform · MongoDB Replica Set
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Password {register && <span className="text-slate-500">(min 8 chars)</span>}
            </label>
            <input
              type="password"
              minLength={register ? 8 : undefined}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:outline-none"
            />
          </div>

          {message && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
            >
              {message}
            </div>
          )}

          <button
            disabled={loading}
            className="w-full rounded-lg bg-teal-500 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-teal-400 disabled:opacity-50"
          >
            {loading ? "Please wait..." : register ? "Create Account" : "Sign In"}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-800 pt-4 text-center">
          <button
            type="button"
            onClick={() => {
              setRegister(!register);
              setMessage("");
            }}
            className="text-xs font-medium text-teal-400 hover:text-teal-300"
          >
            {register
              ? "Already have an account? Sign in"
              : "New here? Create a customer account"}
          </button>
        </div>
      </div>
    </div>
  );
}
