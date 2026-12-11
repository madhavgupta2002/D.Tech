/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      // Static Subject Analysis site lives in public/subject-analysis and uses relative asset paths
      { source: '/subject-analysis', destination: '/subject-analysis/index.html', permanent: false },
    ]
  },
  // Keep Vercel Hobby usage low: the data scripts (public/js, ~2.5 MB per datesheet/result visit), images and the
  // Subject Analysis site only change on deploy. Browsers reuse them for an hour and serve stale copies for a day
  // while revalidating, instead of re-requesting every file on every visit.
  async headers() {
    const cache = [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }]
    return [
      { source: '/js/:path*', headers: cache },
      { source: '/assets/:path*', headers: cache },
      { source: '/subject-analysis/:path*', headers: cache },
    ]
  },
}

module.exports = nextConfig
