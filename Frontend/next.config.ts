import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: 'localhost', port: '5100' },
      { protocol: 'http', hostname: '127.0.0.1', port: '5100' },
    ],
  },
};

export default nextConfig;
