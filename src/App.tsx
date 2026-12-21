import React, { useState } from 'react';
import { ProfileGate } from './components/auth/ProfileGate';
import { FeedView } from './components/feed/FeedView';
import { OdiseaEmblem } from './components/icons/OdiseaIcons';
import { AppShell } from './components/layout/AppShell';
import { LogActivityView } from './components/log/LogActivityView';
import { MonthlyView } from './components/monthly/MonthlyView';
import { PlayerProfileModal } from './components/profile/PlayerProfileModal';
import { RulesAdminView } from './components/rules/RulesAdminView';
import { StandingsView } from './components/standings/StandingsView';
import { OdiseaProvider, useOdisea } from './context/OdiseaContext';
import type { ActiveTab, Activity } from './types/odisea';

const OdiseaWorkspace: React.FC = () => {
  const { loading, currentPlayer, guestMode, logout } = useOdisea();
  const [activeTab, setActiveTab] = useState<ActiveTab>('tablas');
  const [rulesInitialSection, setRulesInitialSection] = useState<'reglamento' | 'admin'>(
    'reglamento'
  );
  const [profilePlayerId, setProfilePlayerId] = useState<string | null>(null);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);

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

  const handleTabChange = (tab: ActiveTab) => {
    if (tab !== 'cargar') {
      setEditingActivity(null);
    }
    if (tab === 'reglas') {
      setRulesInitialSection('reglamento');
    }
    setActiveTab(tab);
  };

  const handleEditActivity = (activity: Activity) => {
    setEditingActivity(activity);
    setActiveTab('cargar');
  };

  const handleGoToAdmin = () => {
    setRulesInitialSection('admin');
    setActiveTab('reglas');
  };

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onOpenProfile={(id) => setProfilePlayerId(id)}
      >
        {activeTab === 'tablas' && (
          <StandingsView
            onSelectPlayer={(id) => setProfilePlayerId(id)}
            onGoToMonthly={() => setActiveTab('meses')}
          />
        )}

        {activeTab === 'cargar' && (
          <LogActivityView
            editingActivity={editingActivity}
            onDone={() => {
              setEditingActivity(null);
              setActiveTab(editingActivity ? 'feed' : 'tablas');
            }}
            onRequestLogin={logout}
          />
        )}

        {activeTab === 'meses' && (
          <MonthlyView
            onSelectPlayer={(id) => setProfilePlayerId(id)}
            onGoToAdmin={handleGoToAdmin}
          />
        )}

        {activeTab === 'feed' && (
          <FeedView
            onSelectPlayer={(id) => setProfilePlayerId(id)}
            onEditActivity={handleEditActivity}
          />
        )}

        {activeTab === 'reglas' && (
          <RulesAdminView
            key={rulesInitialSection}
            initialSection={rulesInitialSection}
            onGoToMonthly={() => setActiveTab('meses')}
          />
        )}
      </AppShell>

      <PlayerProfileModal
        playerId={profilePlayerId}
        onClose={() => setProfilePlayerId(null)}
      />
    </>
  );
};

export const App: React.FC = () => (
  <OdiseaProvider>
    <OdiseaWorkspace />
  </OdiseaProvider>
);

export default App;
