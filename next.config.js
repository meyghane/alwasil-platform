/** @type {import('next').NextConfig} */
const confidentialHeaders = [
  { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
];

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
        ],
      },
      ...['/admin/:path*', '/api/admin/:path*', '/modo/:path*', '/api/auth/:path*']
        .map(source => ({ source, headers: confidentialHeaders })),
    ];
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'alwasil-platform.vercel.app' }],
        destination: 'https://al-wasil.fr/:path*',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
