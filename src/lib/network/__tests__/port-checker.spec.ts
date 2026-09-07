import { describe, it, expect } from 'vitest';
import { checkPortAvailability, probeTcpPort } from '../port-checker';

describe('Port Checker and TCP Probe', () => {
  it('identifica porta inválida abaixo de 1 ou acima de 65535', async () => {
    const invalidLow = await checkPortAvailability(0);
    expect(invalidLow.available).toBe(false);
    expect(invalidLow.code).toBe('INVALID_PORT');

    const invalidHigh = await checkPortAvailability(70000);
    expect(invalidHigh.available).toBe(false);
    expect(invalidHigh.code).toBe('INVALID_PORT');
  });

  it('verifica disponibilidade de porta TCP alta livre', async () => {
    // Escolhe uma porta aleatória alta na faixa dinâmica
    const testPort = 49152 + Math.floor(Math.random() * 1000);
    const result = await checkPortAvailability(testPort);
    expect(result.port).toBe(testPort);
    expect(typeof result.available).toBe('boolean');
    expect(result.message).toBeDefined();
  });

  it('retorna erro amigável ao sondar host inexistente', async () => {
    const res = await probeTcpPort('192.0.2.1', 9999, 100);
    expect(res.reachable).toBe(false);
    expect(res.code).toBeDefined();
  });
});
