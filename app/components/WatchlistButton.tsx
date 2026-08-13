"use client";
import { useEffect, useState } from "react";
import { Bookmark, Check } from "lucide-react";

export function WatchlistButton({
  movieSlug,
  compact = false,
}: {
  movieSlug: string;
  compact?: boolean;
}) {
  const [saved, setSaved] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(async () => {
      const response = await fetch("/api/library");
      if (response.ok) {
        const data = (await response.json()) as { saved: { slug: string }[] };
        setSaved(data.saved.some((movie) => movie.slug === movieSlug));
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [movieSlug]);
  async function toggle() {
    const next = !saved;
    setSaved(next);
    const response = await fetch("/api/library", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ movieSlug, saved: next }),
    });
    if (!response.ok) setSaved(!next);
  }
  return (
    <button
      className={compact ? "catalog-save compact" : "button button-secondary"}
      type="button"
      disabled={!ready}
      aria-pressed={saved}
      onClick={() => void toggle()}
    >
      {saved ? <Check size={17} /> : <Bookmark size={17} />}{" "}
      {compact ? (
        <span className="sr-only">
          {saved ? "Remove from watchlist" : "Add to watchlist"}
        </span>
      ) : saved ? (
        "In watchlist"
      ) : (
        "Watchlist"
      )}
    </button>
  );
}
