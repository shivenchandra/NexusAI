import { useState } from "react";
import { ArrowLeft, ArrowRight, Building2, Lock, Mail, Moon, Sun } from "lucide-react";
import { api } from "../lib/api";

export default function AuthScreen({ onAuthenticated, dark, onToggleTheme, initialMode = "login", onBack }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "register") {
        await api.register(email, password, companyName);
      }
      await api.login(email, password);
      const user = await api.me();
      onAuthenticated(user);
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFB] dark:bg-[#0B0D12] flex flex-col justify-center items-center px-4 py-12 relative">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="absolute top-5 left-5 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-zinc-100 transition cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to home</span>
        </button>
      )}
      <button
        type="button"
        onClick={onToggleTheme}
        title={dark ? "Switch to light mode" : "Switch to dark mode"}
        className="absolute top-5 right-5 p-2 rounded-xl bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100 transition cursor-pointer"
      >
        {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="w-full max-w-[400px]">
        <div className="flex items-center justify-center mb-8">
          <span className="text-2xl font-bold tracking-tight text-gray-900 dark:text-zinc-100">NexusAI</span>
        </div>

        <div className="bg-white dark:bg-[#13161D] border border-gray-200/90 dark:border-zinc-800 rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.03)] dark:shadow-none p-7">
          <div className="text-center mb-6">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-zinc-100">
              {mode === "login" ? "Sign in to your workspace" : "Create a company workspace"}
            </h1>
            <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
              {mode === "login"
                ? "Search and ask questions across your team's documents"
                : "Set up an isolated multi-tenant knowledge base"}
            </p>
          </div>

          <div className="grid grid-cols-2 bg-gray-100 dark:bg-[#1C2029] p-1 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${
                mode === "login"
                  ? "bg-white dark:bg-[#262B36] text-gray-900 dark:text-zinc-100 shadow-xs"
                  : "text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${
                mode === "register"
                  ? "bg-white dark:bg-[#262B36] text-gray-900 dark:text-zinc-100 shadow-xs"
                  : "text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200"
              }`}
            >
              Register company
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1.5">Company name</label>
                <div className="relative">
                  <Building2 className="h-4 w-4 text-gray-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Acme Inc."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#0F1218] text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 border border-gray-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1.5">Work email</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-gray-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@acme.com"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#0F1218] text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 border border-gray-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-zinc-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-gray-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#0F1218] text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 border border-gray-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                />
              </div>
            </div>

            {error && (
              <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200/80 dark:border-red-900/60 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gray-900 dark:bg-indigo-600 hover:bg-gray-800 dark:hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition cursor-pointer"
            >
              <span>{loading ? "Please wait..." : mode === "login" ? "Continue" : "Create workspace"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400 dark:text-zinc-500 mt-6">
          Enterprise Knowledge Intelligence · Multi-Tenant RAG
        </p>
      </div>
    </div>
  );
}
