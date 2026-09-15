import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    // Padrão: Node. Arquivos de front-end declaram `// @vitest-environment jsdom`
    // no topo — assim uma suíte de servidor não paga o custo do DOM e um teste
    // de componente não precisa de projeto separado.
    environment: 'node',
    globals: true,
    include: ['src/**/__tests__/**/*.{spec,test}.{ts,tsx}'],
    exclude: ['**/node_modules/**', '**/dist/**', 'control-plane/**'],
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      // Ver test/stubs/server-only.ts.
      'server-only': path.resolve(import.meta.dirname, './test/stubs/server-only.ts'),
    },
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/generated/**',
        'src/**/__tests__/**',
        'src/**/*.d.ts',
      ],
    },
  },
});
