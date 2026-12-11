import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { relativeDate } from "../lib/stages";
import AppShell from "../components/AppShell";

const PAGE_SIZE = 9;

export default function Feed() {
  const { profile } = useAuth();
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const interests =
    profile?.interests && profile.interests.length > 0
      ? profile.interests
      : ["Technology", "Career", "Finance"];

  const [selectedInterests, setSelectedInterests] = useState(interests);
  const [sortBy, setSortBy] = useState("spread"); // "spread" | "newest" | "oldest"
  const [dateFilter, setDateFilter] = useState("all"); // "all" | "24h" | "7d" | "30d"
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSelectedInterests(interests);
  }, [JSON.stringify(interests)]);

  useEffect(() => {
    setPage(1);
  }, [selectedInterests, sortBy, dateFilter]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    (async () => {
      try {
        const results = await Promise.all(
          interests.slice(0, 6).map(async (interest) => {
            const res = await fetch(`/api/news?q=${encodeURIComponent(interest)}`);
            if (!res.ok) return [];
            const data = await res.json();
            return (data.items || []).slice(0, 12).map((item) => ({ ...item, interest }));
          })
        );

        if (!active) return;

        // Interleave (round-robin) so interests are spread out rather than grouped
        const interleaved = [];
        const maxLen = Math.max(0, ...results.map((r) => r.length));
        for (let i = 0; i < maxLen; i++) {
          for (const bucket of results) {
            if (bucket[i]) {
              interleaved.push(bucket[i]);
            }
          }
        }
        setArticles(interleaved);
      } catch (err) {
        console.error("Failed to load news feed:", err);
        if (active) setError("Could not load latest news right now.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [JSON.stringify(interests)]);

  const toggleInterest = (item) => {
    setSelectedInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const activeInterestsList = interests.slice(0, 6);
  const allSelected =
    activeInterestsList.length > 0 &&
    activeInterestsList.every((item) => selectedInterests.includes(item));

  const visibleArticles = useMemo(() => {
    const now = Date.now();
    const maxAgeMs =
      dateFilter === "24h"
        ? 86400000
        : dateFilter === "7d"
        ? 7 * 86400000
        : dateFilter === "30d"
        ? 30 * 86400000
        : null;

    const filtered = articles.filter((a) => {
      if (!selectedInterests.includes(a.interest)) return false;
      if (maxAgeMs && a.pubDate) {
        const ts = new Date(a.pubDate).getTime();
        if (!Number.isNaN(ts) && now - ts > maxAgeMs) return false;
      }
      return true;
    });

    if (sortBy === "newest") {
      return [...filtered].sort(
        (a, b) => new Date(b.pubDate || 0).getTime() - new Date(a.pubDate || 0).getTime()
      );
    }
    if (sortBy === "oldest") {
      return [...filtered].sort(
        (a, b) => new Date(a.pubDate || 0).getTime() - new Date(b.pubDate || 0).getTime()
      );
    }
    return filtered;
  }, [articles, selectedInterests, sortBy, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(visibleArticles.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedArticles = visibleArticles.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <AppShell
      active="feed"
      headerTitle="Feed"
      headerSubtitle="Latest news across your interests"
      headerRight={
        <Link to="/app/profile?edit=1" className="cm-btn cm-btn-secondary">
          Edit interests
        </Link>
      }
    >
      {/* Sort & Filter Controls */}
      <section className="cm-card p-lg flex flex-col gap-md">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <div className="flex flex-wrap items-center gap-md">
            <span className="font-label text-label-md cm-muted">Interests:</span>
            <button
              type="button"
              onClick={() => setSelectedInterests(allSelected ? [] : activeInterestsList)}
              className="font-label text-label-sm cm-ink px-sm py-xs border cm-border cm-surface-2 no-underline"
            >
              {allSelected ? "Deselect all" : "Select all"}
            </button>
            {activeInterestsList.map((item) => (
              <label key={item} className="inline-flex items-center gap-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedInterests.includes(item)}
                  onChange={() => toggleInterest(item)}
                  className="rounded-sm cm-border"
                />
                <span className="font-label text-label-md cm-text">{item}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-sm">
            <select
              aria-label="Filter by date and time"
              className="min-h-[40px] pl-md pr-3xl py-xs rounded-none border cm-border cm-surface cm-text font-label text-label-md focus:outline-none focus:ring-0 focus:[border-color:var(--primary)]"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            >
              <option value="all">All time</option>
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>

            <select
              aria-label="Sort articles"
              className="min-h-[40px] pl-md pr-3xl py-xs rounded-none border cm-border cm-surface cm-text font-label text-label-md focus:outline-none focus:ring-0 focus:[border-color:var(--primary)]"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="spread">Spread by interest</option>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="cm-card p-2xl">
          <p className="font-body text-body-md cm-muted">Loading latest articles…</p>
        </div>
      ) : error ? (
        <div className="cm-card p-2xl">
          <p className="font-body text-body-md cm-danger-ink">{error}</p>
        </div>
      ) : visibleArticles.length === 0 ? (
        <div className="cm-card p-2xl">
          <p className="font-body text-body-md cm-muted">
            No articles match your current filters.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
            {pagedArticles.map((article, idx) => (
              <article
                key={`${article.link}-${idx}`}
                className="cm-card cm-shadow-1 p-xl flex flex-col justify-between gap-md"
              >
                <div className="flex flex-col gap-sm">
                  <div className="flex items-center justify-between gap-sm">
                    <span className="cm-pill cm-primary-soft cm-on-primary-soft font-label text-label-sm">
                      {article.interest}
                    </span>
                    <span className="font-label text-label-sm cm-muted shrink-0">
                      {article.pubDate ? relativeDate(article.pubDate) : "Recent"}
                    </span>
                  </div>
                  <h2 className="font-headline text-headline-sm font-bold cm-text leading-snug">
                    {article.title}
                  </h2>
                </div>

                <div className="pt-md border-t cm-border flex items-center justify-between gap-sm">
                  <span className="font-label text-label-sm cm-muted truncate">
                    {article.source}
                  </span>
                  <a
                    href={article.link}
                    target="_blank"
                    rel="noreferrer"
                    className="font-label text-label-md cm-ink shrink-0"
                  >
                    Read article →
                  </a>
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-md pt-md">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="cm-btn cm-btn-secondary !min-h-[40px] !py-xs !px-lg"
              >
                ← Previous
              </button>
              <span className="font-label text-label-md cm-muted cm-num">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="cm-btn cm-btn-secondary !min-h-[40px] !py-xs !px-lg"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
