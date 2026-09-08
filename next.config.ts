import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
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
      {
        protocol: 'http',
        hostname: '**',
      },
    ],
  },
  experimental: {
    serverActions: {
      // O padrão do Next é 1 MB, o que reprova qualquer digitalização de acervo.
      // Precisa acomodar o lote inteiro do formulário, não um arquivo só.
      bodySizeLimit: '60mb',
      allowedOrigins: ['192.168.*', '192.168.*:*', 'localhost:*', '127.0.0.1:*'],
    },
  },
};

export default nextConfig;
