import React, { useEffect, useState } from 'react';
import {
  Activity as ActivityFeedIcon,
  CalendarRange,
  Download,
  LogOut,
  Plus,
  ScrollText,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { useOdisea } from '../../context/OdiseaContext';
import type { ActiveTab } from '../../types/odisea';
import { OdiseaEmblem } from '../icons/OdiseaIcons';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AppShellProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenProfile: (playerId: string) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onTabChange,
  onOpenProfile,
  children,
}) => {
  const { state, currentPlayer, isAdminUnlocked, logout, toast } = useOdisea();
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    accent?: boolean;
  }> = [
    { id: 'tablas', label: 'Tablas', icon: <Trophy className="w-5 h-5" /> },
    { id: 'cargar', label: 'Cargar', icon: <Plus className="w-5 h-5 stroke-[2.5]" />, accent: true },
    { id: 'meses', label: 'Meses', icon: <CalendarRange className="w-5 h-5" /> },
    { id: 'feed', label: 'Feed', icon: <ActivityFeedIcon className="w-5 h-5" /> },
    { id: 'reglas', label: 'Reglas', icon: <ScrollText className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Header superior minimalista */}
      <header className="sticky top-0 z-30 bg-[#0E1014]/88 backdrop-blur-md border-b border-[#262B36]/80">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onTabChange('tablas')}
            className="flex items-center gap-2.5 text-left"
          >
            <OdiseaEmblem className="w-8 h-8 shrink-0" />
            <div>
              <span className="font-epic text-base font-bold tracking-[0.12em] text-[#F4F4F2] block leading-none">
                LA ODISEA
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#C9A45C] block mt-0.5">
                Temporada {state?.season.year ?? 2026}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstall}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1E3A5F]/60 border border-[#3B82F6]/40 text-[11px] font-semibold text-[#F4F4F2] hover:bg-[#1E3A5F] transition-colors"
                title="Instalar en la pantalla de inicio"
              >
                <Download className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span className="hidden xs:inline">Instalar</span>
              </button>
            )}

            {isAdminUnlocked && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#C9A45C]/15 border border-[#C9A45C]/40 text-[10px] font-semibold text-[#D4AF37]">
                <ShieldCheck className="w-3 h-3" />
                Admin
              </span>
            )}

            {currentPlayer ? (
              <button
                type="button"
                onClick={() => onOpenProfile(currentPlayer.id)}
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[#171A21] border border-[#262B36] hover:border-[#C9A45C]/50 transition-colors"
                title="Ver mi perfil y estadísticas"
              >
                <span className="w-6 h-6 rounded-full bg-[#C9A45C]/20 border border-[#C9A45C]/50 text-[10px] font-bold text-[#F4F4F2] flex items-center justify-center">
                  {currentPlayer.initials}
                </span>
                <span className="text-xs font-medium text-[#F4F4F2] max-w-[76px] truncate">
                  {currentPlayer.nickname}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={logout}
                className="px-2.5 py-1.5 rounded-full bg-[#C9A45C]/15 border border-[#C9A45C]/45 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#C9A45C]/25 transition-colors"
              >
                Ingresar
              </button>
            )}

            {currentPlayer && (
              <button
                type="button"
                onClick={logout}
                aria-label="Cambiar de perfil"
                title="Cambiar de perfil"
                className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#F4F4F2] hover:bg-[#171A21] transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 w-full max-w-xl mx-auto px-4 pt-4 pb-28">{children}</main>

      {/* Toast flotante */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm pointer-events-none animate-fade-up">
          <div
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold text-center border shadow-2xl backdrop-blur-md ${
              toast.tone === 'error'
                ? 'bg-[#2A1516]/95 border-[#C2413B]/60 text-[#FCA5A5]'
                : toast.tone === 'info'
                  ? 'bg-[#171A21]/95 border-[#3B82F6]/45 text-[#E5E7EB]'
                  : 'bg-[#1A1812]/95 border-[#D4AF37]/55 text-[#F5DFA0]'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      {/* Navegación inferior fija mobile-first (Bottom Tab Bar) */}
      <nav
        aria-label="Navegación principal"
        className="fixed bottom-0 inset-x-0 z-40 bg-[#0E1014]/94 backdrop-blur-lg border-t border-[#262B36] pb-safe"
      >
        <div className="max-w-xl mx-auto px-2 h-16 grid grid-cols-5 items-center">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            if (item.accent) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className="flex flex-col items-center justify-center gap-0.5 group"
                >
                  <span
                    className={`w-10 h-8 rounded-full flex items-center justify-center transition-all duration-150 ${
                      active
                        ? 'bg-[#D4AF37] text-[#0E1014] shadow-[0_0_18px_rgba(212,175,55,0.45)] scale-105'
                        : 'bg-[#C9A45C]/18 border border-[#C9A45C]/55 text-[#D4AF37] group-hover:bg-[#C9A45C]/30'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span
                    className={`text-[10px] font-semibold tracking-wide ${
                      active ? 'text-[#D4AF37]' : 'text-[#C9A45C]'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1 rounded-xl transition-colors ${
                  active ? 'text-[#D4AF37]' : 'text-[#9CA3AF] hover:text-[#F4F4F2]'
                }`}
              >
                <span className="relative">
                  {item.icon}
                  {active && (
                    <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#D4AF37]" />
                  )}
                </span>
                <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
