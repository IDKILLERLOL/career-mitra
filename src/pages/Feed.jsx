import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { relativeDate } from "../lib/stages";
import AppShell from "../components/AppShell";

export default function Feed() {
  const { profile } = useAuth();
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const interests =
    profile?.interests && profile.interests.length > 0
      ? profile.interests
      : ["Technology", "Career", "Finance"];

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
            return (data.items || []).slice(0, 3).map((item) => ({ ...item, interest }));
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
      {loading ? (
        <div className="cm-card p-2xl">
          <p className="font-body text-body-md cm-muted">Loading latest articles…</p>
        </div>
      ) : error ? (
        <div className="cm-card p-2xl">
          <p className="font-body text-body-md cm-danger-ink">{error}</p>
        </div>
      ) : articles.length === 0 ? (
        <div className="cm-card p-2xl">
          <p className="font-body text-body-md cm-muted">
            No articles found. Try adding more interests in your{" "}
            <Link to="/app/profile?edit=1" className="cm-ink underline">
              Profile
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
          {articles.map((article, idx) => (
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
                  className="font-label text-label-md cm-ink hover:underline shrink-0"
                >
                  Read article →
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </AppShell>
  );
}
