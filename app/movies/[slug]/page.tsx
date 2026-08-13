import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogGrid } from "@/app/components/CatalogGrid";
import { CatalogHeader } from "@/app/components/CatalogHeader";
import { catalogRepository } from "@/lib/catalog/repository";
import { findDatabasePublishedMovie } from "@/lib/catalog/database";
import { WatchlistButton } from "@/app/components/WatchlistButton";
import { SponsorPlacement } from "@/app/components/SponsorPlacement";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const slug = (await params).slug;
  const movie =
    (await findDatabasePublishedMovie(slug)) ??
    catalogRepository.findPublishedMovie(slug);
  return movie
    ? { title: movie.title, description: movie.shortDescription }
    : { title: "Movie not found" };
}

export default async function MovieDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = (await params).slug;
  const movie =
    (await findDatabasePublishedMovie(slug)) ??
    catalogRepository.findPublishedMovie(slug);
  if (!movie) notFound();
  const related = catalogRepository
    .listPublished()
    .filter(
      (item) =>
        item.id !== movie.id &&
        item.genres.some((genre) => movie.genres.includes(genre)),
    )
    .slice(0, 3);
  return (
    <main className="catalog-page movie-detail-page">
      <CatalogHeader />
      <section className="movie-detail-hero">
        <img src={movie.image} alt="" />
        <div className="movie-detail-scrim" />
        <div className="movie-detail-copy">
          <p className="eyebrow">PopMovie presentation</p>
          <h1>{movie.title}</h1>
          {movie.alternativeTitle ? (
            <p className="alternative-title">
              Also known as {movie.alternativeTitle}
            </p>
          ) : null}
          <div className="detail-meta">
            <span>{movie.year}</span>
            <span>{movie.runtimeMinutes} min</span>
            <span>{movie.contentRating}</span>
            <span>{movie.originalLanguage}</span>
          </div>
          <p className="detail-synopsis">{movie.synopsis}</p>
          <div className="hero-actions">
            <Link
              className="button button-primary"
              href={`/watch/${movie.slug}`}
            >
              Play movie
            </Link>
            <WatchlistButton movieSlug={movie.slug} />
            <button className="button button-secondary" type="button">
              Watch trailer
            </button>
            <button className="button button-secondary" type="button">
              Report
            </button>
          </div>
        </div>
      </section>
      <section className="catalog-section">
        <SponsorPlacement placementKey="movie-detail-companion" />
      </section>
      <section className="detail-facts">
        <div>
          <p className="eyebrow">Genres</p>
          <p>{movie.genres.join(" · ")}</p>
        </div>
        <div>
          <p className="eyebrow">Studio</p>
          {movie.studios.map((studio) => (
            <p key={studio.slug}>
              <Link href={`/studios/${studio.slug}`}>
                {studio.name}
                {studio.verified ? " ✓" : ""}
              </Link>
            </p>
          ))}
        </div>
        <div>
          <p className="eyebrow">Rights</p>
          <p>
            {movie.rightsOwner}
            <br />
            {movie.licenseType.replaceAll("_", " ")}
          </p>
        </div>
      </section>
      <section className="catalog-section">
        <div className="catalog-section-heading">
          <div>
            <p className="eyebrow">Cast & crew</p>
            <h2>People behind the story</h2>
          </div>
        </div>
        <div className="credit-grid">
          {movie.people.map((person) => (
            <Link
              href={`/people/${person.slug}`}
              key={`${person.slug}-${person.creditType}`}
            >
              <small>{person.creditType}</small>
              <strong>{person.name}</strong>
              <span>{person.roleName}</span>
            </Link>
          ))}
        </div>
      </section>
      {related.length ? (
        <section className="catalog-section">
          <div className="catalog-section-heading">
            <div>
              <p className="eyebrow">Keep exploring</p>
              <h2>Related stories</h2>
            </div>
          </div>
          <CatalogGrid movies={related} />
        </section>
      ) : null}
    </main>
  );
}
