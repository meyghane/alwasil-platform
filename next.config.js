if (process.env.VERCEL_ENV !== 'preview') throw new Error('Synthetic catalog is allowed only on Vercel Preview.');
/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() { return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]; },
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
