"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock3, History, Sparkles, Trash2 } from "lucide-react";
import type { CatalogMovie } from "@/lib/catalog/types";
import { CatalogGrid } from "./CatalogGrid";
type Library = {
  saved: CatalogMovie[];
  history: {
    movieSlug: string;
    positionSeconds: number;
    progressPercent: number;
    completed: boolean;
    movie: CatalogMovie;
  }[];
  continueWatching: {
    movieSlug: string;
    progressPercent: number;
    movie: CatalogMovie;
  }[];
  recommendations: CatalogMovie[];
  historyEnabled: boolean;
};
export function LibraryExperience() {
  const [data, setData] = useState<Library | null>(null);
  async function load() {
    const response = await fetch("/api/library");
    if (response.ok) setData((await response.json()) as Library);
  }
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);
  if (!data)
    return (
      <div className="library-loading">Preparing your personal cinema…</div>
    );
  async function remove(slug: string) {
    await fetch(`/api/library?movie=${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    await load();
  }
  async function preference(enabled: boolean) {
    await fetch("/api/library", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ historyEnabled: enabled }),
    });
    await load();
  }
  return (
    <>
      <section className="library-hero">
        <div>
          <p className="eyebrow">Your personal cinema</p>
          <h1>
            Saved for
            <br />
            the right moment.
          </h1>
        </div>
        <label className="privacy-switch">
          <input
            type="checkbox"
            checked={data.historyEnabled}
            onChange={(e) => void preference(e.target.checked)}
          />
          <span>Viewing history</span>
          <small>
            {data.historyEnabled
              ? "Used privately for resume and recommendations"
              : "Paused and cleared"}
          </small>
        </label>
      </section>
      {data.continueWatching.length ? (
        <section className="catalog-section">
          <div className="catalog-section-heading">
            <div>
              <p className="eyebrow">
                <Clock3 size={14} /> Pick up where you left off
              </p>
              <h2>Continue watching</h2>
            </div>
          </div>
          <div className="continue-grid">
            {data.continueWatching.map((item) => (
              <Link key={item.movieSlug} href={`/watch/${item.movieSlug}`}>
                <img src={item.movie.image} alt="" />
                <span>
                  <strong>{item.movie.title}</strong>
                  <small>{item.progressPercent}% watched</small>
                  <i>
                    <b style={{ width: `${item.progressPercent}%` }} />
                  </i>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      <section className="catalog-section">
        <div className="catalog-section-heading">
          <div>
            <p className="eyebrow">Your watchlist</p>
            <h2>
              {data.saved.length
                ? `${data.saved.length} saved stories`
                : "Nothing saved yet"}
            </h2>
          </div>
        </div>
        {data.saved.length ? (
          <CatalogGrid movies={data.saved} />
        ) : (
          <div className="discovery-empty">
            <Sparkles />
            <strong>Build a night worth remembering</strong>
            <p>Add any movie to your watchlist from its card or detail page.</p>
            <Link className="button button-primary" href="/movies">
              Explore movies
            </Link>
          </div>
        )}
      </section>
      {data.historyEnabled ? (
        <section className="catalog-section">
          <div className="catalog-section-heading">
            <div>
              <p className="eyebrow">
                <History size={14} /> Private activity
              </p>
              <h2>Watch history</h2>
            </div>
            {data.history.length ? (
              <button
                className="filter-reset"
                type="button"
                onClick={async () => {
                  await fetch("/api/library", { method: "DELETE" });
                  await load();
                }}
              >
                Clear history
              </button>
            ) : null}
          </div>
          <div className="history-list">
            {data.history.map((item) => (
              <article key={item.movieSlug}>
                <img src={item.movie.poster} alt="" />
                <div>
                  <strong>{item.movie.title}</strong>
                  <span>
                    {item.completed
                      ? "Completed"
                      : `${item.progressPercent}% watched`}
                  </span>
                </div>
                <Link href={`/watch/${item.movieSlug}`}>Resume</Link>
                <button
                  type="button"
                  aria-label={`Remove ${item.movie.title} from history`}
                  onClick={() => void remove(item.movieSlug)}
                >
                  <Trash2 />
                </button>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      <section className="catalog-section">
        <div className="catalog-section-heading">
          <div>
            <p className="eyebrow">Transparent recommendations</p>
            <h2>Because of what you watch</h2>
            <p>
              Ranked deterministically by shared genres, people, studios,
              freshness, and editorial features—never presented as AI.
            </p>
          </div>
        </div>
        <CatalogGrid movies={data.recommendations} />
      </section>
    </>
  );
}
