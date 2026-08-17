import { describe, it, expect, vi, beforeEach } from 'vitest';
import { confirmUpload } from '../confirm-upload';

beforeEach(() => vi.clearAllMocks());

describe('confirmUpload', () => {
  it('devolve sucesso para a chave informada', async () => {
    const registro = vi.spyOn(console, 'log').mockImplementation(() => {});
    await expect(confirmUpload('uploads/tmp/abc-foto.png')).resolves.toEqual({ success: true });
    expect(registro).toHaveBeenCalledWith(expect.stringContaining('uploads/tmp/abc-foto.png'));
    registro.mockRestore();
  });

  /*
   * ANDAIME CONHECIDO — ver o relatório da suíte.
   *
   * A action ainda não valida sessão, não move o objeto de `uploads/tmp/` para
   * a pasta definitiva e não grava `MediaFile`. Qualquer requisição autenticada
   * ou não recebe `{ success: true }`, e o arquivo enviado pela URL pré-assinada
   * fica órfão em `tmp/`. Os testes abaixo fixam o que falta.
   */
  it.fails('PENDENTE: deveria recusar chave fora de uploads/tmp/', async () => {
    await expect(confirmUpload('../../etc/passwd')).rejects.toThrow();
  });

  it.fails('PENDENTE: deveria recusar chave vazia', async () => {
    await expect(confirmUpload('')).rejects.toThrow();
  });
});
