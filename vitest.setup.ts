import '@testing-library/jest-dom/vitest';

// Ambiente fictício. Precisa vir antes de qualquer import de módulo do produto:
// `src/env.ts` valida no topo do módulo e derruba o processo se faltar chave.
(process.env as Record<string, string>).NODE_ENV ??= 'test';
process.env.S3_ENDPOINT = 'http://localhost:9000';
process.env.S3_REGION = 'us-east-1';
process.env.S3_ACCESS_KEY = 'admin';
process.env.S3_SECRET_KEY = 'admin123';
process.env.S3_BUCKET_NAME = 'whitememo-local';
process.env.MEMORIA_CLIENT = 'arquivo-demo';
process.env.CLIENT_ID = 'test-client';
process.env.TELEMETRY_TOKEN = '00000000000000000000000000';
process.env.DATABASE_URL = 'postgresql://localhost/fake';
process.env.AUTH_SECRET = '12345678901234567890123456789012';
process.env.LOG_LEVEL = 'error';

// Matchers de DOM só existem quando o arquivo pediu o ambiente jsdom.
if (typeof document !== 'undefined') {
  if (typeof (globalThis as any).ResizeObserver === 'undefined') {
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    (globalThis as any).ResizeObserver = ResizeObserverMock;
    if (typeof window !== 'undefined') {
      (window as any).ResizeObserver = ResizeObserverMock;
    }
  }

  if (typeof (globalThis as any).IntersectionObserver === 'undefined') {
    class IntersectionObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    (globalThis as any).IntersectionObserver = IntersectionObserverMock;
    if (typeof window !== 'undefined') {
      (window as any).IntersectionObserver = IntersectionObserverMock;
    }
  }

  if (typeof window !== 'undefined' && !window.matchMedia) {
    (window as any).matchMedia = (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    });
  }

  import('@testing-library/jest-dom/vitest');
  import('@testing-library/react').then(({ cleanup }) => {
    import('vitest').then(({ afterEach }) => {
      afterEach(() => cleanup());
    });
  });
}

export {};
