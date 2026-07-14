/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next's default gzip middleware buffers the entire response body before
  // it can compress it, which silently breaks SSE — the client only sees
  // data once the stream ends, not as it arrives. Keep this off.
  compress: false,
  async rewrites() {
    return [
      {
        source: '/backend/:path*',
        destination: `${process.env.BACKEND_URL || 'http://localhost:8080'}/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
