import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ACTIVITY_META,
  computeConstructorStandings,
  computeIndividualStandings,
  computeMonthlyStandings,
  getSeasonProgress,
} from '../engine/scoring';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendLocalPushNotification,
  subscribeDeviceToWebPush,
  type NotificationPermissionState,
} from '../services/notifications';
import { createRepository, type PersistenceBackend } from '../services/repository';
import type {
  Activity,
  ConstructorStanding,
  IndividualStanding,
  MonthlyBonus,
  MonthlyStanding,
  OdiseaState,
  Player,
  SeasonConfig,
  SeasonProgress,
  Team,
} from '../types/odisea';
import { verifyPin } from '../utils/pin';

const SESSION_PLAYER_KEY = 'la_odisea_session_player_v1';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'gold' | 'error' | 'info';
}

export interface ActivityNotification {
  id: string;
  playerId: string;
  playerName: string;
  summary: string;
  points: number;
  createdAt: string;
  read: boolean;
}

interface OdiseaContextValue {
  state: OdiseaState | null;
  loading: boolean;
  backend: PersistenceBackend;
  currentPlayer: Player | null;
  guestMode: boolean;
  isAdminUnlocked: boolean;
  seasonProgress: SeasonProgress | null;
  individualStandings: IndividualStanding[];
  constructorStandings: ConstructorStanding[];
  currentMonthStandings: MonthlyStanding[];
  toast: ToastMessage | null;
  notifications: ActivityNotification[];
  unreadNotificationsCount: number;
  notificationPermission: NotificationPermissionState;
  enableBrowserNotifications: () => Promise<void>;
  markAllNotificationsRead: () => void;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  loginPlayer: (playerId: string, pin: string) => boolean;
  enterAsGuest: () => void;
  logout: () => void;
  unlockAdmin: (pin: string) => boolean;
  lockAdmin: () => void;
  addActivity: (activity: Omit<Activity, 'id' | 'created_at'>) => Promise<void>;
  updateActivity: (activity: Activity) => Promise<void>;
  deleteActivity: (activityId: string) => Promise<void>;
  awardMonthlyBonus: (month: number, playerId: string) => Promise<void>;
  revokeMonthlyBonus: (month: number) => Promise<void>;
  updatePlayer: (player: Player) => Promise<void>;
  updateTeam: (team: Team) => Promise<void>;
  updateSeasonConfig: (season: SeasonConfig) => Promise<void>;
  resetToDemo: () => Promise<void>;
}

const OdiseaContext = createContext<OdiseaContextValue | null>(null);

export const OdiseaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const repository = useMemo(() => createRepository(), []);
  const [state, setState] = useState<OdiseaState | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(SESSION_PLAYER_KEY);
    } catch {
      return null;
    }
  });
  const [guestMode, setGuestMode] = useState(false);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [notifications, setNotifications] = useState<ActivityNotification[]>([]);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>(() => getNotificationPermission());

  const stateRef = useRef<OdiseaState | null>(null);
  const currentPlayerIdRef = useRef<string | null>(currentPlayerId);
  const notifiedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    currentPlayerIdRef.current = currentPlayerId;
  }, [currentPlayerId]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'gold') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToast({ id, text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const reloadState = useCallback(async () => {
    const loaded = await repository.loadState();
    setState(loaded);
    setLoading(false);
  }, [repository]);

  const handleIncomingActivity = useCallback(
    (activity: Activity) => {
      if (notifiedIdsRef.current.has(activity.id)) return;
      notifiedIdsRef.current.add(activity.id);

      // No auto-notificarse la propia carga (ya ve el toast de confirmación)
      if (currentPlayerIdRef.current && activity.player_id === currentPlayerIdRef.current) {
        return;
      }

      const players = stateRef.current?.players ?? [];
      const author = players.find((p) => p.id === activity.player_id);
      const authorName = author?.nickname ?? 'Un participante';
      const label = ACTIVITY_META[activity.type]?.label ?? activity.type;
      const kmPart = activity.distance_km ? ` · ${activity.distance_km} km` : '';
      const ptsPart = activity.points >= 0 ? `+${activity.points} pts` : `${activity.points} pts`;
      const summary = `${label}${kmPart} (${ptsPart})`;

      const item: ActivityNotification = {
        id: activity.id,
        playerId: activity.player_id,
        playerName: authorName,
        summary,
        points: activity.points,
        createdAt: activity.created_at || new Date().toISOString(),
        read: false,
      };

      setNotifications((prev) => [item, ...prev].slice(0, 20));
      showToast(`🔔 ${authorName} cargó ${summary}`, 'gold');

      void sendLocalPushNotification({
        title: `LA ODISEA · ${authorName} (${ptsPart})`,
        body: `${label}${kmPart} · Abrí el Feed para ver la foto`,
        tag: activity.id,
      });
    },
    [showToast]
  );

  useEffect(() => {
    void reloadState();
    const unsubscribe = repository.subscribe(
      () => {
        void reloadState();
      },
      (insertedActivity) => {
        handleIncomingActivity(insertedActivity);
      }
    );
    return unsubscribe;
  }, [reloadState, repository, handleIncomingActivity]);

  const syncDevicePushSubscription = useCallback(
    async (playerId: string) => {
      const sub = await subscribeDeviceToWebPush(playerId);
      if (sub) {
        try {
          await repository.savePushSubscription(sub);
        } catch {
          // Silencioso si push_subscriptions aún no fue creada en Supabase
        }
      }
    },
    [repository]
  );

  // Si el jugador ya tenía permiso concedido, mantener su dispositivo vinculado en Supabase
  useEffect(() => {
    if (currentPlayerId && notificationPermission === 'granted') {
      void syncDevicePushSubscription(currentPlayerId);
    }
  }, [currentPlayerId, notificationPermission, syncDevicePushSubscription]);

  const enableBrowserNotifications = useCallback(async () => {
    const perm = await requestNotificationPermission();
    setNotificationPermission(perm);
    if (perm === 'granted') {
      if (currentPlayerIdRef.current) {
        await syncDevicePushSubscription(currentPlayerIdRef.current);
      }
      showToast('Notificaciones push activadas en este dispositivo', 'gold');
    } else if (perm === 'denied') {
      showToast('Notificaciones bloqueadas en el navegador', 'error');
    } else {
      showToast('Este navegador no admite notificaciones nativas', 'info');
    }
  }, [showToast, syncDevicePushSubscription]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const currentPlayer = useMemo(() => {
    if (!state || !currentPlayerId) return null;
    return state.players.find((p) => p.id === currentPlayerId) ?? null;
  }, [state, currentPlayerId]);

  const seasonProgress = useMemo(() => {
    if (!state) return null;
    return getSeasonProgress(state.season.year, state.season.reference_date);
  }, [state]);

  const individualStandings = useMemo(() => {
    if (!state) return [];
    return computeIndividualStandings(
      state.players,
      state.teams,
      state.activities,
      state.monthly_bonuses,
      state.season.year,
      state.season.reference_date
    );
  }, [state]);

  const constructorStandings = useMemo(() => {
    if (!state) return [];
    return computeConstructorStandings(individualStandings, state.teams);
  }, [individualStandings, state]);

  const currentMonthStandings = useMemo(() => {
    if (!state || !seasonProgress) return [];
    return computeMonthlyStandings(
      state.players,
      state.teams,
      state.activities,
      state.monthly_bonuses,
      seasonProgress.currentMonth,
      state.season.year
    );
  }, [state, seasonProgress]);

  const loginPlayer = useCallback(
    (playerId: string, pin: string): boolean => {
      if (!state) return false;
      const player = state.players.find((p) => p.id === playerId);
      if (!player) return false;
      if (!verifyPin(pin, player.pin_hash)) return false;

      setCurrentPlayerId(player.id);
      setGuestMode(false);
      try {
        window.localStorage.setItem(SESSION_PLAYER_KEY, player.id);
      } catch {
        // ignore
      }
      showToast(`Bienvenido a La Odisea, ${player.nickname}`, 'gold');
      return true;
    },
    [state, showToast]
  );

  const enterAsGuest = useCallback(() => {
    setGuestMode(true);
    setCurrentPlayerId(null);
  }, []);

  const logout = useCallback(() => {
    setCurrentPlayerId(null);
    setGuestMode(false);
    setIsAdminUnlocked(false);
    try {
      window.localStorage.removeItem(SESSION_PLAYER_KEY);
    } catch {
      // ignore
    }
  }, []);

  const unlockAdmin = useCallback(
    (pin: string): boolean => {
      if (!state || !currentPlayer) return false;
      const isBruno =
        currentPlayer.is_admin || currentPlayer.nickname.toLowerCase() === 'bruno';
      if (!isBruno) return false;
      if (!verifyPin(pin, state.season.admin_pin_hash)) return false;
      setIsAdminUnlocked(true);
      showToast('Panel de Administrador desbloqueado', 'gold');
      return true;
    },
    [state, currentPlayer, showToast]
  );

  const lockAdmin = useCallback(() => {
    setIsAdminUnlocked(false);
    showToast('Modo Administrador cerrado', 'info');
  }, [showToast]);

  const addActivity = useCallback(
    async (draft: Omit<Activity, 'id' | 'created_at'>) => {
      const activity: Activity = {
        ...draft,
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        created_at: new Date().toISOString(),
      };
      notifiedIdsRef.current.add(activity.id);
      await repository.addActivity(activity);
      // Dispara Web Push en segundo plano para los demás jugadores (no bloqueante)
      void repository.triggerActivityPush(activity);
      setState((prev) =>
        prev ? { ...prev, activities: [activity, ...prev.activities] } : prev
      );
      const ptsLabel = activity.points >= 0 ? `+${activity.points} pts` : `${activity.points} pts`;
      showToast(`Actividad registrada (${ptsLabel})`, activity.points < 0 ? 'error' : 'gold');
    },
    [repository, showToast]
  );

  const updateActivity = useCallback(
    async (activity: Activity) => {
      await repository.updateActivity(activity);
      setState((prev) =>
        prev
          ? {
              ...prev,
              activities: prev.activities.map((a) => (a.id === activity.id ? activity : a)),
            }
          : prev
      );
      showToast('Actividad actualizada', 'gold');
    },
    [repository, showToast]
  );

  const deleteActivity = useCallback(
    async (activityId: string) => {
      await repository.deleteActivity(activityId);
      setState((prev) =>
        prev
          ? {
              ...prev,
              activities: prev.activities.filter((a) => a.id !== activityId),
            }
          : prev
      );
      showToast('Registro eliminado', 'info');
    },
    [repository, showToast]
  );

  const awardMonthlyBonus = useCallback(
    async (month: number, playerId: string) => {
      if (!state) return;
      const bonus: MonthlyBonus = {
        id: `bonus-${state.season.year}-${String(month).padStart(2, '0')}`,
        month,
        year: state.season.year,
        player_id: playerId,
        points: 10,
        awarded_at: new Date().toISOString(),
      };
      await repository.upsertMonthlyBonus(bonus);
      setState((prev) => {
        if (!prev) return prev;
        const without = prev.monthly_bonuses.filter(
          (b) => !(b.month === month && b.year === prev.season.year)
        );
        return {
          ...prev,
          monthly_bonuses: [...without, bonus].sort((a, b) => a.month - b.month),
        };
      });
      const winner = state.players.find((p) => p.id === playerId);
      showToast(`Bonus +10 pts otorgado a ${winner?.nickname ?? 'ganador'}`, 'gold');
    },
    [repository, state, showToast]
  );

  const revokeMonthlyBonus = useCallback(
    async (month: number) => {
      if (!state) return;
      await repository.deleteMonthlyBonus(month, state.season.year);
      setState((prev) =>
        prev
          ? {
              ...prev,
              monthly_bonuses: prev.monthly_bonuses.filter(
                (b) => !(b.month === month && b.year === prev.season.year)
              ),
            }
          : prev
      );
      showToast('Cierre mensual reabierto', 'info');
    },
    [repository, state, showToast]
  );

  const updatePlayer = useCallback(
    async (player: Player) => {
      await repository.updatePlayer(player);
      setState((prev) =>
        prev
          ? { ...prev, players: prev.players.map((p) => (p.id === player.id ? player : p)) }
          : prev
      );
      showToast(`Perfil de ${player.nickname} actualizado`, 'gold');
    },
    [repository, showToast]
  );

  const updateTeam = useCallback(
    async (team: Team) => {
      await repository.updateTeam(team);
      setState((prev) =>
        prev ? { ...prev, teams: prev.teams.map((t) => (t.id === team.id ? team : t)) } : prev
      );
      showToast(`Equipo "${team.name}" actualizado`, 'gold');
    },
    [repository, showToast]
  );

  const updateSeasonConfig = useCallback(
    async (season: SeasonConfig) => {
      await repository.updateSeasonConfig(season);
      setState((prev) => (prev ? { ...prev, season } : prev));
      showToast('Configuración de temporada guardada', 'gold');
    },
    [repository, showToast]
  );

  const resetToDemo = useCallback(async () => {
    const fresh = await repository.resetToDemo();
    setState(fresh);
    showToast('Datos de prueba restaurados', 'info');
  }, [repository, showToast]);

  const value: OdiseaContextValue = {
    state,
    loading,
    backend: repository.backend,
    currentPlayer,
    guestMode,
    isAdminUnlocked,
    seasonProgress,
    individualStandings,
    constructorStandings,
    currentMonthStandings,
    toast,
    notifications,
    unreadNotificationsCount,
    notificationPermission,
    enableBrowserNotifications,
    markAllNotificationsRead,
    showToast,
    loginPlayer,
    enterAsGuest,
    logout,
    unlockAdmin,
    lockAdmin,
    addActivity,
    updateActivity,
    deleteActivity,
    awardMonthlyBonus,
    revokeMonthlyBonus,
    updatePlayer,
    updateTeam,
    updateSeasonConfig,
    resetToDemo,
  };

  return <OdiseaContext.Provider value={value}>{children}</OdiseaContext.Provider>;
};

export function useOdisea(): OdiseaContextValue {
  const ctx = useContext(OdiseaContext);
  if (!ctx) {
    throw new Error('useOdisea debe utilizarse dentro de OdiseaProvider');
  }
  return ctx;
}
