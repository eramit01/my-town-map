import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Bath, BedDouble, MapPin, Maximize2 } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import type { Property } from '../types/property.types';
import { formatArea, formatInrPrice } from '../utils/formatPrice';

interface PropertyCardProps {
  property: Property;
  layout?: 'grid' | 'list';
  dark?: boolean;
}

export function PropertyCard({ property, layout = 'grid', dark = false }: PropertyCardProps) {
  const isList = layout === 'list';

  return (
    <article
      className={cn(
        'group overflow-hidden rounded-xl border transition-all duration-300',
        dark
          ? 'border-white/15 bg-white/[0.04] hover:border-gold/50 hover:bg-white/[0.07]'
          : 'border-hairline bg-surface hover:-translate-y-0.5 hover:border-navy/25 hover:shadow-[0_18px_40px_-20px_rgba(20,43,69,0.22)]',
        isList && 'flex flex-col sm:flex-row',
      )}
    >
      {/* Image */}
      <Link
        href={`/properties/${property.slug}`}
        className={cn(
          'relative block shrink-0 overflow-hidden bg-navy-dark',
          isList ? 'aspect-[4/3] w-full sm:w-72 lg:w-80' : 'aspect-[4/3] w-full',
        )}
      >
        <Image
          src={property.featuredImage || '/images/hero-real-estate.jpg'}
          alt={property.title}
          fill
          sizes={isList ? '(max-width: 640px) 100vw, 320px' : '(max-width: 768px) 100vw, 33vw'}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-navy-dark/55 via-transparent to-transparent"
        />

        {/* Badges */}
        <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-md bg-navy/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-xs">
            {property.listingType === 'buy' ? 'For Sale' : 'For Rent'}
          </span>
          {property.isLuxury && (
            <span className="rounded-md bg-gold px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy">
              Luxury
            </span>
          )}
        </div>

        {/* Property Type Tag */}
        <span className="absolute bottom-3 left-3.5 text-[11px] font-medium tracking-wide text-white/90">
          {property.propertyType}
        </span>
      </Link>

      {/* Body */}
      <div className="flex min-w-0 flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <p
              className={cn(
                'font-serif text-xl font-semibold tracking-tight',
                dark ? 'text-gold' : 'text-navy',
              )}
            >
              {formatInrPrice(property.price, property.listingType)}
            </p>
            <span
              className={cn(
                'text-[11px] font-medium',
                dark ? 'text-white/60' : 'text-muted',
              )}
            >
              {property.possessionStatus}
            </span>
          </div>

          <Link href={`/properties/${property.slug}`} className="mt-2 block">
            <h3
              className={cn(
                'line-clamp-1 font-serif text-[17px] font-semibold leading-snug transition-colors',
                dark
                  ? 'text-white group-hover:text-gold'
                  : 'text-charcoal group-hover:text-navy',
              )}
            >
              {property.title}
            </h3>
          </Link>

          <p
            className={cn(
              'mt-1.5 flex items-center gap-1.5 text-xs',
              dark ? 'text-white/70' : 'text-muted',
            )}
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-gold" />
            <span className="truncate">
              {property.location}, {property.city}
            </span>
          </p>

          {isList && (
            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted">
              {property.description}
            </p>
          )}
        </div>

        {/* Specs & Action */}
        <div
          className={cn(
            'mt-4 flex items-center justify-between gap-3 border-t pt-3.5',
            dark ? 'border-white/10' : 'border-hairline',
          )}
        >
          <div
            className={cn(
              'flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs font-medium',
              dark ? 'text-white/80' : 'text-charcoal/80',
            )}
          >
            {property.bedrooms > 0 && (
              <span className="inline-flex items-center gap-1">
                <BedDouble className="h-3.5 w-3.5 text-gold" />
                {property.bedrooms} Bed
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Bath className="h-3.5 w-3.5 text-gold" />
              {property.bathrooms} Bath
            </span>
            <span className="inline-flex items-center gap-1">
              <Maximize2 className="h-3.5 w-3.5 text-gold" />
              {formatArea(property.carpetArea, property.areaUnit)}
            </span>
          </div>

          <Link
            href={`/properties/${property.slug}`}
            aria-label={`View ${property.title}`}
            className={cn(
              'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition',
              dark
                ? 'border-white/15 text-white/80 hover:border-gold hover:text-gold'
                : 'border-hairline text-navy hover:border-navy hover:bg-navy hover:text-white',
            )}
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
