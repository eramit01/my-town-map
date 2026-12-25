import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { env } from '@/shared/config/env';

export const metadata: Metadata = {
  title: 'Real Estate Insights & Market Journal',
  description:
    'In-depth market reports, RERA legal checklists, and investment perspectives from MyTownMap Private Realty.',
};

interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  coverImage: string;
  authorName: string;
  publishedAt: string;
}

const FALLBACK_POSTS: BlogPost[] = [
  {
    slug: 'mumbai-luxury-real-estate-outlook-2026',
    category: 'Market Report',
    title: 'Mumbai Luxury Real Estate Outlook: Coastal Road & BKC Value Drivers',
    excerpt:
      'How new transit corridors are reshaping capital appreciation across Worli, Bandra, and Navi Mumbai.',
    coverImage: '/images/hero-real-estate.jpg',
    authorName: 'MyTownMap Editorial',
    publishedAt: '2026-11-15T00:00:00.000Z',
  },
  {
    slug: 'rera-checklist-before-buying-residence',
    category: 'Buyer Guide',
    title: 'The Essential 12-Point Legal & RERA Checklist Before Closing a Home',
    excerpt:
      'From carpet area verification to title search reports — safeguard your investment with institutional rigor.',
    coverImage: '/images/properties/apartment.jpg',
    authorName: 'MyTownMap Editorial',
    publishedAt: '2026-11-10T00:00:00.000Z',
  },
  {
    slug: 'commercial-yields-bkc-vs-lower-parel',
    category: 'Investment',
    title: 'Commercial Rental Yields: Comparing Grade-A Assets in BKC vs. Worli',
    excerpt:
      'An institutional lens on occupancy trends, tenant profiles, and long-term lease escalation.',
    coverImage: '/images/properties/commercial.jpg',
    authorName: 'MyTownMap Editorial',
    publishedAt: '2026-10-28T00:00:00.000Z',
  },
];

async function getPosts(): Promise<BlogPost[]> {
  try {
    const res = await fetch(`${env.apiUrl.replace(/\/$/, '')}/cms/blog`, { cache: 'no-store' });
    if (res.ok) {
      const json = (await res.json()) as { success: boolean; data?: BlogPost[] };
      if (json.success && json.data && json.data.length > 0) return json.data;
    }
  } catch {
    // fallback
  }
  return FALLBACK_POSTS;
}

export default async function BlogListPage() {
  const posts = await getPosts();

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl border-b border-hairline pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
          Research &amp; Perspectives
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
          Real Estate Insights Journal
        </h1>
        <p className="mt-3 text-sm text-muted">
          Market intelligence, neighborhood deep-dives, and legal checklists authored by our senior
          advisory desk.
        </p>
      </div>

      <div className="mt-10 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className="group flex flex-col overflow-hidden rounded-xl border border-hairline bg-surface transition hover:-translate-y-0.5 hover:border-navy/25 hover:shadow-md"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-navy-dark">
              <Image
                src={post.coverImage || '/images/hero-real-estate.jpg'}
                alt={post.title}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.14em]">
                  <span className="text-gold">{post.category}</span>
                  <span className="text-muted">
                    {new Date(post.publishedAt).toLocaleDateString('en-IN', {
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <h2 className="mt-2.5 font-serif text-xl font-semibold leading-snug text-navy">
                  {post.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-muted">{post.excerpt}</p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-navy group-hover:text-gold">
                <span>Read Full Article</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
