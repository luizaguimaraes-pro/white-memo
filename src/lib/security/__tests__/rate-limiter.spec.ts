import { describe, it, expect, beforeEach } from 'vitest';
import { checkRateLimit, resetRateLimit } from '../rate-limiter';

describe('Sliding Window Rate Limiter (Anti-DDoS / Anti-BruteForce)', () => {
  beforeEach(() => {
    resetRateLimit();
  });

  it('permite requisições dentro do limite configurado', () => {
    const ip = '192.168.1.100';
    const res1 = checkRateLimit(ip, { maxRequests: 3, windowSeconds: 10 });
    expect(res1.success).toBe(true);
    expect(res1.remaining).toBe(2);

    const res2 = checkRateLimit(ip, { maxRequests: 3, windowSeconds: 10 });
    expect(res2.success).toBe(true);
    expect(res2.remaining).toBe(1);

    const res3 = checkRateLimit(ip, { maxRequests: 3, windowSeconds: 10 });
    expect(res3.success).toBe(true);
    expect(res3.remaining).toBe(0);
  });

  it('bloqueia requisições que ultrapassam o limite na janela deslizante', () => {
    const ip = '10.0.0.1';
    checkRateLimit(ip, { maxRequests: 2, windowSeconds: 5 });
    checkRateLimit(ip, { maxRequests: 2, windowSeconds: 5 });

    const blocked = checkRateLimit(ip, { maxRequests: 2, windowSeconds: 5 });
    expect(blocked.success).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.resetMs).toBeGreaterThan(0);
  });

  it('isola limites entre identificadores distintos', () => {
    const ipA = 'user-alice';
    const ipB = 'user-bob';

    checkRateLimit(ipA, { maxRequests: 1, windowSeconds: 10 });
    const blockedA = checkRateLimit(ipA, { maxRequests: 1, windowSeconds: 10 });
    expect(blockedA.success).toBe(false);

    const allowedB = checkRateLimit(ipB, { maxRequests: 1, windowSeconds: 10 });
    expect(allowedB.success).toBe(true);
  });

  it('respeita flag global RATE_LIMIT_ENABLED quando desligada', () => {
    const original = process.env.RATE_LIMIT_ENABLED;
    try {
      process.env.RATE_LIMIT_ENABLED = 'false';
      const ip = '172.16.0.5';

      for (let i = 0; i < 10; i++) {
        const res = checkRateLimit(ip, { maxRequests: 2, windowSeconds: 10 });
        expect(res.success).toBe(true);
      }
    } finally {
      process.env.RATE_LIMIT_ENABLED = original;
    }
  });
});
