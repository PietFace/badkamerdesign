import { Link } from "@tanstack/react-router";

export function Wordmark() {
  return (
    <span className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground">
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect width="32" height="32" rx="7" className="fill-primary" />
        <path d="M8 8h16v16H8z M8 17h9v7" fill="none" className="stroke-primary-foreground" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M17 24a7 7 0 0 1 7-7" fill="none" className="stroke-primary-foreground" strokeWidth="1.6" strokeDasharray="2 2" />
      </svg>
      BadkamerSchets
    </span>
  );
}

export function AppHeader() {
  const link =
    "inline-flex h-11 items-center rounded-md px-4 text-sm font-semibold text-muted-foreground hover:bg-accent hover:text-accent-foreground";
  const active = { className: `${link} bg-accent text-accent-foreground` };
  return (
    <header className="no-print border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" aria-label="BadkamerSchets, naar ontwerpen">
          <Wordmark />
        </Link>
        <nav className="flex items-center gap-1">
          <Link to="/" className={link} activeProps={active} activeOptions={{ exact: true }}>
            Ontwerpen
          </Link>
          <Link to="/catalogus" className={link} activeProps={active}>
            Catalogus
          </Link>
        </nav>
      </div>
    </header>
  );
}
