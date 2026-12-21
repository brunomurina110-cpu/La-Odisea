import React, { useEffect, useState } from 'react';
import {
  Activity as ActivityFeedIcon,
  BarChart3,
  Bell,
  BellRing,
  CalendarRange,
  CheckCheck,
  Download,
  LogOut,
  Plus,
  RefreshCw,
  ScrollText,
  Send,
  ShieldCheck,
  Trophy,
  User,
  X,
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
  onOpenRules: () => void;
  onOpenAdmin: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onTabChange,
  onOpenProfile,
  onOpenRules,
  onOpenAdmin,
  children,
}) => {
  const {
    currentPlayer,
    isAdminUnlocked,
    logout,
    toast,
    notifications,
    unreadNotificationsCount,
    notificationPermission,
    pushStatus,
    pushStatusDetail,
    enableBrowserNotifications,
    sendDeviceTestPush,
    markAllNotificationsRead,
  } = useOdisea();

  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const isBrunoAdmin = Boolean(
    currentPlayer?.is_admin || currentPlayer?.nickname.toLowerCase() === 'bruno'
  );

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
    { id: 'meses', label: 'Meses', icon: <CalendarRange className="w-5 h-5" /> },
    { id: 'cargar', label: 'Cargar', icon: <Plus className="w-5 h-5 stroke-[2.5]" />, accent: true },
    { id: 'feed', label: 'Feed', icon: <ActivityFeedIcon className="w-5 h-5" /> },
    { id: 'stats', label: 'Stats', icon: <BarChart3 className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Header superior con padding seguro para notch / status bar iOS */}
      <header className="sticky top-0 z-30 pt-safe bg-[#0E1014]/92 backdrop-blur-md border-b border-[#262B36]/80">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-2 relative">
          <button
            type="button"
            onClick={() => onTabChange('tablas')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <OdiseaEmblem className="w-8 h-8 shrink-0" />
            <div className="min-w-0">
              <span className="font-epic text-base font-bold tracking-[0.12em] text-[#F4F4F2] block leading-none truncate">
                LA ODISEA
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#C9A45C] block mt-0.5">
                Temporada 2027
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstall}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#1E3A5F]/60 border border-[#3B82F6]/40 text-[11px] font-semibold text-[#F4F4F2] hover:bg-[#1E3A5F] transition-colors"
                title="Instalar en la pantalla de inicio"
              >
                <Download className="w-3.5 h-3.5 text-[#3B82F6]" />
              </button>
            )}

            {/* Campana de notificaciones push */}
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setUserMenuOpen(false);
              }}
              aria-label="Notificaciones"
              title="Notificaciones de nuevas cargas"
              className="relative p-2 rounded-xl bg-[#171A21] border border-[#262B36] hover:border-[#C9A45C]/50 text-[#9CA3AF] hover:text-[#F4F4F2] transition-colors"
            >
              {pushStatus === 'ready' ? (
                <BellRing className="w-4 h-4 text-[#C9A45C]" />
              ) : (
                <Bell className="w-4 h-4" />
              )}
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#D4AF37] text-[#0E1014] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            {/* Botón de Reglas al lado del usuario */}
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setUserMenuOpen(false);
                onOpenRules();
              }}
              aria-label="Ver reglamento"
              title="Reglamento oficial"
              className="p-2 rounded-xl bg-[#171A21] border border-[#262B36] hover:border-[#C9A45C]/50 text-[#C9A45C] hover:text-[#F5DFA0] transition-colors"
            >
              <ScrollText className="w-4 h-4" />
            </button>

            {/* Pill de usuario (para Bruno abre menú rápido con Panel Admin + Mi Perfil) */}
            {currentPlayer ? (
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  if (isBrunoAdmin) {
                    setUserMenuOpen((prev) => !prev);
                  } else {
                    onOpenProfile(currentPlayer.id);
                  }
                }}
                className={`inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-[#171A21] border transition-colors ${
                  isAdminUnlocked
                    ? 'border-[#D4AF37]/70'
                    : 'border-[#262B36] hover:border-[#C9A45C]/50'
                }`}
                title={isBrunoAdmin ? 'Perfil y Panel de Admin' : 'Ver mi perfil y cambiar mi PIN'}
              >
                <span className="w-6 h-6 rounded-full bg-[#C9A45C]/20 border border-[#C9A45C]/50 text-[10px] font-bold text-[#F4F4F2] flex items-center justify-center">
                  {currentPlayer.initials}
                </span>
                <span className="text-xs font-medium text-[#F4F4F2] max-w-[68px] truncate">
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

            {currentPlayer && !isBrunoAdmin && (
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

          {/* Menú desplegable de Bruno (en el pill de usuario: Panel Admin + Mi Perfil + Salir) */}
          {userMenuOpen && currentPlayer && isBrunoAdmin && (
            <div className="absolute right-4 top-full mt-1.5 w-52 rounded-2xl bg-[#171A21] border border-[#262B36] shadow-2xl p-1.5 z-50 animate-fade-up">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false);
                  onOpenAdmin();
                }}
                className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-bold text-[#F5DFA0] hover:bg-[#D4AF37]/15 flex items-center gap-2.5 transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                Panel de Admin
              </button>
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false);
                  onOpenProfile(currentPlayer.id);
                }}
                className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-[#F4F4F2] hover:bg-[#0E1014]/70 flex items-center gap-2.5 transition-colors"
              >
                <User className="w-4 h-4 text-[#9CA3AF]" />
                Mi Perfil y PIN
              </button>
              <div className="my-1 border-t border-[#262B36]" />
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false);
                  logout();
                }}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-[#9CA3AF] hover:text-[#FCA5A5] hover:bg-[#0E1014]/70 flex items-center gap-2.5 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Cambiar de usuario
              </button>
            </div>
          )}

          {/* Panel desplegable de Notificaciones + diagnóstico y prueba de push */}
          {notifOpen && (
            <div className="absolute right-4 top-full mt-1.5 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-[#171A21] border border-[#262B36] shadow-2xl p-3.5 space-y-3 z-50 animate-fade-up">
              <div className="flex items-center justify-between gap-2">
                <span className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#D4AF37]">
                  Notificaciones Push
                </span>
                <div className="flex items-center gap-2">
                  {unreadNotificationsCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] text-[#9CA3AF] hover:text-[#F4F4F2] inline-flex items-center gap-1"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Leídas
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Cerrar notificaciones"
                    className="p-1 rounded-lg text-[#9CA3AF] hover:text-[#F4F4F2]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Estado real de suscripción Push del celular */}
              {notificationPermission === 'default' && (
                <button
                  type="button"
                  onClick={() => void enableBrowserNotifications(false)}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#D4AF37] hover:bg-[#E2BE4C] text-[#0E1014] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  Activar avisos en este celular
                </button>
              )}

              {notificationPermission === 'granted' && (
                <div className="rounded-xl bg-[#0E1014] border border-[#262B36] p-2.5 space-y-2">
                  <p
                    className={`text-[11px] font-medium ${
                      pushStatus === 'ready'
                        ? 'text-emerald-400'
                        : pushStatus === 'error'
                          ? 'text-[#FCA5A5]'
                          : 'text-amber-300'
                    }`}
                  >
                    {pushStatus === 'ready'
                      ? 'Celular vinculado a Push en segundo plano ✓'
                      : pushStatusDetail || 'Falta vincular este celular para push en segundo plano.'}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void enableBrowserNotifications(true)}
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#171A21] border border-[#262B36] hover:border-[#C9A45C] text-[11px] font-semibold text-[#F4F4F2] inline-flex items-center justify-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3 text-[#C9A45C]" />
                      Re-vincular
                    </button>
                    <button
                      type="button"
                      onClick={() => void sendDeviceTestPush()}
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#D4AF37]/16 border border-[#D4AF37]/45 text-[11px] font-semibold text-[#F5DFA0] inline-flex items-center justify-center gap-1"
                    >
                      <Send className="w-3 h-3" />
                      Probar push
                    </button>
                  </div>
                </div>
              )}

              {notificationPermission === 'denied' && (
                <p className="text-[11px] text-[#FCA5A5]">
                  Notificaciones bloqueadas en el celular. Habilitalas desde Ajustes / Safari /
                  Chrome para este sitio.
                </p>
              )}

              {notificationPermission === 'unsupported' && (
                <p className="text-[11px] text-amber-300">
                  En iPhone primero tocá Compartir → «Agregar a pantalla de inicio» y abrí LA
                  ODISEA desde ese ícono para activar notificaciones.
                </p>
              )}

              {notifications.length === 0 ? (
                <p className="text-xs text-[#9CA3AF] py-2 text-center">
                  Sin avisos nuevos en esta sesión.
                </p>
              ) : (
                <div className="max-h-56 overflow-y-auto divide-y divide-[#262B36]">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markAllNotificationsRead();
                        setNotifOpen(false);
                        onTabChange('feed');
                      }}
                      className="w-full py-2.5 text-left hover:bg-[#0E1014]/60 px-2 rounded-lg transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F4F4F2] truncate">
                          {n.playerName} cargó una actividad
                        </p>
                        <p className="text-[11px] text-[#9CA3AF] truncate">{n.summary}</p>
                      </div>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-[#D4AF37] shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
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
