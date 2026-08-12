import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '../route';

// Mock do módulo de S3 Presigner
vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: vi.fn().mockResolvedValue('https://fake-s3-url.com/signed-media'),
}));

// Mock do next/server usando as classes nativas do Node 18+ (Fetch API)
vi.mock('next/server', () => {
  class MockNextResponse extends Response {
    static redirect(url: string, status: number = 302) {
      return new MockNextResponse(null, {
        status,
        headers: { Location: url },
      });
    }
  }

  class MockNextRequest extends Request {}

  return {
    NextRequest: MockNextRequest,
    NextResponse: MockNextResponse,
  };
});

describe('Route Handler: GET /api/media/[...key]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve gerar uma URL assinada e retornar um redirecionamento HTTP 302', async () => {
    // Cria um request falso (não utilizamos ele no route handler atual, mas é bom passar na assinatura)
    const req = new NextRequest('http://localhost:3000/api/media/uploads/tmp/foto.png');
    
    // Parâmetros dinâmicos capturados pelo Next.js App Router
    const context = {
      params: Promise.resolve({
        key: ['uploads', 'tmp', 'foto.png'],
      }),
    };

    const response = await GET(req, context);

    // Valida se o status retornado é de Redirecionamento 302 (Found)
    expect(response.status).toBe(302);
    
    // Valida se o cabeçalho Location aponta para a URL pré-assinada correta gerada pelo Mock
    expect(response.headers.get('Location')).toBe('https://fake-s3-url.com/signed-media');
  });
});
