'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  Clock,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Youtube,
} from 'lucide-react';
import { BrandLogo } from '@/features/header';
import { useSiteSettings } from '@/shared/hooks/useSiteSettings';

const EXPLORE_LINKS = [
  { label: 'Properties for Sale', href: '/properties?listing=buy' },
  { label: 'Properties for Rent', href: '/properties?listing=rent' },
  { label: 'Luxury Collection', href: '/properties?luxury=true' },
  { label: 'Our Advisors', href: '/agents' },
  { label: 'Market Insights', href: '/blog' },
] as const;

const COMPANY_LINKS = [
  { label: 'About MyTownMap', href: '/about' },
  { label: 'Advisory Services', href: '/services' },
  { label: 'Contact Us', href: '/contact' },
  { label: 'Schedule a Private Visit', href: '/contact#schedule-visit' },
  { label: 'Client Portal', href: '/login' },
] as const;

export function SiteFooter() {
  const settings = useSiteSettings();
  const year = new Date().getFullYear();
  const cleanPhoneHref = settings.phone.replace(/[^+\d]/g, '');
  const cleanWa = settings.whatsappNumber.replace(/[^\d]/g, '');

  const socials = [
    { label: 'Instagram', href: settings.socialLinks.instagram || 'https://instagram.com', icon: Instagram },
    { label: 'LinkedIn', href: settings.socialLinks.linkedin || 'https://linkedin.com', icon: Linkedin },
    { label: 'YouTube', href: settings.socialLinks.youtube || 'https://youtube.com', icon: Youtube },
  ];

  return (
    <footer className="border-t border-gold/20 bg-navy text-white">
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Brand & Positioning */}
          <div className="lg:col-span-4">
            <BrandLogo inverted />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/70">
              {settings.footerAbout ||
                'A curated real estate advisory platform connecting discerning buyers, investors, and tenants with verified luxury homes, residential plots, and commercial landmarks.'}
            </p>
            <div className="mt-6 flex items-center gap-2.5">
              {socials.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/80 transition hover:border-gold hover:text-gold"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Column 2: Explore */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-white/75 transition hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Company */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5">
              {COMPANY_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-white/75 transition hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Private Office Contact (Admin-Controlled) */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
              Advisory Desk
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-white/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>{settings.address}</span>
              </li>
              <li>
                <a
                  href={`tel:${cleanPhoneHref}`}
                  className="inline-flex items-center gap-2.5 transition hover:text-white"
                >
                  <Phone className="h-4 w-4 shrink-0 text-gold" />
                  <span>{settings.phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${settings.email}`}
                  className="inline-flex items-center gap-2.5 transition hover:text-white"
                >
                  <Mail className="h-4 w-4 shrink-0 text-gold" />
                  <span>{settings.email}</span>
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-gold" />
                <span>{settings.officeHours}</span>
              </li>
            </ul>

            <a
              href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                `Hello ${settings.companyName}, I would like assistance finding a property.`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-gold/40 bg-gold/10 px-4 py-2 text-xs font-semibold text-gold transition hover:bg-gold hover:text-navy"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>WhatsApp Advisory</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/55 sm:flex-row">
          <p>&copy; {year} {settings.companyName}. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/privacy-policy" className="transition hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms-and-conditions" className="transition hover:text-white">
              Terms &amp; Conditions
            </Link>
            <Link href="/sitemap.xml" className="transition hover:text-white">
              Sitemap
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
