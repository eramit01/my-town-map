export interface NavItem {
  label: string;
  href: string;
}

export const HEADER_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Properties', href: '/properties' },
  { label: 'Insights', href: '/blog' },
  { label: 'About Us', href: '/about' },
  { label: 'Contact', href: '/contact' },
] as const;

export const HEADER_CTA = {
  label: 'Schedule Visit',
  href: '/contact#schedule-visit',
} as const;
