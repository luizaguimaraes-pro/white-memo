/**
 * Auditoria de tema. Roda no CI e antes de entregar uma implantação.
 * Um cliente só vai ao ar com zero falhas de contraste.
 *
 *   npm run theme:check
 */
import { compileTheme } from '../src/lib/brand/compile';
import { generateScale } from '../src/lib/brand/oklch';
import { fundacaoDemo } from '../config/clients/fundacao-demo';
import { arquivoDemo } from '../config/clients/arquivo-demo';

const clients = { 'fundacao-demo': fundacaoDemo, 'arquivo-demo': arquivoDemo };
let failed = 0;

for (const [key, config] of Object.entries(clients)) {
  const theme = compileTheme(config);
  const scale = generateScale(config.brand.primary);

  console.log(`\n── ${key} · ${config.institution.name}`);
  console.log(`   marca ${config.brand.primary} · skin ${config.skin}`);
  console.log(`   escala 100/400/600/900: ${scale[100]} ${scale[400]} ${scale[600]} ${scale[900]}`);

  const token = (name: string) =>
    theme.cssVars.match(new RegExp(`^\\s*--t-${name}:\\s*([^;]+);`, 'm'))?.[1] ?? '—';
  console.log(`   ação: fundo ${token('action-primary-bg')} · texto ${token('action-primary-fg')}`);
  console.log(`   texto: ${token('text-primary')} / ${token('text-muted')} · link ${token('text-link')}`);

  if (theme.issues.length === 0) {
    console.log('   ✅ contraste WCAG AA aprovado (claro e escuro)');
  } else {
    failed += theme.issues.length;
    for (const issue of theme.issues) {
      console.log(`   ❌ ${issue.pair}: ${issue.ratio}:1 (mín. ${issue.required}:1) — ${issue.hint}`);
    }
  }
}

console.log(
  failed === 0
    ? '\nTodos os temas aprovados.\n'
    : `\n${failed} falha(s) de contraste. Corrija antes de publicar.\n`,
);
process.exit(failed === 0 ? 0 : 1);
