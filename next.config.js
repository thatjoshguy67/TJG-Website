const path = require('path');

function getOptionalFlagsDefinitionsAlias() {
  try {
    require.resolve('@vercel/flags-definitions');
    return null;
  } catch {
    return path.join(__dirname, 'lib/vercelFlagsDefinitionsStub.mjs');
  }
}

const flagsDefinitionsAlias = getOptionalFlagsDefinitionsAlias();
const turbopackFlagsDefinitionsAlias = flagsDefinitionsAlias
  ? './lib/vercelFlagsDefinitionsStub.mjs'
  : null;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Leave the mobile bottom tabs accessible while retaining development tools.
  devIndicators: { position: 'top-right' },
  allowedDevOrigins: ['server', '*.local.tjg.gg', '192.168.1.226'],
  outputFileTracingRoot: path.join(__dirname),
  experimental: {
    agentUpgrade: 'security',
    // Reuse recently visited dynamic routes for quick tab switches. Explicit
    // refreshes and full page loads still fetch the latest content.
    staleTimes: { dynamic: 300 },
    inlineCss: false,
    // Work around negative dev profiling timestamps (Next.js issue #86060)
    // by keeping React debug info in the RSC stream instead of the WebSocket.
    reactDebugChannel: false,
  },
  images: {
    // Fill the large gaps between Next's default desktop candidates.
    deviceSizes: [640, 750, 828, 1080, 1200, 1600, 1920, 2048, 2400, 2880, 3840],
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 90],
    remotePatterns: require('./lib/imageRemotePatterns.json'),
  },
  redirects: async () => [
    {
      source: '/work',
      destination: '/#design-work',
      permanent: true,
    },
    {
      source: '/work/oneui-design-kit',
      destination: '/blog/oneui-design-kit',
      permanent: true,
    },
    {
      source: '/twidget/privacy-policy',
      destination: '/blog/twidget-privacy-policy',
      permanent: true,
    },
  ],
  headers: async () => [
    {
      source: '/blog-media/:hash([a-f0-9]{24}).webp',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    },
    { source: '/', headers: [{ key: 'Vary', value: 'Accept' }] },
    {
      source: '/:page(blog|shop|contact|settings|playground)/:path*',
      headers: [{ key: 'Vary', value: 'Accept' }],
    },
    {
      source: '/fonts/flex-:subset(western|extended)-:hash([a-f0-9]{16}).woff2',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    },
    {
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy-Report-Only', value: "default-src 'self'; script-src 'self' https://va.vercel-scripts.com https://vercel.live; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; font-src 'self' https://cdn.jsdelivr.net https://raw.githubusercontent.com; connect-src 'self' https: wss://api.lanyard.rest; media-src 'self' https:; frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://open.spotify.com https://embed.figma.com https://www.figma.com https://docs.google.com https://www.google.com https://forms.office.com https://sketchfab.com; object-src 'none'; base-uri 'self'; frame-ancestors 'self'" },
        {
          key: 'X-Content-Type-Options',
          value: 'nosniff',
        },
        {
          key: 'Referrer-Policy',
          value: 'strict-origin-when-cross-origin',
        },
        {
          key: 'X-Frame-Options',
          value: 'SAMEORIGIN',
        },
        {
          key: 'Permissions-Policy',
          value: 'camera=(), microphone=(), geolocation=()',
        },
      ],
    },
  ],
  ...(turbopackFlagsDefinitionsAlias
    ? {
        turbopack: {
          resolveAlias: {
            '@vercel/flags-definitions': turbopackFlagsDefinitionsAlias,
          },
        },
      }
    : {}),
  webpack(config) {
    if (flagsDefinitionsAlias) {
      config.resolve.alias['@vercel/flags-definitions'] = flagsDefinitionsAlias;
    }
    return config;
  },
};

module.exports = nextConfig;
