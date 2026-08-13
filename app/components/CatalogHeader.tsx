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
        <Link href="/#collections">Collections</Link>
        <Link href="/account">Account</Link>
      </nav>
    </header>
  );
}
