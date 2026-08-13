"use client";

import type { KeyboardEvent } from "react";
import type { Movie } from "../data/movies";
import { Bookmark, Check, Info, Play } from "./icons";

type MovieCardProps = {
  movie: Movie;
  saved: boolean;
  onToggleSaved: (movie: Movie) => void;
  onOpenDetails: (movie: Movie) => void;
  onKeyboardNavigate: (event: KeyboardEvent<HTMLElement>) => void;
  showProgress?: boolean;
};

export function MovieCard({
  movie,
  saved,
  onToggleSaved,
  onOpenDetails,
  onKeyboardNavigate,
  showProgress = false,
}: MovieCardProps) {
  return (
    <article className={`movie-card tone-${movie.tone}`}>
      <button
        type="button"
        className="movie-card-poster"
        onClick={() => onOpenDetails(movie)}
        onKeyDown={onKeyboardNavigate}
        aria-label={`View details for ${movie.title}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={movie.image} alt="" loading="lazy" />
        <span className="movie-card-shade" />
        <span className="movie-card-play" aria-hidden="true">
          <Play size={18} fill="currentColor" />
        </span>
        <span className="movie-card-copy">
          <span className="movie-card-eyebrow">{movie.eyebrow}</span>
          <strong>{movie.title}</strong>
        </span>
      </button>

      {showProgress && movie.progress ? (
        <div
          className="progress-track"
          aria-label={`${movie.progress}% watched`}
        >
          <span style={{ width: `${movie.progress}%` }} />
        </div>
      ) : null}

      <div className="movie-card-details">
        <div className="movie-card-meta">
          <span className="match">{movie.match}% match</span>
          <span>{movie.year}</span>
          <span>{movie.runtime}</span>
        </div>
        <p>{movie.genres.join(" · ")}</p>
        <div className="movie-card-actions">
          <a
            className="card-action"
            href={`/movies/${movie.id}`}
            aria-label={`Open the full page for ${movie.title}`}
          >
            <Info size={17} />
          </a>
          <button
            type="button"
            className="card-action"
            onClick={() => onToggleSaved(movie)}
            aria-label={
              saved
                ? `Remove ${movie.title} from My List`
                : `Add ${movie.title} to My List`
            }
            aria-pressed={saved}
          >
            {saved ? <Check size={17} /> : <Bookmark size={17} />}
          </button>
          <button
            type="button"
            className="card-action"
            onClick={() => onOpenDetails(movie)}
            aria-label={`More information about ${movie.title}`}
          >
            <Info size={17} />
          </button>
        </div>
      </div>
    </article>
  );
}
