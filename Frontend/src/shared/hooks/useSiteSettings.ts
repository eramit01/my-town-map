'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/apiClient';

export interface SiteSettings {
  companyName: string;
  tagline: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  officeHours: string;
  footerAbout: string | null;
  socialLinks: {
    instagram?: string;
    linkedin?: string;
    youtube?: string;
    facebook?: string;
  };
  seoDefaultTitle: string | null;
  seoDefaultDescription: string | null;
  ogImageUrl: string | null;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  companyName: 'MyTownMap Private Realty',
  tagline: 'Curated Luxury Residences & Commercial Landmarks',
  logoUrl: null,
  faviconUrl: null,
  phone: '+91 98200 12345',
  whatsappNumber: '919820012345',
  email: 'advisory@mytownmap.com',
  address: 'One BKC, Bandra Kurla Complex, Mumbai 400051',
  officeHours: 'Mon – Sun, 9:30 AM – 8:00 PM',
  footerAbout:
    'A curated real estate advisory platform connecting discerning buyers, investors, and tenants with verified luxury homes, residential plots, and commercial landmarks.',
  socialLinks: {
    instagram: 'https://instagram.com',
    linkedin: 'https://linkedin.com',
    youtube: 'https://youtube.com',
    facebook: 'https://facebook.com',
  },
  seoDefaultTitle: 'MyTownMap | Premier Luxury Homes & Commercial Real Estate',
  seoDefaultDescription:
    'Discover verified luxury residences, waterfront villas, residential plots, and commercial spaces.',
  ogImageUrl: '/images/hero-real-estate.jpg',
};

let cachedSettings: SiteSettings | null = null;

export function useSiteSettings(): SiteSettings {
  const [settings, setSettings] = useState<SiteSettings>(cachedSettings ?? DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    if (cachedSettings) return;
    const controller = new AbortController();
    apiRequest<SiteSettings>('/cms/settings', { method: 'GET', signal: controller.signal })
      .then((data) => {
        cachedSettings = { ...DEFAULT_SITE_SETTINGS, ...data };
        setSettings(cachedSettings);
      })
      .catch(() => {
        // Keep graceful defaults when backend/DB is offline
      });
    return () => controller.abort();
  }, []);

  return settings;
}
