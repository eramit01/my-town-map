'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  CalendarCheck2,
  Compass,
  Home,
  KeyRound,
  Landmark,
  MessageCircle,
  Quote,
  ShieldCheck,
  Star,
  Trees,
} from 'lucide-react';
import { useSiteSettings } from '@/shared/hooks/useSiteSettings';
import { apiRequest } from '@/shared/lib/apiClient';
import { propertiesApi } from '../api/properties.api';
import { FALLBACK_PROPERTIES } from '../data/fallbackProperties';
import type { Property } from '../types/property.types';
import { PropertyCard } from './PropertyCard';

interface HomepageSectionConfig {
  sectionKey: string;
  title: string;
  subtitle: string | null;
  eyebrow: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  isEnabled: boolean;
}

interface LiveTestimonial {
  id: number;
  clientName: string;
  clientRole: string;
  location: string | null;
  rating: number;
  quote: string;
}

interface LiveBlogPost {
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  coverImage: string;
  publishedAt: string;
}

const LOCATION_SHOWCASE = [
  { name: 'Bandra', subtitle: 'Sea-Facing Enclaves', image: '/images/properties/penthouse.jpg' },
  { name: 'Worli', subtitle: 'Iconic Skyline Living', image: '/images/properties/villa.jpg' },
  { name: 'BKC', subtitle: 'Premier Business Hub', image: '/images/properties/commercial.jpg' },
  { name: 'Powai', subtitle: 'Lakefront Residences', image: '/images/properties/apartment.jpg' },
  { name: 'Navi Mumbai', subtitle: 'Planned Luxury Boulevards', image: '/images/hero-real-estate.jpg' },
  { name: 'Thane', subtitle: 'Hillside Sanctuary Homes', image: '/images/properties/villa.jpg' },
] as const;

const PROPERTY_CATEGORIES = [
  {
    name: 'Luxury Apartments',
    type: 'Apartment',
    description: 'High-rise residences with concierge & panoramic views',
    icon: Building2,
  },
  {
    name: 'Private Villas',
    type: 'Villa',
    description: 'Bespoke architectural homes with private pools & gardens',
    icon: Home,
  },
  {
    name: 'Sky Penthouses',
    type: 'Penthouse',
    description: 'Trophy top-floor residences with expansive terraces',
    icon: Landmark,
  },
  {
    name: 'Commercial Spaces',
    type: 'Commercial Space',
    description: 'Grade-A corporate floor plates & high-street retail',
    icon: KeyRound,
  },
  {
    name: 'Residential Plots',
    type: 'Residential Plot',
    description: 'Clear-title land parcels in high-appreciation corridors',
    icon: Trees,
  },
] as const;

const WHY_CHOOSE_ITEMS = [
  {
    icon: ShieldCheck,
    title: '100% RERA & Title Verified',
    description:
      'Every listing undergoes legal due diligence, ownership verification, and physical inspection prior to publication.',
  },
  {
    icon: Compass,
    title: 'Hyperlocal Market Intelligence',
    description:
      'Data-backed valuation benchmarks, rental yields, and neighborhood infrastructure insights across every micromarket.',
  },
  {
    icon: Award,
    title: 'Dedicated Senior Advisors',
    description:
      'One point of contact from private site viewings and price negotiation through registration and handover.',
  },
  {
    icon: KeyRound,
    title: 'Transparent End-to-End Execution',
    description:
      'Zero hidden fees, clear documentation timelines, and seamless mortgage & legal coordination.',
  },
] as const;

const FALLBACK_TESTIMONIALS: LiveTestimonial[] = [
  {
    id: 1,
    clientName: 'Vikramaditya & Nisha Mehta',
    clientRole: 'Homebuyers',
    location: 'Bandra West',
    quote:
      'MyTownMap curated three off-market residences that matched our exact brief. Their legal diligence and calm negotiation made acquiring our sea-view home effortless.',
    rating: 5,
  },
  {
    id: 2,
    clientName: 'Siddharth Rao',
    clientRole: 'Managing Director',
    location: 'BKC Lease',
    quote:
      'Securing a 3,200 sq.ft. Grade-A office floor in BKC normally takes months. Their commercial advisory team closed our fit-out-ready space in three weeks.',
    rating: 5,
  },
  {
    id: 3,
    clientName: 'Dr. Kavita Iyer',
    clientRole: 'Investor',
    location: 'Palm Beach Road',
    quote:
      'Every number, carpet area specification, and RERA record was verified upfront. Truly the most refined real estate experience in Mumbai.',
    rating: 5,
  },
];

const FALLBACK_INSIGHTS: LiveBlogPost[] = [
  {
    slug: 'mumbai-luxury-real-estate-outlook-2026',
    category: 'Market Report',
    title: 'Mumbai Luxury Real Estate Outlook: Coastal Road & BKC Value Drivers',
    excerpt:
      'How new transit corridors are reshaping capital appreciation across Worli, Bandra, and Navi Mumbai.',
    publishedAt: '2026-11-12T00:00:00.000Z',
    coverImage: '/images/hero-real-estate.jpg',
  },
  {
    slug: 'rera-checklist-before-buying-residence',
    category: 'Buyer Guide',
    title: 'The Essential 12-Point Legal & RERA Checklist Before Closing a Home',
    excerpt:
      'From carpet area verification to title search reports — safeguard your investment with institutional rigor.',
    publishedAt: '2026-11-04T00:00:00.000Z',
    coverImage: '/images/properties/apartment.jpg',
  },
  {
    slug: 'commercial-yields-bkc-vs-lower-parel',
    category: 'Investment',
    title: 'Commercial Rental Yields: Comparing Grade-A Assets in BKC vs. Worli',
    excerpt:
      'An institutional lens on occupancy trends, tenant profiles, and long-term lease escalation.',
    publishedAt: '2026-10-22T00:00:00.000Z',
    coverImage: '/images/properties/commercial.jpg',
  },
];

function formatBlogDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Latest';
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function HomepagePropertySections() {
  const settings = useSiteSettings();
  const [properties, setProperties] = useState<Property[]>(FALLBACK_PROPERTIES);
  const [sectionMap, setSectionMap] = useState<Record<string, HomepageSectionConfig>>({});
  const [testimonials, setTestimonials] = useState<LiveTestimonial[]>(FALLBACK_TESTIMONIALS);
  const [insights, setInsights] = useState<LiveBlogPost[]>(FALLBACK_INSIGHTS);

  useEffect(() => {
    const controller = new AbortController();

    propertiesApi
      .list({ limit: 12, sort: 'newest' }, controller.signal)
      .then((res) => {
        if (res.items.length > 0) setProperties(res.items);
      })
      .catch(() => undefined);

    apiRequest<HomepageSectionConfig[]>('/cms/sections', {
      method: 'GET',
      signal: controller.signal,
    })
      .then((list) => {
        const next: Record<string, HomepageSectionConfig> = {};
        for (const item of list) next[item.sectionKey] = item;
        setSectionMap(next);
      })
      .catch(() => undefined);

    apiRequest<LiveTestimonial[]>('/cms/testimonials', {
      method: 'GET',
      signal: controller.signal,
    })
      .then((list) => {
        if (list.length > 0) setTestimonials(list.slice(0, 3));
      })
      .catch(() => undefined);

    apiRequest<LiveBlogPost[]>('/cms/blog', {
      method: 'GET',
      signal: controller.signal,
    })
      .then((list) => {
        if (list.length > 0) setInsights(list.slice(0, 3));
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, []);

  const isVisible = (key: string) => sectionMap[key]?.isEnabled ?? true;
  const sec = (key: string) => sectionMap[key];
  const cleanWa = settings.whatsappNumber.replace(/[^\d]/g, '');

  const featured = useMemo(() => {
    const list = properties.filter((p) => p.isFeatured);
    return (list.length >= 3 ? list : properties).slice(0, 3);
  }, [properties]);

  const luxury = useMemo(() => {
    const list = properties.filter((p) => p.isLuxury);
    return (list.length >= 3 ? list : properties).slice(0, 3);
  }, [properties]);

  const recent = useMemo(() => properties.slice(0, 3), [properties]);

  return (
    <>
      {/* 5. Featured Properties */}
      {isVisible('featured_properties') && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                {sec('featured_properties')?.eyebrow || 'Curated Portfolio'}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
                {sec('featured_properties')?.title || 'Featured Properties'}
              </h2>
            </div>
            <Link
              href={sec('featured_properties')?.ctaUrl || '/properties?featured=true'}
              className="group inline-flex items-center gap-2 text-sm font-semibold text-navy transition hover:text-gold"
            >
              <span>{sec('featured_properties')?.ctaLabel || 'Explore All Listings'}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        </section>
      )}

      {/* 6. Explore Properties by Location */}
      {isVisible('explore_locations') && (
        <section className="border-y border-hairline bg-surface py-16 lg:py-22">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                {sec('explore_locations')?.eyebrow || 'Prime Neighborhoods'}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
                {sec('explore_locations')?.title || 'Explore Properties by Location'}
              </h2>
              <p className="mt-3 text-sm text-muted">
                {sec('explore_locations')?.subtitle ||
                  "Discover distinctive lifestyles across Mumbai's most coveted residential enclaves and commercial districts."}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {LOCATION_SHOWCASE.map((loc) => (
                <Link
                  key={loc.name}
                  href={`/properties?location=${encodeURIComponent(loc.name)}`}
                  className="group relative flex h-60 items-end overflow-hidden rounded-xl border border-hairline bg-navy-dark p-6"
                >
                  <Image
                    src={loc.image}
                    alt={`Properties in ${loc.name}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-navy-dark/85 via-navy-dark/30 to-transparent"
                  />
                  <div className="relative z-10 flex w-full items-end justify-between">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-gold">
                        {loc.subtitle}
                      </p>
                      <h3 className="mt-1 font-serif text-2xl font-semibold text-white">
                        {loc.name}
                      </h3>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-xs transition group-hover:border-gold group-hover:bg-gold group-hover:text-navy">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Property Categories */}
      {isVisible('property_categories') && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
              {sec('property_categories')?.eyebrow || 'Browse by Asset Class'}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
              {sec('property_categories')?.title || 'Property Categories'}
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {PROPERTY_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.name}
                  href={`/properties?type=${encodeURIComponent(cat.type)}`}
                  className="group flex flex-col justify-between rounded-xl border border-hairline bg-surface p-6 transition hover:-translate-y-0.5 hover:border-gold hover:shadow-md"
                >
                  <div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-canvas text-navy transition group-hover:bg-navy group-hover:text-gold">
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <h3 className="mt-5 font-serif text-lg font-semibold text-navy">{cat.name}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{cat.description}</p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-navy group-hover:text-gold">
                    <span>View Listings</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 8. Why Choose Us */}
      {isVisible('why_choose_us') && (
        <section className="border-y border-hairline bg-surface py-16 lg:py-22">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                  {sec('why_choose_us')?.eyebrow || 'The MyTownMap Standard'}
                </p>
                <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
                  {sec('why_choose_us')?.title || 'Advisory Built on Trust, Discretion & Rigor.'}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  {sec('why_choose_us')?.subtitle ||
                    'We combine verified real estate inventory with seasoned private advisors so your next acquisition or lease is backed by certainty.'}
                </p>
                <Link
                  href={sec('why_choose_us')?.ctaUrl || '/about'}
                  className="mt-6 inline-flex items-center gap-2 rounded-lg bg-navy px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-navy-dark"
                >
                  <span>{sec('why_choose_us')?.ctaLabel || 'Our Approach'}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-gold" />
                </Link>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
                {WHY_CHOOSE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-xl border border-hairline bg-canvas/60 p-6"
                    >
                      <Icon className="h-5 w-5 text-gold" strokeWidth={1.75} />
                      <h3 className="mt-4 font-serif text-lg font-semibold text-navy">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-muted">{item.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 9. Premium & Luxury Properties */}
      {isVisible('luxury_collection') && (
        <section className="bg-navy py-18 text-white lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
                  {sec('luxury_collection')?.eyebrow || 'Private Collection'}
                </p>
                <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  {sec('luxury_collection')?.title || 'Premium & Luxury Residences'}
                </h2>
              </div>
              <Link
                href={sec('luxury_collection')?.ctaUrl || '/properties?luxury=true'}
                className="group inline-flex items-center gap-2 text-sm font-medium text-gold transition hover:text-white"
              >
                <span>{sec('luxury_collection')?.ctaLabel || 'View Luxury Collection'}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
              {luxury.map((property) => (
                <PropertyCard key={`lux-${property.id}`} property={property} dark />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 10. Recently Added Properties */}
      {isVisible('recent_properties') && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                {sec('recent_properties')?.eyebrow || 'New to Market'}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
                {sec('recent_properties')?.title || 'Recently Added Properties'}
              </h2>
            </div>
            <Link
              href={sec('recent_properties')?.ctaUrl || '/properties?sort=newest'}
              className="group inline-flex items-center gap-2 text-sm font-semibold text-navy transition hover:text-gold"
            >
              <span>{sec('recent_properties')?.ctaLabel || 'See Latest Arrivals'}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {recent.map((property) => (
              <PropertyCard key={`recent-${property.id}`} property={property} />
            ))}
          </div>
        </section>
      )}

      {/* 11. Client Testimonials (Dynamic CMS) */}
      {isVisible('testimonials') && (
        <section className="border-y border-hairline bg-surface py-16 lg:py-22">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                {sec('testimonials')?.eyebrow || 'Client Stories'}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
                {sec('testimonials')?.title || 'Trusted by Discerning Homeowners & Investors'}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <blockquote
                  key={t.id}
                  className="flex flex-col justify-between rounded-xl border border-hairline bg-canvas/50 p-7"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <Quote className="h-6 w-6 text-gold/70" strokeWidth={1.5} />
                      <div className="flex gap-0.5 text-gold">
                        {Array.from({ length: Math.min(5, Math.max(1, t.rating)) }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-charcoal/90">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>
                  <footer className="mt-6 border-t border-hairline pt-4">
                    <p className="font-serif text-base font-semibold text-navy">{t.clientName}</p>
                    <p className="text-xs text-muted">
                      {t.clientRole}
                      {t.location ? ` — ${t.location}` : ''}
                    </p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 12. Lead Generation CTA */}
      {isVisible('lead_cta') && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl bg-navy px-6 py-12 text-white sm:px-12 sm:py-16">
            <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
                  {sec('lead_cta')?.eyebrow || 'Private Advisory Consultation'}
                </p>
                <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  {sec('lead_cta')?.title ||
                    'Looking for an Off-Market Residence or Investment Asset?'}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-white/75">
                  {sec('lead_cta')?.subtitle ||
                    'Share your requirements with a dedicated MyTownMap advisor and receive a tailored shortlist within 24 hours.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={sec('lead_cta')?.ctaUrl || '/contact#schedule-visit'}
                  className="inline-flex items-center gap-2 rounded-lg bg-gold px-6 py-3 text-sm font-semibold text-navy transition hover:bg-gold-hover"
                >
                  <CalendarCheck2 className="h-4 w-4" />
                  <span>{sec('lead_cta')?.ctaLabel || 'Schedule Consultation'}</span>
                </Link>
                <a
                  href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                    `Hello ${settings.companyName}, I would like a curated property shortlist.`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/5 px-5 py-3 text-sm font-medium text-white transition hover:border-gold hover:text-gold"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp Desk</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 13. Real Estate Insights / Blog (Dynamic CMS) */}
      {isVisible('blog_insights') && (
        <section className="border-t border-hairline bg-surface py-16 lg:py-22">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                  {sec('blog_insights')?.eyebrow || 'Research & Perspectives'}
                </p>
                <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
                  {sec('blog_insights')?.title || 'Real Estate Insights'}
                </h2>
              </div>
              <Link
                href={sec('blog_insights')?.ctaUrl || '/blog'}
                className="group inline-flex items-center gap-2 text-sm font-semibold text-navy transition hover:text-gold"
              >
                <span>{sec('blog_insights')?.ctaLabel || 'Read Journal'}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-3">
              {insights.map((post) => (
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
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.14em]">
                        <span className="text-gold">{post.category}</span>
                        <span className="text-muted">{formatBlogDate(post.publishedAt)}</span>
                      </div>
                      <h3 className="mt-2.5 font-serif text-lg font-semibold leading-snug text-navy group-hover:text-navy-light">
                        {post.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                        {post.excerpt}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-navy group-hover:text-gold">
                      <span>Read Article</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
