import Link from 'next/link';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-navy text-gold">
        <Compass className="h-7 w-7" />
      </div>
      <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
        Error 404
      </p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
        Page Not Found
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted">
        The property or page you are looking for may have been sold, updated, or moved.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-navy px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-navy-dark"
        >
          <ArrowLeft className="h-4 w-4 text-gold" />
          Back to Home
        </Link>
        <Link
          href="/properties"
          className="inline-flex items-center rounded-lg border border-hairline bg-surface px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-navy hover:border-navy/30"
        >
          Explore Properties
        </Link>
      </div>
    </main>
  );
}
