import Link from 'next/link';
import { getTenantConfig } from '@/lib/brand/tenant';
import { Logo } from '@/components/logo';
import { getTenantVocabulary } from '@/lib/brand/tenant';

export async function SiteFooter() {
  const config = await getTenantConfig();
  const vocabulary = await getTenantVocabulary();
  const { institution, contact, features } = config;
  const year = new Date().getFullYear();

  return (
    <footer className="mt-section border-t border-line-subtle bg-raised">
      <div className="container-memo grid gap-8 py-12 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-muted">{institution.tagline}</p>
        </div>

        <nav aria-label="Navegação do rodapé">
          <h2 className="text-xs font-bold tracking-wider text-ink-muted uppercase">{vocabulary.archive.one}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {config.navigation.slice(0, 5).map((item) => (
              <li key={item.href + item.label}>
                <Link href={item.href} className="text-ink-2 hover:text-link">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-xs font-bold tracking-wider text-ink-muted uppercase">Contato</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-2">
            {contact.email && (
              <li>
                <a href={`mailto:${contact.email}`} className="hover:text-link">
                  {contact.email}
                </a>
              </li>
            )}
            {contact.phone && <li>{contact.phone}</li>}
            {contact.address && <li>{contact.address}</li>}
          </ul>
          {contact.social && contact.social.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-3 text-sm">
              {contact.social.map((network) => (
                <li key={network.href}>
                  <a
                    href={network.href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink-2 underline-offset-4 hover:text-link hover:underline"
                  >
                    {network.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="border-t border-line-subtle">
        <div className="container-memo flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-ink-muted">
          <p>
            © {year} {institution.legalName ?? institution.organization}. Todos os direitos reservados.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/acessibilidade" className="hover:text-link">
              Acessibilidade
            </Link>
            <Link href="/privacidade" className="hover:text-link">
              Privacidade
            </Link>
            {/* Assinatura removível por contrato — é item de plano comercial. */}
            {features.poweredBy && <span>Desenvolvido com Memo</span>}
          </div>
        </div>
      </div>
    </footer>
  );
}
