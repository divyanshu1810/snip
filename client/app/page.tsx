"use client";

import Link from "next/link";
import Navbar from "./components/Navbar";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-20 pb-16 md:pt-32 md:pb-24">
          {/* Background Grid Pattern & Blobs */}
          <div className="absolute inset-0 dots-pattern opacity-[0.03] pointer-events-none" />
          <div className="absolute top-0 right-1/4 h-[500px] w-[500px] rounded-full bg-primary/10 blur-3xl pointer-events-none" />
          <div className="absolute bottom-10 left-1/4 h-96 w-96 rounded-full bg-accent/8 blur-3xl pointer-events-none" />

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Text Area */}
              <div className="lg:col-span-7 space-y-8 text-left animate-fade-in-up">
                {/* Badge */}
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-semibold text-primary-light">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                  </span>
                  Enterprise Microservices Architecture
                </div>

                <h1 className="text-5xl sm:text-6xl font-black tracking-tight leading-[1.1] text-white">
                  Shorten URLs.<br />
                  <span className="gradient-text">Scale Instantly.</span>
                </h1>

                <p className="text-lg text-text-muted leading-relaxed max-w-xl">
                  Snip is a production-grade URL shortener powered by Spring Boot, gRPC, and Redis. Generates Snowflake short-codes with sub-millisecond response times.
                </p>

                {/* CTA Buttons */}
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
              </div>

              {/* Mock Dashboard Preview */}
              <div className="lg:col-span-5 animate-fade-in-up" style={{ animationDelay: "200ms" }}>
                <div className="gradient-border p-0.5 shadow-2xl">
                  <div className="bg-[#0b0f19] rounded-[1.2rem] p-6 space-y-6 relative overflow-hidden">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-white/5 pb-4">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full bg-red-500/80" />
                        <span className="h-3 w-3 rounded-full bg-yellow-500/80" />
                        <span className="h-3 w-3 rounded-full bg-green-500/80" />
                      </div>
                      <span className="text-[10px] font-mono text-text-muted/40">snip-console v1.0</span>
                    </div>

                    {/* Preview URL Box */}
                    <div className="space-y-2.5">
                      <div className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">Destination URL</div>
                      <div className="rounded-lg bg-white/5 border border-white/5 px-4 py-2.5 text-xs text-text-muted truncate font-mono">
                        https://github.com/google-deepmind/antigravity
                      </div>
                    </div>

                    {/* Shortened Output */}
                    <div className="space-y-2.5 bg-primary/5 rounded-xl border border-primary/10 p-4">
                      <div className="text-[11px] font-semibold text-primary-light uppercase tracking-wider">Generated Snip Link</div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-sm font-bold text-accent-light font-mono truncate">
                          http://snip.io/oga9WGe
                        </div>
                        <span className="rounded-md bg-accent/10 px-2 py-1 text-[10px] font-bold text-accent-light uppercase">
                          Active
                        </span>
                      </div>
                    </div>

                    {/* Stats mini preview */}
                    <div className="grid grid-cols-2 gap-4 text-center border-t border-white/5 pt-4">
                      <div>
                        <div className="text-lg font-bold text-white">12,492</div>
                        <div className="text-[10px] text-text-muted uppercase tracking-wider">Total Clicks</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-emerald-400">99.99%</div>
                        <div className="text-[10px] text-text-muted uppercase tracking-wider">Uptime</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-16 border-t border-white/5 bg-white/[0.01]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
              <div className="space-y-1">
                <div className="text-4xl font-extrabold gradient-text">3.5 Trillion</div>
                <div className="text-sm text-text-muted font-medium">Unique Short Codes Available</div>
              </div>
              <div className="space-y-1">
                <div className="text-4xl font-extrabold gradient-text">&lt; 1.2ms</div>
                <div className="text-sm text-text-muted font-medium">Average Redis Latency</div>
              </div>
              <div className="space-y-1">
                <div className="text-4xl font-extrabold gradient-text">4,096 / ms</div>
                <div className="text-sm text-text-muted font-medium">Snowflake ID Generation Rate</div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-24 border-t border-white/5 relative">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="text-center mb-16 space-y-2">
              <h2 className="text-3xl sm:text-4xl font-bold text-white">
                Engineered for <span className="gradient-text">Performance</span>
              </h2>
              <p className="text-text-muted text-base max-w-lg mx-auto">
                No latency overheads. Served completely from our multi-tiered cache layout.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  icon: (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
                    />
                  ),
                  title: "Sub-millisecond Resolving",
                  desc: "Redis LRU cache configuration returns matching locations in microseconds. Keeps DB connections free.",
                },
                {
                  icon: (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
                    />
                  ),
                  title: "Stateless Gateway Auth",
                  desc: "Spring WebFlux filters parse and authenticate credentials on the edge, caching status checks in Redis.",
                },
                {
                  icon: (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5"
                    />
                  ),
                  title: "gRPC Transport Layer",
                  desc: "Zero REST parsing overheads for internal traffic. Microservices share compile-time safe Protobuf schemas.",
                },
                {
                  icon: (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5"
                    />
                  ),
                  title: "Distributed Snowflake IDs",
                  desc: "Guarantees collision-free short codes without centralized database locking or consensus networks.",
                },
                {
                  icon: (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  ),
                  title: "Rate Limiting Edge Filters",
                  desc: "Edge-based token bucket rate limiters configured natively to protect services against malicious traffic spikes.",
                },
                {
                  icon: (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  ),
                  title: "Soft Delete Controls",
                  desc: "Preserve metadata while removing active status. Instantly flushes Redis cache on deletion requests.",
                },
              ].map((feature, i) => (
                <div
                  key={i}
                  className="glass-card glass-card-hover p-6 border border-white/5"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <svg
                      className="h-5 w-5 text-primary-light"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.8}
                    >
                      {feature.icon}
                    </svg>
                  </div>
                  <h3 className="text-base font-bold text-white">{feature.title}</h3>
                  <p className="mt-2 text-xs text-text-muted leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/5 py-10 bg-[#030712]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-2">
            <p className="text-xs text-text-muted">
              Designed with visual excellence. Powered by Spring Boot, gRPC, PostgreSQL, Redis, and Next.js.
            </p>
            <p className="text-[10px] text-text-muted/40">
              &copy; {new Date().getFullYear()} Snip Shortener Inc. All rights reserved.
            </p>
          </div>
        </footer>
      </main>
    </>
  );
}
