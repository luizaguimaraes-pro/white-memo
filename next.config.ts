import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  serverExternalPackages: ['pdfjs-dist', '@napi-rs/canvas'],
  allowedDevOrigins: [
    '192.168.3.129',
    '192.168.3.129:3000',
    '192.168.3.202',
    '192.168.3.202:3000',
    '192.168.*',
    '192.168.*:*',
    'localhost',
    'localhost:3000',
    '127.0.0.1',
    '127.0.0.1:3000',
    ...(process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
      : []),
  ],
  images: {
    localPatterns: [
      {
        pathname: '/**',
        search: '',
      },
      {
        pathname: '/**',
        search: '?*',
      },
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      // Suporte explícito a MinIO / storage local em ambiente de desenvolvimento
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '9000',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '9000',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value:
              'camera=(), microphone=(), geolocation=(), payment=(), usb=(), screen-wake-lock=(), browsing-topics=()',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
          {
            key: 'Cross-Origin-Resource-Policy',
            value: 'same-origin',
          },
          {
            key: 'X-Permitted-Cross-Domain-Policies',
            value: 'none',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/inicio',
        destination: '/',
        permanent: true,
      },
      {
        source: '/congresses',
        destination: '/g/congressos',
        permanent: true,
      },
      {
        source: '/politicas-internacionais',
        destination: '/g/politica',
        permanent: true,
      },
      {
        source: '/search',
        destination: '/busca',
        permanent: true,
      },
      {
        source: '/timeline',
        destination: '/linha-do-tempo',
        permanent: true,
      },
      {
        source: '/login',
        destination: '/entrar',
        permanent: true,
      },
      {
        source: '/register',
        destination: '/cadastro',
        permanent: true,
      },
      {
        source: '/dashboard',
        destination: '/admin',
        permanent: true,
      },
    ];
  },
  experimental: {
    // Alinha o limite de buffering do Proxy (`src/proxy.ts`) ao bodySizeLimit das Server Actions,
    // evitando truncamento em 10 MB ("Unexpected end of form" / React error #441) no envio de PDFs e mídias.
    proxyClientMaxBodySize: '60mb',
    serverActions: {
      // O padrão do Next é 1 MB, o que reprova qualquer digitalização de acervo.
      // Precisa acomodar o lote inteiro do formulário, não um arquivo só.
      bodySizeLimit: '60mb',
      allowedOrigins: [
        '192.168.*',
        '192.168.*:*',
        'localhost:*',
        '127.0.0.1:*',
        ...(process.env.ALLOWED_ORIGINS
          ? process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
          : []),
      ],
    },
  },
};

export default nextConfig;
