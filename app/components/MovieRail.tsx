"use client";

import { useRef, type KeyboardEvent } from "react";
import type { Movie, Rail } from "../data/movies";
import { ArrowLeft, ArrowRight } from "./icons";
import { MovieCard } from "./MovieCard";

type MovieRailProps = {
  rail: Rail;
  movies: Movie[];
  savedIds: ReadonlySet<string>;
  onToggleSaved: (movie: Movie) => void;
  onOpenDetails: (movie: Movie) => void;
};

export function MovieRail({
  rail,
  movies,
  savedIds,
  onToggleSaved,
  onOpenDetails,
}: MovieRailProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const railMovies = rail.movieIds.flatMap((id) =>
    movies.filter((movie) => movie.id === id),
  );

  function move(direction: -1 | 1) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({
      left: direction * Math.max(280, track.clientWidth * 0.72),
      behavior: "smooth",
    });
  }

  function handleCardKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const cards = Array.from(
      trackRef.current?.querySelectorAll<HTMLElement>(".movie-card") ?? [],
    );
    const current = cards.indexOf(event.currentTarget);
    const next = event.key === "ArrowRight" ? current + 1 : current - 1;
    if (cards[next]) {
      event.preventDefault();
      cards[next].querySelector<HTMLElement>(".movie-card-poster")?.focus();
      cards[next].scrollIntoView({
        inline: "center",
        block: "nearest",
        behavior: "smooth",
      });
    }
  }

  return (
    <section
      className="movie-rail-section"
      aria-labelledby={`${rail.id}-title`}
    >
      <div className="section-heading">
        <div>
          <h2 id={`${rail.id}-title`}>{rail.title}</h2>
          <p>{rail.subtitle}</p>
        </div>
        <div className="rail-controls" aria-label={`${rail.title} controls`}>
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label={`Scroll ${rail.title} left`}
          >
            <ArrowLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label={`Scroll ${rail.title} right`}
          >
            <ArrowRight size={18} />
          </button>
        </div>
      </div>

      <div className="movie-rail" ref={trackRef}>
        {railMovies.map((movie) => (
          <MovieCard
            key={`${rail.id}-${movie.id}`}
            movie={movie}
            saved={savedIds.has(movie.id)}
            onToggleSaved={onToggleSaved}
            onOpenDetails={onOpenDetails}
            onKeyboardNavigate={handleCardKeys}
            showProgress={rail.id === "continue"}
          />
        ))}
      </div>
    </section>
  );
}
