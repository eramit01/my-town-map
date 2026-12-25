'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CalendarCheck2, Menu } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { HEADER_CTA, HEADER_NAV_ITEMS } from '../constants/navigation';
import { BrandLogo } from './BrandLogo';
import { MobileNavDrawer } from './MobileNavDrawer';

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          'w-full border-b bg-surface/95 backdrop-blur-md transition-all duration-200',
          isScrolled
            ? 'border-hairline shadow-[0_6px_24px_-12px_rgba(20,43,69,0.16)]'
            : 'border-hairline/80 shadow-none',
        )}
      >
        <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandLogo />

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {HEADER_NAV_ITEMS.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'relative px-3.5 py-2 text-[13.5px] font-medium tracking-[0.01em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold',
                    isActive ? 'font-semibold text-navy' : 'text-charcoal/80 hover:text-navy',
                  )}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3.5 -bottom-[22px] h-[2px] bg-gold"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href={HEADER_CTA.href}
              className="hidden items-center gap-2 rounded-lg bg-gold px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition duration-150 hover:bg-gold-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:inline-flex"
            >
              <CalendarCheck2 className="h-4 w-4 shrink-0 text-white" />
              <span>{HEADER_CTA.label}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-hairline bg-surface text-navy transition hover:bg-canvas lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <MobileNavDrawer
        isOpen={mobileMenuOpen}
        pathname={pathname}
        onClose={() => setMobileMenuOpen(false)}
      />
    </>
  );
}
