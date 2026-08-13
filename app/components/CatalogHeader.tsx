import Link from "next/link";

export function CatalogHeader() {
  return (
    <header className="catalog-header">
      <Link className="brand" href="/" aria-label="PopMovie home">
        <span className="brand-mark" aria-hidden="true">
          P
        </span>
        <span>POPMOVIE</span>
      </Link>
      <nav aria-label="Catalog navigation">
        <Link href="/movies">Movies</Link>
        <div className="catalog-explore">
          <button type="button">Explore</button>
          <div className="catalog-mega">
            <span>Discover by mood</span>
            <Link href="/categories/after-dark">After Dark</Link>
            <Link href="/categories/edge-of-the-world">Edge of the World</Link>
            <Link href="/movies?genre=Drama">Drama</Link>
            <Link href="/movies?language=Thai">Thai language</Link>
          </div>
        </div>
        <Link href="/search">Search</Link>
        <Link href="/library">My library</Link>
        <Link href="/account">Account</Link>
      </nav>
    </header>
  );
}
