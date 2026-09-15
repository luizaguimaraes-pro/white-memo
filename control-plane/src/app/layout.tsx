import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from 'sonner';
import { ControlSidebar } from '@/components/sidebar';

export const metadata: Metadata = {
  title: 'White Memo • Control Plane & License Hub',
  description: 'Plataforma Centralizada de Gestão de Licenças, Telemetria e Atualizações',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <body
        className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col md:flex-row antialiased selection:bg-blue-600 selection:text-white"
        suppressHydrationWarning
      >
        {/* Sidebar Executiva no padrão White Memo */}
        <ControlSidebar />

        {/* Conteúdo Principal */}
        <main className="flex-1 p-6 sm:p-8 lg:p-10 overflow-y-auto max-w-7xl mx-auto w-full">
          {children}
        </main>

        {/* Toaster de Notificações */}
        <Toaster
          position="top-right"
          theme="dark"
          richColors
          closeButton
          toastOptions={{
            style: {
              background: '#0f172a',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#f8fafc',
            },
          }}
        />
      </body>
    </html>
  );
}
