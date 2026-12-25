import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PropertiesExplorer } from '@/features/properties';

export const metadata: Metadata = {
  title: 'Properties for Sale & Rent',
  description:
    'Search verified luxury apartments, private villas, penthouses, residential plots, and commercial spaces across Mumbai.',
};

export default function PropertiesPage() {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-14">
            <div className="h-96 animate-pulse rounded-xl border border-hairline bg-surface" />
          </div>
        }
      >
        <PropertiesExplorer />
      </Suspense>
    </main>
  );
}
