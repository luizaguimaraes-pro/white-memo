'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  HiOutlineSquares2X2,
  HiOutlineBuildingOffice2,
  HiOutlineServerStack,
  HiOutlineKey,
  HiOutlineArrowPathRoundedSquare,
  HiOutlineShieldCheck,
  HiOutlineCpuChip,
} from 'react-icons/hi2';

const NAV_ITEMS = [
  { href: '/', label: 'Visão Geral (KPIs)', icon: HiOutlineSquares2X2, exact: true },
  { href: '/clientes', label: 'Instituições / Clientes', icon: HiOutlineBuildingOffice2 },
  { href: '/instancias', label: 'Instâncias & Telemetria', icon: HiOutlineServerStack },
  { href: '/licencas', label: 'Gestão de Licenças', icon: HiOutlineKey },
  { href: '/releases', label: 'Releases & Patches', icon: HiOutlineArrowPathRoundedSquare },
] as const;

export function ControlSidebar(): React.JSX.Element {
  const pathname = usePathname();

  return (
    <aside className="w-full md:w-64 bg-slate-900/95 border-r border-white/[0.08] p-5 flex flex-col justify-between shrink-0 shadow-xl shadow-black/50">
      <div>
        {/* Logo e Cabeçalho Institucional */}
        <div className="flex items-center gap-3 px-2 py-3 mb-6 border-b border-white/[0.08]">
          <div className="size-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white font-black shadow-lg shadow-blue-600/30 border border-blue-400/30">
            WM
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-100 tracking-tight flex items-center gap-1.5">
              <span>CONTROL PLANE</span>
            </h1>
            <p className="text-[11px] text-blue-400 font-medium tracking-wide">
              White Memo • B2G Hub
            </p>
          </div>
        </div>

        {/* Itens de Navegação com Indicador Ativo */}
        <nav aria-label="Navegação Central" className="space-y-1 text-sm font-medium">
          {NAV_ITEMS.map((item) => {
            const isActive =
              'exact' in item && item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-150 ${
                  isActive
                    ? 'bg-blue-600 text-white font-semibold shadow-md shadow-blue-600/25 border border-blue-500/40'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`}
              >
                <Icon
                  className={`size-5 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Selo de Segurança & Conformidade (OpSec - Sem revelar algoritmos) */}
      <div className="pt-4 border-t border-white/[0.08] space-y-2">
        <div className="flex items-center gap-2.5 px-3 py-2 bg-slate-950/70 rounded-xl border border-white/[0.06] text-xs text-slate-400">
          <HiOutlineShieldCheck className="size-4 text-emerald-400 shrink-0" />
          <div className="leading-tight">
            <span className="block text-[11px] font-semibold text-emerald-300">
              Protocolo de Segurança
            </span>
            <span className="text-[10px] text-slate-400">Assinatura Digital Ativa</span>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-1 text-[11px] text-slate-400">
          <HiOutlineCpuChip className="size-3.5 text-blue-400 shrink-0" />
          <span>Cluster Central • v1.5.0</span>
        </div>
      </div>
    </aside>
  );
}
