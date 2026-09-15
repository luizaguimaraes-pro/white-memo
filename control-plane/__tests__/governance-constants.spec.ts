import { describe, it, expect } from 'vitest';
import {
  PLAN_PRESETS,
  LICENSE_FEATURES,
  LICENSE_FEATURE_LABELS,
  INSTANCE_HEALTH_STATES,
  INSTANCE_HEALTH_LABELS,
  AUDIT_SEVERITY_LEVELS,
} from '@/lib/constants/governance';
import { LicensePlan } from '@/lib/schemas/license';

describe('Governance & Constants Suite', () => {
  it('deve possuir presets configurados para todos os planos da enum', () => {
    const plans = Object.values(LicensePlan);
    for (const plan of plans) {
      const preset = PLAN_PRESETS[plan];
      expect(preset).toBeDefined();
      expect(preset.plan).toBe(plan);
      expect(preset.defaultMaxItems).toBeGreaterThan(0);
      expect(preset.defaultMaxStorageGb).toBeGreaterThan(0);
      expect(preset.defaultMaxUsers).toBeGreaterThan(0);
      expect(preset.defaultGracePeriodDays).toBeGreaterThan(0);
      expect(Array.isArray(preset.defaultFeatures)).toBe(true);
    }
  });

  it('deve possuir rótulos amigáveis para todas as funcionalidades de licença', () => {
    for (const feature of LICENSE_FEATURES) {
      const label = LICENSE_FEATURE_LABELS[feature];
      expect(label).toBeDefined();
      expect(typeof label).toBe('string');
      expect(label.length).toBeGreaterThan(3);
    }
  });

  it('deve mapear todos os estados de saúde de nós operacionais', () => {
    for (const state of INSTANCE_HEALTH_STATES) {
      const label = INSTANCE_HEALTH_LABELS[state];
      expect(label).toBeDefined();
      expect(typeof label).toBe('string');
    }
  });

  it('deve conter os níveis de criticidade de auditoria', () => {
    expect(AUDIT_SEVERITY_LEVELS).toContain('INFO');
    expect(AUDIT_SEVERITY_LEVELS).toContain('CRITICAL');
    expect(AUDIT_SEVERITY_LEVELS.length).toBe(5);
  });
});
