export const env = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5100/api/v1',
  publicSiteUrl: process.env.NEXT_PUBLIC_PUBLIC_SITE_URL ?? 'http://localhost:3100',
} as const;
