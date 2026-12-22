import { DRIVE_ROOT_FOLDER_ID, KNOWN_DRIVE_SUBFOLDERS } from '../config/driveFolders';
import { calculateActivityPoints } from '../engine/scoring';
import type {
  Activity,
  ActivityType,
  ChallengeStatus,
  MonthlyBonus,
  OdiseaState,
  Player,
  Team,
} from '../types/odisea';
import { hashPin } from '../utils/pin';

export const DEMO_SEASON_YEAR = 2026;
/** Fecha de referencia para demo: 18 de octubre (43 días hasta el 30 de noviembre, Octubre en juego) */
export const DEMO_REFERENCE_DATE = '2026-10-18';
export const DEFAULT_PLAYER_PIN = '1234';
export const DEFAULT_ADMIN_PIN = '0000';

const SEED_TEAMS: Team[] = [
  { id: 'team-espartanos', name: 'Espartanos FC', color_accent: '#C9A45C', banner_url: null },
  { id: 'team-poseidon', name: 'Hijos de Poseidón', color_accent: '#10B981', banner_url: null },
  { id: 'team-titanes', name: 'Titanes del Egeo', color_accent: '#3B82F6', banner_url: null },
  { id: 'team-atenas', name: 'Guardia de Atenas', color_accent: '#A855F7', banner_url: null },
  { id: 'team-olimpo', name: 'Legión del Olimpo', color_accent: '#F97316', banner_url: null },
];

const folderId = (name: string): string | null =>
  KNOWN_DRIVE_SUBFOLDERS.find((f) => f.name.toLowerCase() === name.toLowerCase())?.id ?? null;

/**
 * 11 participantes en la General; 10 en 5 Clanes (Ranieri solo Individual):
 * 1) Bruno - Dalessio
 * 2) Tolosa - Nahmias
 * 3) Arre - Quinte
 * 4) Lentz - Greppi
 * 5) Juan - Fede
 */
const SEED_PLAYERS: Player[] = [
  {
    id: 'p-mateo',
    name: 'Bruno',
    nickname: 'Bruno',
    initials: 'BR',
    pin_hash: hashPin(DEFAULT_PLAYER_PIN),
    team_id: 'team-espartanos',
    avatar_url: null,
    is_admin: true,
    drive_folder_id: folderId('Bruno'),
  },
  {
    id: 'p-tincho',
    name: 'Dalessio',
    nickname: 'Dalessio',
    initials: 'DA',
    pin_hash: hashPin(DEFAULT_PLAYER_PIN),
    team_id: 'team-espartanos',
    avatar_url: null,
    is_admin: false,
    drive_folder_id: folderId('Dalessio'),
  },
  {
    id: 'p-tolosa',
    name: 'Tolosa',
    nickname: 'Tolosa',
    initials: 'TO',
    pin_hash: hashPin(DEFAULT_PLAYER_PIN),
    team_id: 'team-poseidon',
    avatar_url: null,
    is_admin: false,
    drive_folder_id: folderId('Tolosa'),
  },
  {
    id: 'p-tomi',
    name: 'Nahmias',
    nickname: 'Nahmias',
    initials: 'NA',
    pin_hash: hashPin(DEFAULT_PLAYER_PIN),
    team_id: 'team-poseidon',
    avatar_url: null,
    is_admin: false,
    drive_folder_id: folderId('Nahmias'),
  },
  {
    id: 'p-facu',
    name: 'Arre',
    nickname: 'Arre',
    initials: 'AR',
    pin_hash: hashPin(DEFAULT_PLAYER_PIN),
    team_id: 'team-titanes',
    avatar_url: null,
    is_admin: false,
    drive_folder_id: folderId('Arre'),
  },
  {
    id: 'p-quinte',
    name: 'Quinte',
    nickname: 'Quinte',
    initials: 'QU',
    pin_hash: hashPin(DEFAULT_PLAYER_PIN),
    team_id: 'team-titanes',
    avatar_url: null,
    is_admin: false,
    drive_folder_id: null,
  },
  {
    id: 'p-lentz',
    name: 'Lentz',
    nickname: 'Lentz',
    initials: 'LE',
    pin_hash: hashPin(DEFAULT_PLAYER_PIN),
    team_id: 'team-atenas',
    avatar_url: null,
    is_admin: false,
    drive_folder_id: null,
  },
  {
    id: 'p-nico',
    name: 'Greppi',
    nickname: 'Greppi',
    initials: 'GR',
    pin_hash: hashPin(DEFAULT_PLAYER_PIN),
    team_id: 'team-atenas',
    avatar_url: null,
    is_admin: false,
    drive_folder_id: folderId('Greppi'),
  },
  {
    id: 'p-santi',
    name: 'Juan',
    nickname: 'Juan',
    initials: 'JU',
    pin_hash: hashPin(DEFAULT_PLAYER_PIN),
    team_id: 'team-olimpo',
    avatar_url: null,
    is_admin: false,
    drive_folder_id: folderId('Juan'),
  },
  {
    id: 'p-lucas',
    name: 'Fede',
    nickname: 'Fede',
    initials: 'FE',
    pin_hash: hashPin(DEFAULT_PLAYER_PIN),
    team_id: 'team-olimpo',
    avatar_url: null,
    is_admin: false,
    drive_folder_id: folderId('Fede'),
  },
  {
    id: 'p-juli',
    name: 'Ranieri',
    nickname: 'Ranieri',
    initials: 'RA',
    pin_hash: hashPin(DEFAULT_PLAYER_PIN),
    team_id: null,
    avatar_url: null,
    is_admin: false,
    drive_folder_id: folderId('Ranieri'),
  },
];

/**
 * Genera fondos deportivos minimalistas (sin texto incrustado) para el feed demo,
 * ya que los datos (LA ODISEA · ACTIVIDAD, km, puntos y carpeta Drive) se renderizan
 * dinámicamente por delante con ActivityPhotoCard tanto en demo como sobre fotos reales.
 */
function makeDemoPhotoCard(opts: {
  accent: string;
  variant: 'run' | 'bike' | 'gym' | 'entreno';
}): string {
  const { accent, variant } = opts;
  const motif =
    variant === 'run'
      ? `<path d="M55 245 Q135 150 225 198 T395 138 T545 106" stroke="${accent}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="55" cy="245" r="7" fill="#F4F4F2"/><circle cx="545" cy="106" r="8" fill="${accent}"/>`
      : variant === 'bike'
        ? `<circle cx="150" cy="215" r="46" stroke="${accent}" stroke-width="4" fill="none" opacity="0.78"/><circle cx="445" cy="215" r="46" stroke="${accent}" stroke-width="4" fill="none" opacity="0.78"/><path d="M150 215 L265 135 L395 135 L445 215 L290 215 Z" stroke="#F4F4F2" stroke-opacity="0.45" stroke-width="3" fill="none"/>`
        : variant === 'gym'
          ? `<rect x="115" y="154" width="24" height="92" rx="6" fill="${accent}" opacity="0.85"/><rect x="148" y="170" width="16" height="60" rx="4" fill="${accent}" opacity="0.55"/><rect x="164" y="193" width="272" height="14" rx="7" fill="#F4F4F2" opacity="0.7"/><rect x="436" y="170" width="16" height="60" rx="4" fill="${accent}" opacity="0.55"/><rect x="461" y="154" width="24" height="92" rx="6" fill="${accent}" opacity="0.85"/>`
          : `<path d="M115 240 L215 128 L285 186 L375 98 L485 232" stroke="${accent}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" width="600" height="420">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#11151E"/>
        <stop offset="55%" stop-color="#171C26"/>
        <stop offset="100%" stop-color="#0E1014"/>
      </linearGradient>
      <radialGradient id="gl" cx="80%" cy="20%" r="60%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.30"/>
        <stop offset="100%" stop-color="#0E1014" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="600" height="420" fill="url(#bg)"/>
    <rect width="600" height="420" fill="url(#gl)"/>
    <g opacity="0.12" stroke="#9CA3AF" stroke-width="1">
      <line x1="0" y1="84" x2="600" y2="84"/><line x1="0" y1="168" x2="600" y2="168"/>
      <line x1="0" y1="252" x2="600" y2="252"/><line x1="0" y1="336" x2="600" y2="336"/>
    </g>
    ${motif}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

interface ActivityBlueprint {
  type: ActivityType;
  distance_km?: number;
  challenge_status?: ChallengeStatus;
  notes: string;
  proof_url?: string;
}

const RUN_TEMPLATES: Array<{ km: number }> = [
  { km: 6.4 },
  { km: 8.2 },
  { km: 10.5 },
  { km: 15.6 },
  { km: 7.1 },
  { km: 11.2 },
];

const BIKE_TEMPLATES: Array<{ km: number }> = [
  { km: 15.5 },
  { km: 22.8 },
  { km: 26.4 },
  { km: 17.2 },
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function makeActivity(
  id: string,
  playerId: string,
  date: string,
  bp: ActivityBlueprint,
  hourOffset: number
): Activity {
  const calc = calculateActivityPoints({
    type: bp.type,
    distanceKm: bp.distance_km ?? null,
    challengeStatus: bp.challenge_status ?? null,
  });

  const hour = 7 + (hourOffset % 14);
  const minute = (hourOffset * 17) % 60;

  return {
    id,
    player_id: playerId,
    type: bp.type,
    distance_km: bp.distance_km ?? null,
    challenge_status: bp.challenge_status ?? null,
    points: calc.points,
    date,
    notes: bp.notes,
    proof_url: bp.proof_url ?? null,
    drive_file_id: null,
    drive_view_url: null,
    created_at: `${date}T${pad2(hour)}:${pad2(minute)}:00.000Z`,
  };
}

function buildSeedActivitiesAndBonuses(): {
  activities: Activity[];
  monthly_bonuses: MonthlyBonus[];
} {
  const activities: Activity[] = [];
  let seq = 1;

  const playerProfiles: Record<
    string,
    {
      gymPerMonth: number;
      entrenoPerMonth: number;
      runsPerMonth: number;
      longRunMonths: number[];
      bikesPerMonth: number;
      completedChallenges: Array<{ month: number; day: number; notes: string }>;
      failedChallenges: Array<{ month: number; day: number; notes: string }>;
      monthlyBoosts: Record<number, number>;
    }
  > = {
    'p-mateo': {
      gymPerMonth: 6,
      entrenoPerMonth: 3,
      runsPerMonth: 2,
      longRunMonths: [1, 4, 7, 9],
      bikesPerMonth: 1,
      completedChallenges: [
        { month: 3, day: 22, notes: 'Desafío de Marzo: 100 km acumulados en el mes' },
        { month: 7, day: 19, notes: 'Desafío de Julio: 6 días seguidos entrenando en frío' },
      ],
      failedChallenges: [],
      monthlyBoosts: { 1: 3, 4: 4, 7: 3 },
    },
    'p-santi': {
      gymPerMonth: 5,
      entrenoPerMonth: 3,
      runsPerMonth: 3,
      longRunMonths: [2, 5, 8],
      bikesPerMonth: 1,
      completedChallenges: [
        { month: 2, day: 21, notes: 'Desafío de Febrero: bajar de 48 min en 10k' },
        { month: 8, day: 23, notes: 'Desafío de Agosto: 15 sesiones completas en el mes' },
      ],
      failedChallenges: [],
      monthlyBoosts: { 2: 4, 5: 3, 8: 4 },
    },
    'p-lucas': {
      gymPerMonth: 5,
      entrenoPerMonth: 3,
      runsPerMonth: 2,
      longRunMonths: [3, 6],
      bikesPerMonth: 2,
      completedChallenges: [
        { month: 6, day: 20, notes: 'Desafío de Junio: 40 km de bici en fin de semana' },
      ],
      failedChallenges: [],
      monthlyBoosts: { 3: 5, 6: 4 },
    },
    'p-nico': {
      gymPerMonth: 5,
      entrenoPerMonth: 3,
      runsPerMonth: 2,
      longRunMonths: [5, 9],
      bikesPerMonth: 2,
      completedChallenges: [
        { month: 9, day: 24, notes: 'Desafío de Septiembre: media maratón de primavera' },
      ],
      failedChallenges: [],
      monthlyBoosts: { 9: 5 },
    },
    'p-facu': {
      gymPerMonth: 5,
      entrenoPerMonth: 3,
      runsPerMonth: 2,
      longRunMonths: [4],
      bikesPerMonth: 2,
      completedChallenges: [
        { month: 5, day: 18, notes: 'Desafío de Mayo: 4 entrenos antes de las 7 AM' },
      ],
      failedChallenges: [],
      monthlyBoosts: {},
    },
    'p-tomi': {
      gymPerMonth: 4,
      entrenoPerMonth: 3,
      runsPerMonth: 1,
      longRunMonths: [6],
      bikesPerMonth: 2,
      completedChallenges: [
        { month: 4, day: 25, notes: 'Desafío de Abril: cero faltas al fútbol + gym' },
      ],
      failedChallenges: [
        { month: 8, day: 28, notes: 'Desafío de Agosto: no completó la semana de 5 sesiones' },
      ],
      monthlyBoosts: {},
    },
    'p-tincho': {
      gymPerMonth: 4,
      entrenoPerMonth: 2,
      runsPerMonth: 1,
      longRunMonths: [],
      bikesPerMonth: 2,
      completedChallenges: [],
      failedChallenges: [
        { month: 7, day: 27, notes: 'Desafío de Julio: suspendido por lesión leve' },
      ],
      monthlyBoosts: {},
    },
    'p-tolosa': {
      gymPerMonth: 4,
      entrenoPerMonth: 2,
      runsPerMonth: 2,
      longRunMonths: [5],
      bikesPerMonth: 1,
      completedChallenges: [],
      failedChallenges: [],
      monthlyBoosts: {},
    },
    'p-lentz': {
      gymPerMonth: 4,
      entrenoPerMonth: 3,
      runsPerMonth: 2,
      longRunMonths: [],
      bikesPerMonth: 1,
      completedChallenges: [],
      failedChallenges: [],
      monthlyBoosts: {},
    },
    'p-quinte': {
      gymPerMonth: 5,
      entrenoPerMonth: 2,
      runsPerMonth: 2,
      longRunMonths: [],
      bikesPerMonth: 1,
      completedChallenges: [],
      failedChallenges: [],
      monthlyBoosts: {},
    },
    'p-juli': {
      gymPerMonth: 3,
      entrenoPerMonth: 2,
      runsPerMonth: 1,
      longRunMonths: [],
      bikesPerMonth: 1,
      completedChallenges: [],
      failedChallenges: [
        { month: 3, day: 26, notes: 'Desafío de Marzo: faltó al último fondo de 10k' },
        { month: 9, day: 29, notes: 'Desafío de Septiembre: no llegó al objetivo semanal' },
      ],
      monthlyBoosts: {},
    },
  };

  const pushAct = (playerId: string, month: number, day: number, bp: ActivityBlueprint) => {
    const safeDay = Math.min(day, 28);
    const date = `${DEMO_SEASON_YEAR}-${pad2(month)}-${pad2(safeDay)}`;
    activities.push(makeActivity(`act-${String(seq).padStart(4, '0')}`, playerId, date, bp, seq));
    seq += 1;
  };

  // Meses 1..9 cerrados
  for (let month = 1; month <= 9; month++) {
    for (const player of SEED_PLAYERS) {
      const prof = playerProfiles[player.id];
      const extraGym = prof.monthlyBoosts[month] ?? 0;

      for (let i = 0; i < prof.gymPerMonth + extraGym; i++) {
        pushAct(player.id, month, 1 + ((i * 3 + month) % 27), { type: 'gym', notes: '' });
      }
      for (let i = 0; i < prof.entrenoPerMonth; i++) {
        pushAct(player.id, month, 2 + ((i * 7 + month * 2) % 26), { type: 'entreno', notes: '' });
      }
      for (let i = 0; i < prof.runsPerMonth; i++) {
        const tpl = RUN_TEMPLATES[(month + i + player.id.length) % RUN_TEMPLATES.length];
        const chosen = tpl.km >= 15 ? RUN_TEMPLATES[1] : tpl;
        pushAct(player.id, month, 4 + ((i * 8 + month) % 24), {
          type: 'correr',
          distance_km: chosen.km,
          notes: '',
        });
      }
      if (prof.longRunMonths.includes(month)) {
        pushAct(player.id, month, 18, { type: 'correr', distance_km: 15.6, notes: '' });
      }
      for (let i = 0; i < prof.bikesPerMonth; i++) {
        const tpl = BIKE_TEMPLATES[(month + i) % BIKE_TEMPLATES.length];
        pushAct(player.id, month, 6 + ((i * 11 + month) % 22), {
          type: 'bici',
          distance_km: tpl.km,
          notes: '',
        });
      }
      for (const ch of prof.completedChallenges) {
        if (ch.month === month) {
          pushAct(player.id, month, ch.day, {
            type: 'desafio',
            challenge_status: 'completed',
            notes: ch.notes,
          });
        }
      }
      for (const ch of prof.failedChallenges) {
        if (ch.month === month) {
          pushAct(player.id, month, ch.day, {
            type: 'desafio',
            challenge_status: 'failed',
            notes: ch.notes,
          });
        }
      }
    }
  }

  // Feed reciente de OCTUBRE con fotos estilo Instagram (fondo + overlay HUD en ActivityPhotoCard)
  const octoberFeed: Array<{ playerId: string; day: number; bp: ActivityBlueprint }> = [
    {
      playerId: 'p-mateo',
      day: 18,
      bp: {
        type: 'correr',
        distance_km: 16.2,
        notes: '',
        proof_url: makeDemoPhotoCard({ accent: '#D4AF37', variant: 'run' }),
      },
    },
    {
      playerId: 'p-santi',
      day: 18,
      bp: {
        type: 'bici',
        distance_km: 24.5,
        notes: '',
        proof_url: makeDemoPhotoCard({ accent: '#3B82F6', variant: 'bike' }),
      },
    },
    {
      playerId: 'p-nico',
      day: 17,
      bp: {
        type: 'correr',
        distance_km: 10.4,
        notes: '',
        proof_url: makeDemoPhotoCard({ accent: '#10B981', variant: 'run' }),
      },
    },
    {
      playerId: 'p-lucas',
      day: 17,
      bp: {
        type: 'gym',
        notes: '',
        proof_url: makeDemoPhotoCard({ accent: '#C9A45C', variant: 'gym' }),
      },
    },
    {
      playerId: 'p-facu',
      day: 16,
      bp: {
        type: 'entreno',
        notes: '',
        proof_url: makeDemoPhotoCard({ accent: '#3B82F6', variant: 'entreno' }),
      },
    },
    {
      playerId: 'p-tomi',
      day: 16,
      bp: {
        type: 'bici',
        distance_km: 16.8,
        notes: '',
        proof_url: makeDemoPhotoCard({ accent: '#10B981', variant: 'bike' }),
      },
    },
    {
      playerId: 'p-tincho',
      day: 15,
      bp: {
        type: 'gym',
        notes: '',
        proof_url: makeDemoPhotoCard({ accent: '#A855F7', variant: 'gym' }),
      },
    },
    {
      playerId: 'p-juli',
      day: 15,
      bp: {
        type: 'correr',
        distance_km: 6.5,
        notes: '',
        proof_url: makeDemoPhotoCard({ accent: '#C2413B', variant: 'run' }),
      },
    },
    { playerId: 'p-santi', day: 14, bp: { type: 'correr', distance_km: 15.3, notes: '' } },
    { playerId: 'p-mateo', day: 13, bp: { type: 'gym', notes: '' } },
    { playerId: 'p-lucas', day: 12, bp: { type: 'correr', distance_km: 8.6, notes: '' } },
    { playerId: 'p-nico', day: 11, bp: { type: 'gym', notes: '' } },
    { playerId: 'p-facu', day: 10, bp: { type: 'bici', distance_km: 21.4, notes: '' } },
    { playerId: 'p-lucas', day: 8, bp: { type: 'entreno', notes: '' } },
    { playerId: 'p-nico', day: 7, bp: { type: 'bici', distance_km: 22.0, notes: '' } },
    { playerId: 'p-santi', day: 6, bp: { type: 'gym', notes: '' } },
    { playerId: 'p-mateo', day: 5, bp: { type: 'entreno', notes: '' } },
    { playerId: 'p-tomi', day: 4, bp: { type: 'gym', notes: '' } },
    { playerId: 'p-facu', day: 3, bp: { type: 'correr', distance_km: 8.4, notes: '' } },
    { playerId: 'p-tincho', day: 2, bp: { type: 'entreno', notes: '' } },
  ];

  for (const item of octoberFeed) {
    pushAct(item.playerId, 10, item.day, item.bp);
  }

  // Ganadores mensuales reales Ene–Sep (+10 pts a TODOS los primeros si empatan)
  const monthly_bonuses: MonthlyBonus[] = [];
  for (let month = 1; month <= 9; month++) {
    const totals = new Map<string, number>();
    for (const p of SEED_PLAYERS) totals.set(p.id, 0);
    for (const act of activities) {
      const m = Number(act.date.slice(5, 7));
      if (m === month) {
        totals.set(act.player_id, (totals.get(act.player_id) ?? 0) + act.points);
      }
    }
    let bestPts = -Infinity;
    for (const pts of totals.values()) {
      if (pts > bestPts) bestPts = pts;
    }
    for (const [pid, pts] of totals.entries()) {
      if (pts === bestPts && bestPts > 0) {
        monthly_bonuses.push({
          id: `bonus-${DEMO_SEASON_YEAR}-${pad2(month)}-${pid}`,
          month,
          year: DEMO_SEASON_YEAR,
          player_id: pid,
          points: 10,
          awarded_at: `${DEMO_SEASON_YEAR}-${pad2(month)}-28T23:59:00.000Z`,
        });
      }
    }
  }

  // Ajuste limpio para garantizar al menos un empate visible (Fede vs Greppi) con regla de 5 pts
  const totalOf = (pid: string): number => {
    const actSum = activities
      .filter((a) => a.player_id === pid)
      .reduce((s, a) => s + a.points, 0);
    const bonSum = monthly_bonuses
      .filter((b) => b.player_id === pid)
      .reduce((s, b) => s + b.points, 0);
    return actSum + bonSum;
  };

  const diff = totalOf('p-lucas') - totalOf('p-nico');
  if (diff !== 0) {
    const trailingId = diff > 0 ? 'p-nico' : 'p-lucas';
    let remaining = Math.abs(diff);
    let adjustDay = 1;
    while (remaining >= 5) {
      pushAct(trailingId, 10, adjustDay, { type: 'gym', notes: '' });
      remaining -= 5;
      adjustDay = Math.min(18, adjustDay + 1);
    }
  }

  return { activities, monthly_bonuses };
}

export function createSeedState(): OdiseaState {
  const { activities, monthly_bonuses } = buildSeedActivitiesAndBonuses();
  const sampleReactions = activities.slice(0, 3).flatMap((act, idx) => [
    {
      id: `${act.id}__p-mateo__🔥`,
      activity_id: act.id,
      player_id: 'p-mateo',
      emoji: '🔥',
      created_at: act.created_at,
    },
    ...(idx === 0
      ? [
          {
            id: `${act.id}__p-santi__👏`,
            activity_id: act.id,
            player_id: 'p-santi',
            emoji: '👏',
            created_at: act.created_at,
          },
        ]
      : []),
  ]);

  return {
    teams: SEED_TEAMS.map((t) => ({ ...t })),
    players: SEED_PLAYERS.map((p) => ({ ...p })),
    activities,
    reactions: sampleReactions,
    monthly_bonuses,
    season: {
      year: DEMO_SEASON_YEAR,
      reference_date: DEMO_REFERENCE_DATE,
      admin_pin_hash: hashPin(DEFAULT_ADMIN_PIN),
      drive_root_folder_id: DRIVE_ROOT_FOLDER_ID,
      drive_upload_url: null,
    },
  };
}
