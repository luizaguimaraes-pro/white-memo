import type { SectionComponent } from '@/components/home/types';
import Link from 'next/link';

/**
 * Seção de rodapé da home configurável pelo editor.
 */
export const Footer: SectionComponent<'footer'> = ({ section }) => {
  const { navigation = [], contact } = section;

  return (
    <footer className="mt-auto border-t border-line py-6 sm:py-8 bg-sunken/40" id={section.id}>
      <div className="container-memo flex flex-col md:flex-row justify-between items-center gap-4 sm:gap-6">
        {navigation.length > 0 && (
          <nav className="flex flex-wrap gap-4 text-sm font-medium text-ink-2" aria-label="Navegação do rodapé">
            {navigation.map((item, i) => (
              <Link key={i} href={item.href} className="hover:text-ink transition-colors">
                {item.label}
              </Link>
            ))}
          </nav>
        )}
        {contact && (
          <div className="flex flex-wrap gap-4 text-xs text-ink-muted">
            {contact.email && <span>{contact.email}</span>}
            {contact.phone && <span>{contact.phone}</span>}
            {contact.address && <span>{contact.address}</span>}
          </div>
        )}
      </div>
    </footer>
  );
};
