'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import {
  Bath,
  BedDouble,
  Building2,
  CalendarCheck2,
  Car,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Share2,
  Sofa,
  X,
} from 'lucide-react';
import { recordRecentViewedProperty } from '@/features/categories';
import { apiRequest } from '@/shared/lib/apiClient';
import type { Property } from '../types/property.types';
import { formatArea, formatInrPrice } from '../utils/formatPrice';
import { PropertyCard } from './PropertyCard';

interface PropertyDetailViewProps {
  property: Property;
  similar: Property[];
}

export function PropertyDetailView({ property, similar }: PropertyDetailViewProps) {
  const gallery =
    property.images.length > 0
      ? property.images
      : [
          {
            id: 0,
            mediaType: 'image' as const,
            url: property.featuredImage || '/images/hero-real-estate.jpg',
            altText: property.title,
            isFeatured: true,
            displayOrder: 0,
          },
        ];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    recordRecentViewedProperty({
      id: property.id,
      slug: property.slug,
      title: property.title,
      location: `${property.location}, ${property.city}`,
      priceLabel: formatInrPrice(property.price, property.listingType),
      featuredImage: property.featuredImage,
    });
  }, [property]);

  // Schedule Site Visit Form State
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [visitorMessage, setVisitorMessage] = useState(
    `I am interested in "${property.title}" and would like to schedule a private viewing.`,
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const activeImage = gallery[activeImageIdx] ?? gallery[0];
  const advisorPhone = property.agent?.phone ?? '+91 98200 12345';
  const advisorWhatsapp = (property.agent?.whatsapp ?? '919820012345').replace(/[^0-9]/g, '');
  const mapQuery =
    property.latitude !== null && property.longitude !== null
      ? `${property.latitude},${property.longitude}`
      : encodeURIComponent(property.address || `${property.location}, ${property.city}`);

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.share) {
        await navigator.share({ title: property.title, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore share cancel
    }
  };

  const handleScheduleVisit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      await apiRequest('/leads', {
        method: 'POST',
        body: {
          propertyId: property.id,
          name: visitorName.trim(),
          phone: visitorPhone.trim(),
          email: visitorEmail.trim() || null,
          message: visitorMessage.trim(),
          source: 'site_visit',
          preferredVisitDate: preferredDate ? new Date(preferredDate).toISOString() : null,
        },
      });
      setSubmitted(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit request right now');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link href="/" className="hover:text-navy">
          Home
        </Link>
        <span>/</span>
        <Link href="/properties" className="hover:text-navy">
          Properties
        </Link>
        <span>/</span>
        <Link
          href={`/properties?location=${encodeURIComponent(property.location)}`}
          className="hover:text-navy"
        >
          {property.location}
        </Link>
        <span>/</span>
        <span className="truncate font-medium text-navy">{property.title}</span>
      </nav>

      {/* Top Title & Price Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-6 md:flex-row md:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-navy px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
              {property.listingType === 'buy' ? 'For Sale' : 'For Rent'}
            </span>
            {property.isLuxury && (
              <span className="rounded-md bg-gold px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-navy">
                Private Luxury
              </span>
            )}
            <span className="rounded-md border border-hairline bg-surface px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              {property.possessionStatus}
            </span>
          </div>

          <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
            {property.title}
          </h1>

          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
            <MapPin className="h-4 w-4 shrink-0 text-gold" />
            <span>{property.address}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 md:flex-col md:items-end">
          <p className="font-serif text-3xl font-semibold text-navy">
            {formatInrPrice(property.price, property.listingType)}
          </p>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-navy transition hover:border-navy/30"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5 text-gold" />}
            <span>{copied ? 'Link Copied' : 'Share Property'}</span>
          </button>
        </div>
      </div>

      {/* Large Image Gallery */}
      <section className="mt-7">
        <div className="grid gap-3 lg:grid-cols-12">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="group relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-xl border border-hairline bg-navy-dark lg:col-span-9"
          >
            {activeImage && (
              <Image
                src={activeImage.url}
                alt={activeImage.altText || property.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 75vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
            )}
            <span className="absolute bottom-4 right-4 rounded-lg bg-navy-dark/80 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs">
              View Full Gallery ({gallery.length})
            </span>
          </button>

          <div className="grid grid-cols-3 gap-3 lg:col-span-3 lg:grid-cols-1">
            {gallery.slice(0, 3).map((img, idx) => (
              <button
                key={img.id || idx}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-xl border-2 transition ${
                  idx === activeImageIdx ? 'border-gold' : 'border-transparent opacity-80 hover:opacity-100'
                }`}
              >
                <Image
                  src={img.url}
                  alt={img.altText || property.title}
                  fill
                  sizes="25vw"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content + Sticky Inquiry Sidebar */}
      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        {/* Left Details */}
        <div className="space-y-10 lg:col-span-8">
          {/* Specifications Grid */}
          <section className="grid grid-cols-2 gap-4 rounded-xl border border-hairline bg-surface p-6 sm:grid-cols-3">
            {[
              { icon: BedDouble, label: 'Bedrooms', value: property.bedrooms > 0 ? `${property.bedrooms} BHK` : 'Commercial' },
              { icon: Bath, label: 'Bathrooms', value: `${property.bathrooms} Baths` },
              { icon: Maximize2, label: 'Carpet Area', value: formatArea(property.carpetArea, property.areaUnit) },
              { icon: Building2, label: 'Built-up Area', value: property.builtupArea ? formatArea(property.builtupArea, property.areaUnit) : 'On Request' },
              { icon: Sofa, label: 'Furnishing', value: property.furnishing },
              { icon: Car, label: 'Parking', value: `${property.parking} Covered` },
            ].map((spec) => {
              const Icon = spec.icon;
              return (
                <div key={spec.label} className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-canvas text-gold">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                      {spec.label}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-navy">{spec.value}</p>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Description */}
          <section>
            <h2 className="font-serif text-2xl font-semibold text-navy">About This Property</h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-charcoal/90">
              {property.description}
            </p>
          </section>

          {/* Amenities */}
          {property.amenities.length > 0 && (
            <section className="border-t border-hairline pt-8">
              <h2 className="font-serif text-2xl font-semibold text-navy">
                Signature Amenities
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {property.amenities.map((amenity) => (
                  <div
                    key={amenity}
                    className="flex items-center gap-2.5 rounded-lg border border-hairline bg-surface px-3.5 py-2.5 text-xs font-medium text-charcoal"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-gold" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Floor Plans */}
          {property.floorPlans.length > 0 && (
            <section className="border-t border-hairline pt-8">
              <h2 className="font-serif text-2xl font-semibold text-navy">Floor Plans</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {property.floorPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="overflow-hidden rounded-xl border border-hairline bg-surface p-3"
                  >
                    <div className="relative aspect-[4/3] w-full">
                      <Image
                        src={plan.url}
                        alt={plan.altText || `${property.title} floor plan`}
                        fill
                        className="object-contain"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Location Map */}
          <section className="border-t border-hairline pt-8">
            <h2 className="font-serif text-2xl font-semibold text-navy">Location &amp; Neighborhood</h2>
            <p className="mt-1.5 text-xs text-muted">{property.address}</p>
            <div className="mt-4 overflow-hidden rounded-xl border border-hairline bg-surface">
              <iframe
                title={`Map of ${property.title}`}
                src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
                loading="lazy"
                className="h-72 w-full border-0"
              />
            </div>

            {property.nearbyFacilities.length > 0 && (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {property.nearbyFacilities.map((fac) => (
                  <div
                    key={fac.name}
                    className="flex items-center justify-between rounded-lg border border-hairline bg-surface px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-navy">{fac.name}</p>
                      <p className="text-[11px] text-muted">{fac.category}</p>
                    </div>
                    <span className="font-semibold text-gold">{fac.distance}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Advisor & Schedule Visit Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 space-y-5">
            {/* Advisor Card */}
            <div className="rounded-xl border border-hairline bg-surface p-6 shadow-xs">
              <div className="flex items-center gap-3.5 border-b border-hairline pb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy text-gold">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold">
                    Listing Advisor
                  </p>
                  <p className="font-serif text-lg font-semibold text-navy">
                    {property.agent?.name ?? 'MyTownMap Private Desk'}
                  </p>
                  <p className="text-xs text-muted">
                    {property.agent?.title ?? 'Senior Real Estate Advisor'}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <a
                  href={`tel:${advisorPhone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-navy-dark"
                >
                  <Phone className="h-3.5 w-3.5 text-gold" />
                  <span>Call Now</span>
                </a>
                <a
                  href={`https://wa.me/${advisorWhatsapp}?text=${encodeURIComponent(
                    `Hello, I am interested in "${property.title}" (${formatInrPrice(property.price, property.listingType)}). Please share more details.`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-navy/20 bg-canvas px-3.5 py-2.5 text-xs font-semibold text-navy transition hover:border-gold"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Schedule a Site Visit Form */}
            <div
              id="schedule-visit"
              className="rounded-xl border border-hairline bg-surface p-6 shadow-xs"
            >
              <div className="flex items-center gap-2">
                <CalendarCheck2 className="h-4 w-4 text-gold" />
                <h2 className="font-serif text-lg font-semibold text-navy">
                  Schedule a Private Site Visit
                </h2>
              </div>
              <p className="mt-1 text-xs text-muted">
                Receive floor plans, verified RERA documents, and a guided tour.
              </p>

              {submitted ? (
                <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
                  <p className="font-semibold">Inquiry Received</p>
                  <p className="mt-1">
                    Our advisor will contact you shortly to confirm your private viewing.
                  </p>
                </div>
              ) : (
                <form onSubmit={(e) => void handleScheduleVisit(e)} className="mt-4 space-y-3">
                  {formError && (
                    <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {formError}
                    </p>
                  )}
                  <input
                    type="text"
                    required
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="Full Name *"
                    className="h-10 w-full rounded-lg border border-hairline bg-canvas/50 px-3 text-sm outline-none focus:border-navy focus:bg-surface"
                  />
                  <input
                    type="tel"
                    required
                    value={visitorPhone}
                    onChange={(e) => setVisitorPhone(e.target.value)}
                    placeholder="Phone / WhatsApp Number *"
                    className="h-10 w-full rounded-lg border border-hairline bg-canvas/50 px-3 text-sm outline-none focus:border-navy focus:bg-surface"
                  />
                  <input
                    type="email"
                    value={visitorEmail}
                    onChange={(e) => setVisitorEmail(e.target.value)}
                    placeholder="Email Address (optional)"
                    className="h-10 w-full rounded-lg border border-hairline bg-canvas/50 px-3 text-sm outline-none focus:border-navy focus:bg-surface"
                  />
                  <input
                    type="datetime-local"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    aria-label="Preferred visit date and time"
                    className="h-10 w-full rounded-lg border border-hairline bg-canvas/50 px-3 text-sm outline-none focus:border-navy focus:bg-surface"
                  />
                  <textarea
                    rows={3}
                    value={visitorMessage}
                    onChange={(e) => setVisitorMessage(e.target.value)}
                    className="w-full rounded-lg border border-hairline bg-canvas/50 p-3 text-xs outline-none focus:border-navy focus:bg-surface"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-11 w-full cursor-pointer rounded-lg bg-navy text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-navy-dark disabled:opacity-50"
                  >
                    {submitting ? 'Submitting...' : 'Request Private Viewing'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Similar Properties */}
      {similar.length > 0 && (
        <section className="mt-16 border-t border-hairline pt-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
            Curated Recommendations
          </p>
          <h2 className="mt-1.5 font-serif text-2xl font-semibold text-navy sm:text-3xl">
            Similar Properties
          </h2>
          <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {similar.slice(0, 3).map((item) => (
              <PropertyCard key={item.id} property={item} />
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxOpen && activeImage && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/95 p-4">
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close gallery"
            className="absolute right-5 top-5 rounded-lg border border-white/20 p-2 text-white hover:border-gold hover:text-gold"
          >
            <X className="h-5 w-5" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveImageIdx((i) => (i - 1 + gallery.length) % gallery.length)
                }
                aria-label="Previous image"
                className="absolute left-4 rounded-full border border-white/20 bg-white/10 p-2.5 text-white hover:border-gold"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveImageIdx((i) => (i + 1) % gallery.length)}
                aria-label="Next image"
                className="absolute right-4 rounded-full border border-white/20 bg-white/10 p-2.5 text-white hover:border-gold"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div className="relative h-[78vh] w-full max-w-5xl">
            <Image
              src={activeImage.url}
              alt={activeImage.altText || property.title}
              fill
              className="object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
