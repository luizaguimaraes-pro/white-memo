import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    serverActions: {
      // O padrão do Next é 1 MB, o que reprova qualquer digitalização de acervo.
      // Precisa acomodar o lote inteiro do formulário, não um arquivo só.
      bodySizeLimit: '60mb',
    },
  },
};

export default nextConfig;
