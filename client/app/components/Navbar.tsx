"use client";

import Link from "next/link";
import { useAuth } from "../lib/auth-context";
import { usePathname } from "next/navigation";
import { useState } from "react";

export default function Navbar() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 border-b border-white/5 bg-[#030712]/70 backdrop-blur-xl transition-all duration-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/20 transition-all duration-300 group-hover:scale-105 group-hover:rotate-3">
              <svg
                className="h-4.5 w-4.5 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m9.07-9.07l-1.757 1.757a4.5 4.5 0 010 6.364l4.5-4.5a4.5 4.5 0 00-6.364-6.364"
                />
              </svg>
            </div>
            <span className="text-2xl font-black tracking-tight gradient-text">Snip</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            {isLoading ? (
              <div className="h-9 w-36" aria-hidden="true" />
            ) : isAuthenticated ? (
              <>
                <Link
                  href="/dashboard"
                  className={`text-sm font-semibold transition-all duration-200 relative py-1.5 px-3 rounded-lg ${
                    pathname === "/dashboard"
                      ? "text-primary-light bg-primary/10"
                      : "text-text-muted hover:text-text hover:bg-white/5"
                  }`}
                >
                  Dashboard
                </Link>
                <div className="flex items-center gap-4 border-l border-white/10 pl-6">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-primary/30 to-accent/30 border border-primary/20 text-xs font-bold text-white uppercase">
                      {(user?.name?.[0] || user?.email?.[0] || "U")}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-text-muted max-w-[150px] truncate">
                        {user?.name || "User"}
                      </span>
                      <span className="text-[10px] text-text-muted/60 max-w-[150px] truncate leading-none">
                        {user?.email}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={logout}
                    className="rounded-lg border border-white/5 bg-white/5 px-3 py-1.5 text-xs font-semibold text-text-muted transition-all hover:bg-red-500/10 hover:border-red-500/20 hover:text-red-400"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-semibold text-text-muted transition-colors hover:text-text"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-gradient-to-r from-primary to-accent px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/20 transition-all duration-300 hover:shadow-primary/35 hover:scale-[1.02]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile Toggle */}
          <button
            className="md:hidden p-2 rounded-lg bg-white/5 hover:bg-white/10 text-text-muted hover:text-text transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/5 bg-[#030712]/95 backdrop-blur-2xl px-4 py-4 space-y-3 animate-fade-in-up">
          {isLoading ? null : isAuthenticated ? (
            <>
              <div className="px-3 py-2 flex items-center gap-3 bg-white/5 rounded-xl border border-white/5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-primary/30 to-accent/30 text-xs font-bold text-white">
                  {(user?.name?.[0] || user?.email?.[0] || "U").toUpperCase()}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-text">{user?.name || "User"}</span>
                  <span className="text-xs text-text-muted">{user?.email}</span>
                </div>
              </div>
              <Link
                href="/dashboard"
                className="block px-3 py-2 text-sm font-medium text-text-muted hover:text-text rounded-lg hover:bg-white/5"
                onClick={() => setMobileOpen(false)}
              >
                Dashboard
              </Link>
              <button
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                }}
                className="block w-full text-left px-3 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 rounded-lg"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="block px-3 py-2.5 text-sm font-semibold text-text-muted hover:text-text rounded-lg hover:bg-white/5"
                onClick={() => setMobileOpen(false)}
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="block px-3 py-2.5 text-sm font-bold text-primary-light bg-primary/10 rounded-lg"
                onClick={() => setMobileOpen(false)}
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
