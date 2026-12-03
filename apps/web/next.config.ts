import type { NextConfig } from 'next';

const api = process.env.API_INTERNAL_URL || 'http://127.0.0.1:4318';

const nextConfig: NextConfig = {
  devIndicators: false,
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${api}/api/:path*` },
      { source: '/uploads/:path*', destination: `${api}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
