import React, { useState } from 'react';
import { Smartphone } from 'lucide-react';
import { ProfileGate } from './components/auth/ProfileGate';
import { ClanProfileModal } from './components/clans/ClanProfileModal';
import { FeedView } from './components/feed/FeedView';
import { OdiseaEmblem } from './components/icons/OdiseaIcons';
import { AppShell } from './components/layout/AppShell';
import { LogActivityView } from './components/log/LogActivityView';
import { MonthlyView } from './components/monthly/MonthlyView';
import { PlayerProfileModal } from './components/profile/PlayerProfileModal';
import { AdminModal } from './components/rules/RulesAdminView';
import { RulesModal } from './components/rules/RulesModal';
import { StandingsView } from './components/standings/StandingsView';
import { StatsView } from './components/stats/StatsView';
import { OdiseaProvider, useOdisea } from './context/OdiseaContext';
import type { ActiveTab } from './types/odisea';

const OdiseaWorkspace: React.FC = () => {
  const { loading, currentPlayer, guestMode, logout } = useOdisea();
  const [activeTab, setActiveTab] = useState<ActiveTab>('tablas');
  const [profilePlayerId, setProfilePlayerId] = useState<string | null>(null);
  const [profileClanId, setProfileClanId] = useState<string | null>(null);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3">
        <OdiseaEmblem className="w-12 h-12 animate-pulse-soft" />
        <p className="font-epic text-xs tracking-[0.22em] text-[#C9A45C]">
          CARGANDO LA ODISEA...
        </p>
      </div>
    );
  }

  // Pantalla inicial sin fricción: elegir perfil + PIN de 4 dígitos
  if (!currentPlayer && !guestMode) {
    return <ProfileGate />;
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        onOpenProfile={(id) => setProfilePlayerId(id)}
        onOpenRules={() => setRulesModalOpen(true)}
        onOpenAdmin={() => setAdminModalOpen(true)}
      >
        {activeTab === 'tablas' && (
          <StandingsView
            onSelectPlayer={(id) => setProfilePlayerId(id)}
            onSelectClan={(teamId) => setProfileClanId(teamId)}
            onGoToMonthly={() => setActiveTab('meses')}
          />
        )}

        {activeTab === 'meses' && (
          <MonthlyView
            onSelectPlayer={(id) => setProfilePlayerId(id)}
            onGoToAdmin={() => setAdminModalOpen(true)}
          />
        )}

        {activeTab === 'cargar' && (
          <LogActivityView
            onDone={() => setActiveTab('feed')}
            onRequestLogin={logout}
          />
        )}

        {activeTab === 'feed' && (
          <FeedView onSelectPlayer={(id) => setProfilePlayerId(id)} />
        )}

        {activeTab === 'stats' && (
          <StatsView onSelectPlayer={(id) => setProfilePlayerId(id)} />
        )}
      </AppShell>

      <PlayerProfileModal
        playerId={profilePlayerId}
        onClose={() => setProfilePlayerId(null)}
      />

      <ClanProfileModal
        teamId={profileClanId}
        onClose={() => setProfileClanId(null)}
        onSelectPlayer={(id) => setProfilePlayerId(id)}
      />

      <RulesModal open={rulesModalOpen} onClose={() => setRulesModalOpen(false)} />

      <AdminModal
        open={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        onGoToMonthly={() => setActiveTab('meses')}
      />
    </>
  );
};

export const App: React.FC = () => (
  <OdiseaProvider>
    <OdiseaWorkspace />
    {/* Respaldo para iPhone/iOS (que ignora el bloqueo de rotación de PWA) */}
    <div
      className="mobile-landscape-guard fixed inset-0 z-[100] bg-[#0E1014] flex-col items-center justify-center gap-4 px-6 text-center"
      role="alert"
    >
      <div className="flex items-center gap-3">
        <OdiseaEmblem className="w-12 h-12" />
        <Smartphone className="w-9 h-9 text-[#D4AF37]" />
      </div>
      <div>
        <p className="font-epic text-base font-bold tracking-[0.12em] text-[#F4F4F2]">
          GIRÁ EL CELULAR A VERTICAL
        </p>
        <p className="text-xs text-[#9CA3AF] mt-1 max-w-xs mx-auto">
          LA ODISEA está diseñada para usarse únicamente en modo vertical.
        </p>
      </div>
    </div>
  </OdiseaProvider>
);

export default App;
