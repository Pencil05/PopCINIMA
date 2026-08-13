"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Movie, Rail } from "../data/movies";
import {
  Bookmark,
  Check,
  ChevronDown,
  CircleHelp,
  Info,
  Menu,
  Play,
  Search,
  Sparkles,
  X,
} from "./icons";
import { MovieRail } from "./MovieRail";
import { SponsorPlacement } from "./SponsorPlacement";

type HomeExperienceProps = {
  movies: Movie[];
  rails: Rail[];
};

export function HomeExperience({ movies, rails }: HomeExperienceProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [genresOpen, setGenresOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(
    () => new Set(["blue-distance"]),
  );
  const [toast, setToast] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const closeDetailsRef = useRef<HTMLButtonElement>(null);

  const hero = movies[0];
  const results = query.trim()
    ? movies.filter((movie) =>
        [movie.title, movie.eyebrow, movie.synopsis, ...movie.genres]
          .join(" ")
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase()),
      )
    : movies;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setSelectedMovie(null);
        setMenuOpen(false);
        setGenresOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (selectedMovie) closeDetailsRef.current?.focus();
  }, [selectedMovie]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function toggleSaved(movie: Movie) {
    setSavedIds((current) => {
      const next = new Set(current);
      if (next.has(movie.id)) {
        next.delete(movie.id);
        setToast(`${movie.title} removed from My List`);
      } else {
        next.add(movie.id);
        setToast(`${movie.title} added to My List`);
      }
      return next;
    });
  }

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="site-header">
        <a className="brand" href="#top" aria-label="PopMovie home">
          <span className="brand-mark" aria-hidden="true">
            P
          </span>
          <span>POPMOVIE</span>
        </a>

        <nav className="desktop-nav" aria-label="Primary navigation">
          <a className="active" href="#top">
            Home
          </a>
          <a href="#trending-title">Movies</a>
          <Link href="/movies">Catalog</Link>
          <div className="nav-menu">
            <button
              type="button"
              aria-expanded={genresOpen}
              aria-controls="genre-menu"
              onClick={() => setGenresOpen((open) => !open)}
            >
              Explore <ChevronDown size={14} />
            </button>
            {genresOpen ? (
              <div className="mega-menu" id="genre-menu">
                <div>
                  <p>By feeling</p>
                  <a href="#staff-title">Quietly powerful</a>
                  <a href="#trending-title">Edge of your seat</a>
                  <a href="#continue-title">Comfort watches</a>
                </div>
                <div>
                  <p>By world</p>
                  <a href="#trending-title">Future cities</a>
                  <a href="#staff-title">Wild coasts</a>
                  <a href="#staff-title">Human stories</a>
                </div>
                <div className="mega-feature">
                  <Sparkles size={18} />
                  <strong>A festival in your living room.</strong>
                  <span>Six discoveries, refreshed every Friday.</span>
                </div>
              </div>
            ) : null}
          </div>
          <a href="#staff-title">New &amp; notable</a>
        </nav>

        <div className="header-actions">
          <button
            className="search-trigger"
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search movies"
          >
            <Search size={18} />
            <span>Search</span>
            <kbd>⌘ K</kbd>
          </button>
          <a
            className="profile-button"
            href="/signin-with-chatgpt?return_to=%2Faccount"
            aria-label="Open account"
          >
            <span>AR</span>
            <ChevronDown size={13} />
          </a>
          <button
            className="mobile-menu-button"
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
        </div>
      </header>

      <main id="main-content">
        <section className="hero" id="top" aria-labelledby="hero-title">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="hero-image"
            src={hero.image}
            alt="A glowing city avenue at night"
            fetchPriority="high"
          />
          <div className="hero-scrim" />
          <div className="hero-grain" aria-hidden="true" />
          <div className="hero-content">
            <p className="hero-kicker">
              <span>PopMovie premiere</span> New this week
            </p>
            <h1 id="hero-title">
              AFTER<span>LIGHT</span>
            </h1>
            <div className="hero-meta">
              <span className="match">{hero.match}% match</span>
              <span>{hero.year}</span>
              <span>{hero.rating}</span>
              <span>{hero.runtime}</span>
            </div>
            <p className="hero-synopsis">{hero.synopsis}</p>
            <div className="hero-actions">
              <button
                type="button"
                className="button button-primary"
                onClick={() => setToast("Playback arrives in Phase 5")}
              >
                <Play size={18} fill="currentColor" /> Play
              </button>
              <a
                className="button button-secondary"
                href={`/movies/${hero.id}`}
              >
                <Info size={18} /> More info
              </a>
              <button
                type="button"
                className="icon-button hero-save"
                onClick={() => toggleSaved(hero)}
                aria-label={
                  savedIds.has(hero.id)
                    ? `Remove ${hero.title} from My List`
                    : `Add ${hero.title} to My List`
                }
                aria-pressed={savedIds.has(hero.id)}
              >
                {savedIds.has(hero.id) ? (
                  <Check size={19} />
                ) : (
                  <Bookmark size={19} />
                )}
              </button>
            </div>
          </div>
          <div className="hero-index" aria-hidden="true">
            <span>01</span>
            <i />
            <span>04</span>
          </div>
        </section>

        <div className="content-stage">
          <SponsorPlacement placementKey="home-banner" />
          {rails.map((rail) => (
            <MovieRail
              key={rail.id}
              rail={rail}
              movies={movies}
              savedIds={savedIds}
              onToggleSaved={toggleSaved}
              onOpenDetails={setSelectedMovie}
            />
          ))}

          <section
            className="editorial-banner"
            aria-labelledby="editorial-title"
          >
            <div>
              <p className="eyebrow">The PopMovie edit</p>
              <h2 id="editorial-title">Six films. One long summer night.</h2>
              <p>
                A hand-curated path from first light to the edge of the world.
              </p>
            </div>
            <a className="button button-secondary" href="#staff-title">
              Explore the collection
            </a>
          </section>
        </div>
      </main>

      <footer className="site-footer">
        <div>
          <a className="brand footer-brand" href="#top">
            <span className="brand-mark" aria-hidden="true">
              P
            </span>
            <span>POPMOVIE</span>
          </a>
          <p>Independent stories, beautifully found.</p>
        </div>
        <div>
          <strong>Discover</strong>
          <a href="#trending-title">Movies</a>
          <a href="#staff-title">Collections</a>
          <a href="#continue-title">My List</a>
        </div>
        <div>
          <strong>PopMovie</strong>
          <a href="#top">About</a>
          <a href="#top">For creators</a>
          <a href="#top">Rights &amp; safety</a>
        </div>
        <div>
          <strong>Help</strong>
          <a href="#top">Accessibility</a>
          <a href="#top">Support</a>
          <a href="#top">Privacy</a>
        </div>
      </footer>

      {menuOpen ? (
        <div
          className="mobile-drawer-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMenuOpen(false);
          }}
        >
          <aside className="mobile-drawer" aria-label="Mobile navigation">
            <div className="drawer-top">
              <span>Browse PopMovie</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
              >
                <X size={22} />
              </button>
            </div>
            <button
              className="drawer-search"
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setSearchOpen(true);
              }}
            >
              <Search size={18} /> Search films
            </button>
            <nav>
              <a href="#top" onClick={() => setMenuOpen(false)}>
                Home
              </a>
              <a href="#trending-title" onClick={() => setMenuOpen(false)}>
                Movies
              </a>
              <a href="#staff-title" onClick={() => setMenuOpen(false)}>
                Collections
              </a>
              <a href="#continue-title" onClick={() => setMenuOpen(false)}>
                My List
              </a>
            </nav>
            <div className="drawer-note">
              <CircleHelp size={17} />
              <span>
                Need help finding something? Search by title, mood, or genre.
              </span>
            </div>
          </aside>
        </div>
      ) : null}

      {searchOpen ? (
        <div
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="search-title"
        >
          <div className="search-panel">
            <div className="search-topline">
              <p id="search-title">Search PopMovie</p>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
              >
                <X size={22} />
              </button>
            </div>
            <label className="search-field">
              <Search size={22} />
              <span className="sr-only">Search movies</span>
              <input
                ref={searchInputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Title, mood, or genre"
              />
              <kbd>ESC</kbd>
            </label>
            <p className="search-summary">
              {query
                ? `${results.length} result${results.length === 1 ? "" : "s"} for “${query}”`
                : "Try sci-fi, coast, drama, or mystery"}
            </p>
            <div className="search-results">
              {results.length ? (
                results.map((movie) => (
                  <button
                    type="button"
                    key={movie.id}
                    onClick={() => {
                      setSearchOpen(false);
                      setSelectedMovie(movie);
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={movie.image} alt="" />
                    <span>
                      <strong>{movie.title}</strong>
                      <small>
                        {movie.year} · {movie.genres.join(" · ")}
                      </small>
                    </span>
                    <span>View</span>
                  </button>
                ))
              ) : (
                <div className="empty-state">
                  <Search size={28} />
                  <strong>No stories found</strong>
                  <p>Try a broader mood or genre.</p>
                  <button type="button" onClick={() => setQuery("")}>
                    Clear search
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {selectedMovie ? (
        <div
          className="overlay details-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="details-title"
        >
          <article className="details-dialog">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={selectedMovie.image} alt="" />
            <div className="details-shade" />
            <button
              ref={closeDetailsRef}
              type="button"
              className="details-close"
              onClick={() => setSelectedMovie(null)}
              aria-label="Close details"
            >
              <X size={21} />
            </button>
            <div className="details-copy">
              <p>{selectedMovie.eyebrow}</p>
              <h2 id="details-title">{selectedMovie.title}</h2>
              <div className="hero-meta">
                <span className="match">{selectedMovie.match}% match</span>
                <span>{selectedMovie.year}</span>
                <span>{selectedMovie.rating}</span>
                <span>{selectedMovie.runtime}</span>
              </div>
              <p>{selectedMovie.synopsis}</p>
              <div className="hero-actions">
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => setToast("Playback arrives in Phase 5")}
                >
                  <Play size={18} fill="currentColor" /> Play
                </button>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => toggleSaved(selectedMovie)}
                >
                  {savedIds.has(selectedMovie.id) ? (
                    <Check size={18} />
                  ) : (
                    <Bookmark size={18} />
                  )}
                  {savedIds.has(selectedMovie.id) ? "In My List" : "My List"}
                </button>
              </div>
            </div>
          </article>
        </div>
      ) : null}

      <div
        className={`toast ${toast ? "show" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toast}
      </div>
    </div>
  );
}
