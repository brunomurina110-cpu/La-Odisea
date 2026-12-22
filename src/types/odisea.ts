export type ActivityType = 'gym' | 'entreno' | 'correr' | 'bici' | 'desafio';

export type ChallengeStatus = 'completed' | 'failed';

export interface Team {
  id: string;
  name: string;
  color_accent: string;
  /** Banner horizontal opcional del clan (editable solo por sus integrantes) */
  banner_url?: string | null;
}

export interface Player {
  id: string;
  name: string;
  nickname: string;
  initials: string;
  pin_hash: string;
  /** ID del equipo en Constructores, o null si compite solo en la General (ej. Ranieri) */
  team_id: string | null;
  avatar_url: string | null;
  is_admin: boolean;
  /** ID de la subcarpeta personal dentro de la carpeta "La Odisea" en Google Drive */
  drive_folder_id: string | null;
}

export interface Activity {
  id: string;
  player_id: string;
  type: ActivityType;
  distance_km: number | null;
  challenge_status: ChallengeStatus | null;
  points: number;
  /** Formato ISO corto YYYY-MM-DD (restringido a Ene–Nov) */
  date: string;
  notes: string;
  /** URL directa de la imagen (Google Drive imageUrl o data URL en modo local) */
  proof_url: string | null;
  /** ID del archivo en Google Drive (cuando se sube a Drive) */
  drive_file_id?: string | null;
  /** Link para abrir el archivo en Google Drive */
  drive_view_url?: string | null;
  created_at: string;
}

export interface ActivityReaction {
  id: string;
  activity_id: string;
  player_id: string;
  emoji: string;
  created_at: string;
}

export interface MonthlyBonus {
  id: string;
  /** 1 = Enero ... 11 = Noviembre */
  month: number;
  year: number;
  player_id: string;
  points: 10;
  awarded_at: string;
}

export interface SeasonConfig {
  year: number;
  /**
   * Fecha de referencia YYYY-MM-DD. Si es null, usa el reloj local.
   */
  reference_date: string | null;
  admin_pin_hash: string;
  /** ID de la carpeta raíz de Google Drive ("La Odisea") */
  drive_root_folder_id: string;
  /** URL del Web App de Google Apps Script que sube fotos a Drive sin OAuth por usuario */
  drive_upload_url: string | null;
}

export interface OdiseaState {
  teams: Team[];
  players: Player[];
  activities: Activity[];
  reactions: ActivityReaction[];
  monthly_bonuses: MonthlyBonus[];
  season: SeasonConfig;
}

export type PaceStatus = 'ahead' | 'on_track' | 'behind';

export type IndividualZone = 'gold' | 'silver' | 'asado' | 'neutral';
export type ConstructorZone = 'gold' | 'asado_after' | 'neutral';

export interface IndividualStanding {
  player: Player;
  team: Team | null;
  rank: number;
  activityPoints: number;
  bonusPoints: number;
  totalPoints: number;
  monthlyWins: number;
  activitiesCount: number;
  goalTarget: number;
  goalProgressPct: number;
  expectedPoints: number;
  paceDiff: number;
  paceStatus: PaceStatus;
  projectedAnnual: number;
  isTied: boolean;
  tiedWithIds: string[];
  zone: IndividualZone;
}

export interface ConstructorStanding {
  team: Team;
  members: IndividualStanding[];
  rank: number;
  totalPoints: number;
  activityPoints: number;
  bonusPoints: number;
  isTied: boolean;
  tiedWithIds: string[];
  zone: ConstructorZone;
}

export interface MonthlyStanding {
  player: Player;
  team: Team | null;
  rank: number;
  monthlyPoints: number;
  activitiesCount: number;
  isTied: boolean;
  tiedWithIds: string[];
  hasWonBonus: boolean;
}

export interface SeasonProgress {
  seasonYear: number;
  referenceDate: string;
  totalSeasonDays: number;
  elapsedDays: number;
  daysRemaining: number;
  expectedPointsToDate: number;
  currentMonth: number;
  seasonCompleted: boolean;
  isDecemberNow: boolean;
  progressPct: number;
}

export interface ActivityPointCalculation {
  points: number;
  meetsMinimum: boolean;
  tierLabel: string;
  warning: string | null;
}

export interface PlayerMonthlyEvolution {
  month: number;
  shortLabel: string;
  activityPoints: number;
  bonusPoints: number;
  cumulativePoints: number;
  wonMonth: boolean;
}

export interface PlayerProfileStats {
  standing: IndividualStanding;
  monthlyEvolution: PlayerMonthlyEvolution[];
  breakdownByType: Record<ActivityType, { count: number; points: number }>;
  totalRunningKm: number;
  totalCyclingKm: number;
  longestRunKm: number;
  longestRideKm: number;
  challengesCompleted: number;
  challengesFailed: number;
  monthlyBonusWins: MonthlyBonus[];
  recentActivities: Activity[];
}

export interface ClanProfileStats {
  standing: ConstructorStanding;
  goalTarget: number;
  goalProgressPct: number;
  expectedPoints: number;
  paceDiff: number;
  paceStatus: PaceStatus;
  projectedAnnual: number;
  monthlyEvolution: PlayerMonthlyEvolution[];
  breakdownByType: Record<ActivityType, { count: number; points: number }>;
  totalRunningKm: number;
  totalCyclingKm: number;
  longestRunKm: number;
  longestRideKm: number;
  monthlyWinsCount: number;
  recentActivities: Activity[];
}

export type ActiveTab = 'tablas' | 'meses' | 'cargar' | 'feed' | 'stats';
