import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import type { ReactNode } from 'react';
import { AnnouncementBar } from '@/features/announcements';
import { AuthProvider } from '@/features/auth';
import { PropertyChatbotWidget } from '@/features/chatbot';
import { SiteFooter } from '@/features/footer';
import { SiteHeader } from '@/features/header';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-playfair',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'MyTownMap | Premier Luxury Homes & Commercial Real Estate',
    template: '%s | MyTownMap',
  },
  description:
    'Discover verified luxury residences, waterfront villas, residential plots, and commercial real estate with MyTownMap.',
  openGraph: {
    type: 'website',
    siteName: 'MyTownMap',
    title: 'MyTownMap | Premier Luxury Homes & Commercial Real Estate',
    description:
      'Discover verified luxury residences, waterfront villas, residential plots, and commercial real estate.',
  },
};

const ORGANIZATION_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'RealEstateAgent',
  name: 'MyTownMap Private Realty',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  telephone: '+91-98200-12345',
  email: 'advisory@mytownmap.com',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'One BKC, Bandra Kurla Complex',
    addressLocality: 'Mumbai',
    addressRegion: 'MH',
    postalCode: '400051',
    addressCountry: 'IN',
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="flex min-h-screen flex-col bg-canvas font-sans text-charcoal antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_JSON_LD) }}
        />
        <AuthProvider>
          <div className="sticky top-0 z-50 w-full">
            <AnnouncementBar />
            <SiteHeader />
          </div>
          <div className="flex-1">{children}</div>
          <SiteFooter />
          <PropertyChatbotWidget />
        </AuthProvider>
      </body>
    </html>
  );
}
