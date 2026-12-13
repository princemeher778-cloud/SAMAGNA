/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-dialog'],
  },
  async redirects() {
    return [
      {
        source: '/marketplace',
        destination: '/store',
        permanent: true,
      },
      {
        source: '/marketplace/b2b',
        destination: '/trade',
        permanent: true,
      },
      {
        source: '/marketplace/b2c',
        destination: '/store',
        permanent: true,
      },
      {
        source: '/marketplace/rfq',
        destination: '/trade',
        permanent: true,
      },
      {
        source: '/marketplace/cart',
        destination: '/store/cart',
        permanent: true,
      },
      {
        source: '/marketplace/checkout',
        destination: '/store/checkout',
        permanent: true,
      },
      {
        source: '/marketplace/orders',
        destination: '/store/orders',
        permanent: true,
      },
      {
        source: '/marketplace/orders/:id',
        destination: '/store/orders/:id',
        permanent: true,
      },
      {
        source: '/marketplace/:path*',
        destination: '/store',
        permanent: true,
      },
      {
        source: '/warehouse',
        destination: '/inventory',
        permanent: true,
      },
      {
        source: '/manager',
        destination: '/collection',
        permanent: true,
      },
    ];
  },
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(self), geolocation=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload',
          },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self' blob:;",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
