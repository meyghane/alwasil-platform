/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    if (process.env.VERCEL_ENV !== 'preview' || process.env.ALWASIL_CATALOG_PREVIEW_ISOLATED !== 'true') return [];
    return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }] }];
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
