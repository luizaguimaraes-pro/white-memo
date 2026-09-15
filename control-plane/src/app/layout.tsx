import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';
import {
  HiOutlineSquares2X2,
  HiOutlineBuildingOffice2,
  HiOutlineServerStack,
  HiOutlineKey,
  HiOutlineArrowPathRoundedSquare,
  HiOutlineShieldCheck,
} from 'react-icons/hi2';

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
    <html lang="pt-BR" className="dark">
      <body className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row antialiased">
        {/* Sidebar Executiva */}
        <aside className="w-full md:w-64 bg-slate-900/90 border-r border-slate-800/80 p-5 flex flex-col justify-between shrink-0">
          <div>
            <div className="flex items-center gap-3 px-2 py-3 mb-6 border-b border-slate-800">
              <div className="size-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black shadow-lg shadow-blue-500/20">
                WM
              </div>
              <div>
                <h1 className="text-sm font-bold text-slate-100 tracking-tight">CONTROL PLANE</h1>
                <p className="text-[11px] text-blue-400 font-medium">Pró-Empresa • B2G Engine</p>
              </div>
            </div>

            <nav className="space-y-1 text-sm font-medium">
              <Link
                href="/"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
              >
                <HiOutlineSquares2X2 className="size-5 text-blue-400" />
                <span>Visão Geral (KPIs)</span>
              </Link>
              <Link
                href="/clientes"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
              >
                <HiOutlineBuildingOffice2 className="size-5 text-indigo-400" />
                <span>Instituições / Clientes</span>
              </Link>
              <Link
                href="/instancias"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
              >
                <HiOutlineServerStack className="size-5 text-emerald-400" />
                <span>Instâncias Ativas</span>
              </Link>
              <Link
                href="/licencas"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
              >
                <HiOutlineKey className="size-5 text-amber-400" />
                <span>Licenças Ed25519</span>
              </Link>
              <Link
                href="/releases"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
              >
                <HiOutlineArrowPathRoundedSquare className="size-5 text-cyan-400" />
                <span>Releases & Updates</span>
              </Link>
            </nav>
          </div>

          <div className="pt-4 border-t border-slate-800/80">
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-950/60 rounded-lg border border-slate-800 text-xs text-slate-400">
              <HiOutlineShieldCheck className="size-4 text-emerald-400" />
              <span>Criptografia: <strong>Ed25519 Ativa</strong></span>
            </div>
          </div>
        </aside>

        {/* Conteúdo Principal */}
        <main className="flex-1 p-6 sm:p-8 lg:p-10 overflow-y-auto max-w-7xl mx-auto w-full">
          {children}
        </main>
      </body>
    </html>
  );
}
