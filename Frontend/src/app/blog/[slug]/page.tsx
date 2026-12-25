import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { env } from '@/shared/config/env';

interface BlogArticle {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  coverImage: string;
  authorName: string;
  publishedAt: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

const FALLBACK_ARTICLES: Record<string, BlogArticle> = {
  'mumbai-luxury-real-estate-outlook-2026': {
    slug: 'mumbai-luxury-real-estate-outlook-2026',
    title: 'Mumbai Luxury Real Estate Outlook: Coastal Road & BKC Value Drivers',
    excerpt:
      'How new transit corridors are reshaping capital appreciation across Worli, Bandra, and Navi Mumbai.',
    content:
      'Mumbai luxury real estate continues to demonstrate resilient demand driven by landmark infrastructure upgrades including the Mumbai Coastal Road, Metro Line 3, and the Navi Mumbai International Airport.\n\nDiscerning buyers increasingly prioritize verified MahaRERA documentation, spacious carpet areas, low-density residential towers, and unobstructed sea or green views.\n\nAcross Bandra West and Worli, Grade-A boutique developments have outperformed broader indices, while Palm Beach Road in Navi Mumbai has emerged as a preferred enclave for families seeking modern waterfront living.',
    category: 'Market Report',
    coverImage: '/images/hero-real-estate.jpg',
    authorName: 'MyTownMap Editorial',
    publishedAt: '2026-11-15T00:00:00.000Z',
  },
  'rera-checklist-before-buying-residence': {
    slug: 'rera-checklist-before-buying-residence',
    title: 'The Essential 12-Point Legal & RERA Checklist Before Closing a Home',
    excerpt:
      'From carpet area verification to title search reports — safeguard your investment with institutional rigor.',
    content:
      'Before signing an Agreement for Sale, every prudent buyer should verify MahaRERA registration, commencement and occupancy certificates, a 30-year title search report, sanctioned municipal floor plans, encumbrance certificates, and society NOC.\n\nAt MyTownMap Private Realty, our legal verification desk completes these checks before any residence is published to our platform.',
    category: 'Buyer Guide',
    coverImage: '/images/properties/apartment.jpg',
    authorName: 'MyTownMap Editorial',
    publishedAt: '2026-11-10T00:00:00.000Z',
  },
  'commercial-yields-bkc-vs-lower-parel': {
    slug: 'commercial-yields-bkc-vs-lower-parel',
    title: 'Commercial Rental Yields: Comparing Grade-A Assets in BKC vs. Worli',
    excerpt:
      'An institutional lens on occupancy trends, tenant profiles, and long-term lease escalation.',
    content:
      'Grade-A commercial assets in Bandra Kurla Complex and Worli continue to maintain sub-8% vacancy rates driven by BFSI, consulting, and global capability centers.\n\nLEED-certified office floor plates with modern ESG specifications consistently generate 7.5% to 8.8% gross rental yields alongside resilient capital appreciation.',
    category: 'Investment',
    coverImage: '/images/properties/commercial.jpg',
    authorName: 'MyTownMap Editorial',
    publishedAt: '2026-10-28T00:00:00.000Z',
  },
};

async function fetchArticle(slug: string): Promise<BlogArticle | null> {
  try {
    const res = await fetch(`${env.apiUrl.replace(/\/$/, '')}/cms/blog/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const json = (await res.json()) as { success: boolean; data?: BlogArticle };
      if (json.success && json.data) return json.data;
    }
  } catch {
    // fallback
  }
  return FALLBACK_ARTICLES[slug] ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await fetchArticle(slug);
  if (!article) return { title: 'Article Not Found' };
  return {
    title: article.seoTitle || article.title,
    description: article.seoDescription || article.excerpt,
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await fetchArticle(slug);
  if (!article) notFound();

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Link
        href="/blog"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:text-gold"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Insights</span>
      </Link>

      <header className="mt-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
          {article.category}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
          {article.title}
        </h1>
        <p className="mt-3 text-xs text-muted">
          By {article.authorName} •{' '}
          {new Date(article.publishedAt).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </p>
      </header>

      <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden rounded-xl border border-hairline bg-navy-dark">
        <Image
          src={article.coverImage || '/images/hero-real-estate.jpg'}
          alt={article.title}
          fill
          priority
          className="object-cover"
        />
      </div>

      <article className="mt-8 space-y-5 text-base leading-relaxed text-charcoal/90">
        {article.content.split('\n\n').map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
      </article>
    </main>
  );
}
