"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../lib/auth-context";
import { useRouter } from "next/navigation";
import { api, UrlItem } from "../lib/api";
import Navbar from "../components/Navbar";

export default function DashboardPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  // URL shortening form
  const [longUrl, setLongUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [expiresInHours, setExpiresInHours] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [shortenLoading, setShortenLoading] = useState(false);
  const [shortenResult, setShortenResult] = useState<{
    shortUrl: string;
    shortCode: string;
  } | null>(null);
  const [shortenError, setShortenError] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // URL list
  const [urls, setUrls] = useState<UrlItem[]>([]);
  const [urlsLoading, setUrlsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteLoadingCode, setDeleteLoadingCode] = useState<string | null>(null);
  const [deleteConfirmCode, setDeleteConfirmCode] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const fetchUrls = useCallback(async () => {
    try {
      setUrlsLoading(true);
      const data = await api.getMyUrls(page, 10);
      setUrls(data.urls);
      setTotalCount(data.totalCount);
    } catch {
      // silently fail on fetch error
    } finally {
      setUrlsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchUrls();
    }
  }, [isAuthenticated, fetchUrls]);

  const handleShorten = async (e: React.FormEvent) => {
    e.preventDefault();
    setShortenError("");
    setShortenResult(null);
    setShortenLoading(true);

    try {
      const result = await api.shortenUrl({
        url: longUrl,
        customCode: customCode || undefined,
        expiresInHours: expiresInHours ? parseInt(expiresInHours) : undefined,
      });

      if (result.success && result.shortUrl) {
        setShortenResult({
          shortUrl: result.shortUrl,
          shortCode: result.shortCode!,
        });
        setLongUrl("");
        setCustomCode("");
        setExpiresInHours("");
        setShowAdvanced(false);
        fetchUrls(); // Refresh the list
      } else {
        setShortenError(result.message || "Failed to shorten URL");
      }
    } catch (error) {
      setShortenError(
        error instanceof Error ? error.message : "Failed to shorten URL"
      );
    } finally {
      setShortenLoading(false);
    }
  };

  const handleDelete = async (shortCode: string) => {
    setDeleteError("");
    setDeleteLoadingCode(shortCode);
    try {
      const result = await api.deleteUrl(shortCode);
      if (result.success) {
        fetchUrls();
      } else {
        setDeleteError(result.message || "Failed to delete URL");
      }
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "Failed to delete URL"
      );
    } finally {
      setDeleteLoadingCode(null);
    }
  };

  const handleCopy = (text: string, code: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  // Filtered URLs
  const filteredUrls = urls.filter((url) =>
    url.shortCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
    url.longUrl.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Stats calculation
  const totalClicks = urls.reduce((sum, u) => sum + u.clickCount, 0);
  const avgClicks = urls.length > 0 ? (totalClicks / urls.length).toFixed(1) : "0";
  const activeUrls = urls.filter((u) => !u.expiresAt || new Date(u.expiresAt) > new Date()).length;

  if (authLoading) {
    return (
      <>
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="h-8 w-8 rounded-full border-2 border-primary/30 border-t-primary spinner" />
        </main>
      </>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <>
      <Navbar />
      <main className="flex-1 py-8 relative">
        <div className="absolute top-0 right-1/4 h-[350px] w-[350px] rounded-full bg-primary/5 blur-3xl pointer-events-none" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10 space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-in-up">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white">Dashboard</h1>
              <p className="text-sm text-text-muted mt-1">
                Manage, audit, and analyze your shortened links.
              </p>
            </div>
            <div>
              <button
                onClick={fetchUrls}
                disabled={urlsLoading}
                className="rounded-xl border border-white/5 bg-white/5 px-4 py-2.5 text-sm font-bold text-text-muted hover:text-text hover:bg-white/10 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <svg className={`h-4 w-4 ${urlsLoading ? "spinner" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H17" />
                </svg>
                Sync Data
              </button>
            </div>
          </div>

          {/* Stats Section */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in-up" style={{ animationDelay: "80ms" }}>
            {[
              { label: "Total Links", value: totalCount, icon: "M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1", color: "text-indigo-400" },
              { label: "Total Clicks", value: totalClicks, icon: "M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122", color: "text-cyan-400" },
              { label: "Avg. Clicks/Link", value: avgClicks, icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2", color: "text-emerald-400" },
              { label: "Active Links", value: activeUrls, icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z", color: "text-amber-400" },
            ].map((stat, i) => (
              <div key={i} className="glass-card p-5 flex items-center gap-4 border border-white/5 shadow-md">
                <div className={`p-3 rounded-xl bg-white/5 ${stat.color}`}>
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={stat.icon} />
                  </svg>
                </div>
                <div>
                  <div className="text-2xl font-black text-white">{stat.value}</div>
                  <div className="text-xs font-semibold text-text-muted uppercase tracking-wider">{stat.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Form and List Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Form Column */}
            <div className="lg:col-span-4 space-y-6 animate-fade-in-up" style={{ animationDelay: "150ms" }}>
              <div className="glass-card p-6 border border-white/10 shadow-lg">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <svg className="h-5 w-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Shorten Link
                </h2>

                <form onSubmit={handleShorten} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">Destination URL</label>
                    <input
                      type="url"
                      value={longUrl}
                      onChange={(e) => setLongUrl(e.target.value)}
                      required
                      placeholder="https://example.com/very/long/url"
                      className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-text placeholder-text-muted/30 transition-all duration-200"
                    />
                  </div>

                  {/* Advanced Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className="text-xs font-semibold text-accent-light hover:text-accent flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <svg className={`h-3 w-3 transition-transform ${showAdvanced ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                    Advanced options
                  </button>

                  {showAdvanced && (
                    <div className="space-y-3 pt-1 animate-fade-in-up">
                      <div>
                        <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">Custom Alias (Vanity URL)</label>
                        <input
                          type="text"
                          value={customCode}
                          onChange={(e) => setCustomCode(e.target.value)}
                          placeholder="my-brand-code"
                          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-text placeholder-text-muted/30 transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">Expires in (Hours)</label>
                        <input
                          type="number"
                          value={expiresInHours}
                          onChange={(e) => setExpiresInHours(e.target.value)}
                          placeholder="0 (Never expires)"
                          min="0"
                          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-text placeholder-text-muted/30 transition-all"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={shortenLoading || !longUrl}
                    className="w-full btn-primary rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {shortenLoading && (
                      <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white spinner" />
                    )}
                    {shortenLoading ? "Shortening..." : "Create Short Link"}
                  </button>
                </form>

                {/* Error */}
                {shortenError && (
                  <div className="mt-4 rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
                    {shortenError}
                  </div>
                )}

                {/* Shorten Result Card */}
                {shortenResult && (
                  <div className="mt-5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-4 space-y-3 animate-fade-in-up">
                    <p className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                      ✓ Created Successfully!
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 rounded-lg bg-black/40 border border-white/5 px-3 py-2 text-xs text-accent-light font-mono truncate">
                        {shortenResult.shortUrl}
                      </code>
                      <button
                        onClick={() => handleCopy(shortenResult.shortUrl, "shorten-result")}
                        className="rounded-lg bg-white/5 border border-white/5 px-3 py-2 text-xs font-bold text-text-muted hover:text-text hover:bg-white/10 transition-all"
                      >
                        {copiedCode === "shorten-result" ? "Copied" : "Copy"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* List Column */}
            <div className="lg:col-span-8 space-y-6 animate-fade-in-up" style={{ animationDelay: "220ms" }}>
              <div className="glass-card border border-white/5 shadow-xl overflow-hidden">
                {/* Filters header */}
                <div className="px-6 py-5 border-b border-white/5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <h2 className="text-lg font-bold text-white">Your Short Links</h2>
                  <div className="relative w-full sm:max-w-xs">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search links..."
                      className="w-full rounded-xl border border-white/10 bg-white/5 pl-9 pr-4 py-2 text-xs text-text placeholder-text-muted/40 transition-all"
                    />
                    <div className="absolute left-3.5 top-3 text-text-muted/40">
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                  </div>
                </div>

                {deleteError && (
                  <div className="mx-6 mt-4 rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400 flex justify-between items-center animate-fade-in-up">
                    <span>{deleteError}</span>
                    <button onClick={() => setDeleteError("")} className="text-text-muted hover:text-text cursor-pointer">
                      ×
                    </button>
                  </div>
                )}

                {urlsLoading ? (
                  <div className="flex items-center justify-center py-20">
                    <div className="h-8 w-8 rounded-full border-2 border-primary/30 border-t-primary spinner" />
                  </div>
                ) : filteredUrls.length === 0 ? (
                  <div className="text-center py-20 space-y-3">
                    <svg className="mx-auto h-12 w-12 text-text-muted/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101" />
                    </svg>
                    <p className="text-sm font-semibold text-text-muted">No shortened links found</p>
                    <p className="text-xs text-text-muted/50">Shorten a URL on the left panel to begin.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/5">
                    {filteredUrls.map((url) => (
                      <div key={url.shortCode} className="p-6 hover:bg-white/[0.01] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        {/* URL Details */}
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex items-center gap-3">
                            <a
                              href={url.shortUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-mono font-bold text-accent-light hover:text-accent transition-colors"
                            >
                              /{url.shortCode}
                            </a>
                            <button
                              onClick={() => handleCopy(url.shortUrl, url.shortCode)}
                              className="text-text-muted/60 hover:text-text transition-colors cursor-pointer"
                              title="Copy short link"
                            >
                              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                              </svg>
                            </button>
                            {copiedCode === url.shortCode && (
                              <span className="rounded-md bg-accent/10 px-1.5 py-0.5 text-[9px] font-bold text-accent-light uppercase">
                                Copied
                              </span>
                            )}
                          </div>
                          <a
                            href={url.longUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-text-muted hover:text-white transition-colors truncate block max-w-md"
                            title={url.longUrl}
                          >
                            {url.longUrl}
                          </a>
                          <div className="flex items-center gap-4 text-[10px] text-text-muted/60 pt-1">
                            <span className="flex items-center gap-1">
                              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              {formatDate(url.createdAt)}
                            </span>
                            {url.expiresAt && (
                              <span className="flex items-center gap-1 text-yellow-500/80">
                                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Exp: {formatDate(url.expiresAt)}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Actions & Metrics */}
                        <div className="flex items-center justify-between sm:justify-end gap-6 shrink-0">
                          <div className="flex flex-col text-right">
                            <span className="text-base font-black text-white">{url.clickCount}</span>
                            <span className="text-[9px] font-semibold text-text-muted uppercase tracking-wider">Total clicks</span>
                          </div>

                          <button
                            onClick={() => setDeleteConfirmCode(url.shortCode)}
                            disabled={deleteLoadingCode === url.shortCode}
                            className="rounded-lg border border-red-500/10 hover:border-red-500/30 hover:bg-red-500/10 px-3.5 py-2 text-xs font-bold text-red-400 transition-all cursor-pointer"
                          >
                            {deleteLoadingCode === url.shortCode ? "Deleting" : "Delete"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {totalCount > 10 && (
                  <div className="px-6 py-4 border-t border-white/5 flex items-center justify-between">
                    <p className="text-xs text-text-muted">
                      Page {page + 1} of {Math.ceil(totalCount / 10)}
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                        disabled={page === 0}
                        className="rounded-lg bg-white/5 border border-white/5 px-3 py-1.5 text-xs font-semibold text-text-muted hover:text-text hover:bg-white/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setPage((p) => p + 1)}
                        disabled={(page + 1) * 10 >= totalCount}
                        className="rounded-lg bg-white/5 border border-white/5 px-3 py-1.5 text-xs font-semibold text-text-muted hover:text-text hover:bg-white/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {deleteConfirmCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md animate-fade-in">
          <div className="glass-card max-w-sm w-full p-6 mx-4 border border-white/10 shadow-2xl space-y-6">
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">Delete Short URL?</h3>
              <p className="text-xs text-text-muted leading-relaxed">
                This will instantly invalidate the short link redirect. This action is final and cannot be reversed.
              </p>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmCode(null)}
                className="rounded-xl border border-white/5 bg-white/5 px-4.5 py-2.5 text-xs font-bold text-text-muted hover:text-text hover:bg-white/10 transition-colors cursor-pointer"
              >
                Keep Link
              </button>
              <button
                onClick={() => {
                  const code = deleteConfirmCode;
                  setDeleteConfirmCode(null);
                  handleDelete(code);
                }}
                disabled={deleteLoadingCode === deleteConfirmCode}
                className="rounded-xl bg-gradient-to-r from-red-500 to-rose-600 px-4.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-red-500/20 hover:scale-[1.01] hover:shadow-red-500/35 transition-all cursor-pointer"
              >
                Delete Link
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
