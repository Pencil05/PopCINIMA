import Link from "next/link";
import type { CatalogMovie } from "@/lib/catalog/types";
import { WatchlistButton } from "./WatchlistButton";

export function CatalogGrid({ movies }: { movies: CatalogMovie[] }) {
  return (
    <div className="catalog-grid">
      {movies.map((movie) => (
        <article className="catalog-tile" key={movie.id}>
          <Link href={`/movies/${movie.slug}`}>
            <img src={movie.image} alt="" />
            <span className="catalog-tile-shade" />
            <span className="catalog-tile-copy">
              <small>{movie.genres.slice(0, 2).join(" · ")}</small>
              <strong>{movie.title}</strong>
              <span>
                {movie.year} · {movie.runtimeMinutes} min ·{" "}
                {movie.contentRating}
              </span>
            </span>
          </Link>
          <WatchlistButton movieSlug={movie.slug} compact />
        </article>
      ))}
    </div>
  );
}
