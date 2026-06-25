"use client";

import Link from "next/link";
import { useAuth } from "../lib/auth-context";

export default function HeroActions() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="h-12" aria-hidden="true" />;
  }

  if (isAuthenticated) {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <Link
          href="/dashboard"
          className="group relative btn-primary inline-flex items-center gap-2.5 rounded-xl px-7 py-3.5 text-base font-bold text-white shadow-xl hover:scale-105"
        >
          Open Dashboard
          <svg
            className="h-4 w-4 transition-transform group-hover:translate-x-1"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Link
        href="/register"
        className="group relative btn-primary inline-flex items-center gap-2.5 rounded-xl px-7 py-3.5 text-base font-bold text-white shadow-xl hover:scale-105"
      >
        Get Started Free
        <svg
          className="h-4 w-4 transition-transform group-hover:translate-x-1"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
        </svg>
      </Link>
      <Link
        href="/login"
        className="btn-secondary inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-base font-bold text-text-muted hover:text-text"
      >
        Sign In
      </Link>
    </div>
  );
}
