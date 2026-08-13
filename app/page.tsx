import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Foundation ready",
};

export default function Home() {
  return (
    <main className="foundation-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="foundation-header">
        <a className="brand" href="#top" aria-label="PopMovie home">
          <span className="brand-mark" aria-hidden="true">
            P
          </span>
          <span>POPMOVIE</span>
        </a>
        <span className="phase-badge">Phase 0</span>
      </header>

      <section id="top" className="foundation-content" aria-labelledby="title">
        <p className="eyebrow">Architecture &amp; foundation</p>
        <h1 id="title">Every great story needs a strong opening frame.</h1>
        <p className="lede">
          The platform foundation is ready: a rights-first catalog, scalable
          media boundaries, explicit access control, and a cinematic design
          language built for every screen.
        </p>

        <div className="readiness-grid" aria-label="Foundation capabilities">
          <article>
            <span>01</span>
            <h2>Catalog core</h2>
            <p>Structured titles, rights, publication, and media assets.</p>
          </article>
          <article>
            <span>02</span>
            <h2>Safe by design</h2>
            <p>Server authorization boundaries and audit-ready actions.</p>
          </article>
          <article>
            <span>03</span>
            <h2>Media at scale</h2>
            <p>Direct storage and replaceable asynchronous processing.</p>
          </article>
        </div>
      </section>

      <footer className="foundation-footer">
        <span>Foundation verified</span>
        <span aria-hidden="true">●</span>
        <span>Next: design system &amp; public shell</span>
      </footer>
    </main>
  );
}
