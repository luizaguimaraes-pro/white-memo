import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {
  updateEnvFile,
  isEnvDiskWritable,
  ALLOWED_ENV_KEYS,
} from '../env-manager';

describe('Environment Manager (On-Premise & Shelf-Software Engine)', () => {
  let tempDir: string;
  let tempEnvPath: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'white-memo-env-test-'));
    tempEnvPath = path.join(tempDir, '.env');
  });

  afterEach(async () => {
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch {
      // Ignora limpeza
    }
  });

  it('deve atualizar chaves existentes preservando comentários e formatação original', async () => {
    const initialContent = [
      '# Comentário de Infraestrutura',
      'PORT=3000',
      '',
      '# URL Canônica',
      'APP_URL="http://localhost:3000"',
      'LOG_LEVEL=info',
    ].join('\n');

    await fs.writeFile(tempEnvPath, initialContent, 'utf-8');

    const result = await updateEnvFile(
      {
        PORT: 8080,
        APP_URL: 'https://memoria.camara.leg.br',
      },
      tempEnvPath
    );

    expect(result.success).toBe(true);
    expect(result.updatedKeys).toEqual(['PORT', 'APP_URL']);
    expect(result.diskWritten).toBe(true);
    expect(result.backupCreated).toBe(true);

    const updatedContent = await fs.readFile(tempEnvPath, 'utf-8');
    expect(updatedContent).toContain('# Comentário de Infraestrutura');
    expect(updatedContent).toContain('PORT="8080"');
    expect(updatedContent).toContain('# URL Canônica');
    expect(updatedContent).toContain('APP_URL="https://memoria.camara.leg.br"');
    expect(updatedContent).toContain('LOG_LEVEL=info');

    // Verifica se o backup .env.bak foi gerado com o conteúdo original
    const backupContent = await fs.readFile(`${tempEnvPath}.bak`, 'utf-8');
    expect(backupContent).toBe(initialContent);
  });

  it('deve adicionar novas chaves permitidas ao final do arquivo quando não existiam', async () => {
    const initialContent = 'PORT=3000\n';
    await fs.writeFile(tempEnvPath, initialContent, 'utf-8');

    const result = await updateEnvFile(
      {
        S3_BUCKET_NAME: 'acervo-producao',
      },
      tempEnvPath
    );

    expect(result.success).toBe(true);
    expect(result.updatedKeys).toContain('S3_BUCKET_NAME');

    const updatedContent = await fs.readFile(tempEnvPath, 'utf-8');
    expect(updatedContent).toContain('PORT=3000');
    expect(updatedContent).toContain('S3_BUCKET_NAME="acervo-producao"');
  });

  it('deve ignorar chaves que não constem na whitelist estrita de segurança', async () => {
    const initialContent = 'PORT=3000\n';
    await fs.writeFile(tempEnvPath, initialContent, 'utf-8');

    const result = await updateEnvFile(
      {
        NODE_OPTIONS: '--inspect',
        DATABASE_URL: 'postgresql://hacker@localhost:5432/db',
      },
      tempEnvPath
    );

    expect(result.success).toBe(true);
    expect(result.updatedKeys).toHaveLength(0);

    const content = await fs.readFile(tempEnvPath, 'utf-8');
    expect(content).not.toContain('NODE_OPTIONS');
  });

  it('deve bloquear tentativas de injeção CRLF em valores de variáveis', async () => {
    const initialContent = 'PORT=3000\n';
    await fs.writeFile(tempEnvPath, initialContent, 'utf-8');

    await expect(
      updateEnvFile(
        {
          PORT: '3000\nMALICIOUS_KEY=injected',
        },
        tempEnvPath
      )
    ).rejects.toThrow('Tentativa de injeção CRLF detectada');
  });

  it('deve verificar se o arquivo em disco é gravável', async () => {
    await fs.writeFile(tempEnvPath, 'PORT=3000', 'utf-8');
    const isWritable = await isEnvDiskWritable(tempEnvPath);
    expect(isWritable).toBe(true);
  });
});
