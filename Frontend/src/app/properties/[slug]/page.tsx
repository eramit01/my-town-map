import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  FALLBACK_PROPERTIES,
  formatInrPrice,
  PropertyDetailView,
  type Property,
} from '@/features/properties';
import { env } from '@/shared/config/env';

async function fetchPropertyData(
  slug: string,
): Promise<{ property: Property; similar: Property[] } | null> {
  try {
    const res = await fetch(`${env.apiUrl.replace(/\/$/, '')}/properties/slug/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const json = (await res.json()) as {
        success: boolean;
        data?: { property: Property; similar: Property[] };
      };
      if (json.success && json.data) {
        return json.data;
      }
    }
  } catch {
    // Fallback to curated showcase property when backend/DB is offline
  }

  const fallback = FALLBACK_PROPERTIES.find((p) => p.slug === slug);
  if (!fallback) return null;
  const similar = FALLBACK_PROPERTIES.filter((p) => p.slug !== slug).slice(0, 3);
  return { property: fallback, similar };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchPropertyData(slug);
  if (!data) {
    return { title: 'Property Not Found' };
  }
  const { property } = data;
  const title = property.seoTitle || `${property.title} | ${property.location}`;
  const description =
    property.seoDescription ||
    `${property.title} in ${property.location}, ${property.city} — ${formatInrPrice(property.price, property.listingType)}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: property.featuredImage ? [{ url: property.featuredImage }] : undefined,
    },
  };
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await fetchPropertyData(slug);
  if (!data) {
    notFound();
  }

  const { property, similar } = data;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.title,
    description: property.description,
    url: `/properties/${property.slug}`,
    image: property.featuredImage,
    offers: {
      '@type': 'Offer',
      price: property.price,
      priceCurrency: 'INR',
      availability:
        property.status === 'active'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/SoldOut',
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: property.address,
      addressLocality: property.location,
      addressRegion: property.city,
      addressCountry: 'IN',
    },
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PropertyDetailView property={property} similar={similar} />
    </main>
  );
}
