"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../lib/auth-context";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "../components/Navbar";

export default function LoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, isLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await login({ email, password });
    setLoading(false);

    if (result.success) {
      router.push("/dashboard");
    } else {
      setError(result.message || "Invalid credentials. Please try again.");
    }
  };

  if (!isLoading && isAuthenticated) {
    return null;
  }

  return (
    <>
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-20 relative">
        {/* Background visual blobs */}
        <div className="absolute top-1/4 left-1/3 h-96 w-96 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/3 h-80 w-80 rounded-full bg-accent/5 blur-3xl pointer-events-none" />

        <div className="w-full max-w-md animate-fade-in-up relative z-10">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-extrabold tracking-tight text-white">
              Welcome <span className="gradient-text">Back</span>
            </h1>
            <p className="mt-2.5 text-sm text-text-muted">
              Access your microservices-backed URL shortener panel
            </p>
          </div>

          <div className="glass-card p-8 sm:p-10 border border-white/10 shadow-2xl relative overflow-hidden">
            {/* Dots overlay for texture */}
            <div className="absolute inset-0 dots-pattern opacity-[0.03] pointer-events-none" />

            <form id="login-form" onSubmit={handleSubmit} className="space-y-6 relative z-10">
              {error && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3.5 text-sm text-red-400 flex items-start gap-2 animate-fade-in-up">
                  <svg className="h-5 w-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-2"
                >
                  Email Address
                </label>
                <div className="relative">
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/10 bg-white/5 pl-4 pr-10 py-3 text-sm text-text placeholder-text-muted/30 transition-all duration-200 focus:bg-white/[0.08]"
                  />
                  <div className="absolute right-3.5 top-3.5 text-text-muted/40">
                    <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                    </svg>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-2"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/10 bg-white/5 pl-4 pr-10 py-3 text-sm text-text placeholder-text-muted/30 transition-all duration-200 focus:bg-white/[0.08]"
                  />
                  <div className="absolute right-3.5 top-3.5 text-text-muted/40">
                    <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                </div>
              </div>

              <button
                id="login-submit-btn"
                type="submit"
                disabled={loading}
                className="w-full btn-primary rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading && (
                  <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white spinner" />
                )}
                {loading ? "Signing in..." : "Sign in to Dashboard"}
              </button>
            </form>

            <div className="mt-8 text-center border-t border-white/5 pt-6">
              <p className="text-sm text-text-muted">
                New to Snip?{" "}
                <Link
                  id="login-to-register-link"
                  href="/register"
                  className="font-bold text-accent-light hover:text-accent transition-colors"
                >
                  Create an account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
