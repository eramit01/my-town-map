'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { CalendarCheck2, ChevronRight, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { HEADER_CTA, HEADER_NAV_ITEMS } from '../constants/navigation';
import { BrandLogo } from './BrandLogo';

interface MobileNavDrawerProps {
  isOpen: boolean;
  pathname: string;
  onClose: () => void;
}

export function MobileNavDrawer({ isOpen, pathname, onClose }: MobileNavDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      <button
        type="button"
        aria-label="Close menu backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-navy-dark/55 backdrop-blur-xs transition-opacity"
      />

      <div className="mobile-drawer-enter fixed inset-y-0 right-0 z-10 flex w-full max-w-xs flex-col bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <BrandLogo onClick={onClose} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-hairline text-charcoal transition hover:bg-canvas"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5" aria-label="Mobile primary navigation">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            Navigation
          </p>
          <ul className="space-y-1">
            {HEADER_NAV_ITEMS.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'flex items-center justify-between rounded-lg px-3.5 py-3 text-sm font-medium transition',
                      isActive
                        ? 'bg-canvas font-semibold text-navy'
                        : 'text-charcoal hover:bg-canvas hover:text-navy',
                    )}
                  >
                    <span>{item.label}</span>
                    <ChevronRight
                      className={cn('h-4 w-4', isActive ? 'text-gold' : 'text-muted/60')}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-hairline p-5">
          <Link
            href={HEADER_CTA.href}
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-3 text-sm font-medium text-white transition hover:bg-navy-dark"
          >
            <CalendarCheck2 className="h-4 w-4 text-gold" />
            <span>{HEADER_CTA.label}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
