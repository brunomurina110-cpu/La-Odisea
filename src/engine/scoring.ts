import type {
  Activity,
  ActivityPointCalculation,
  ActivityType,
  ChallengeStatus,
  ClanProfileStats,
  ConstructorStanding,
  IndividualStanding,
  MonthlyBonus,
  MonthlyStanding,
  PaceStatus,
  Player,
  PlayerMonthlyEvolution,
  PlayerProfileStats,
  SeasonProgress,
  Team,
} from '../types/odisea';

export const ANNUAL_MINIMUM_POINTS = 720;
export const WEEKLY_PACE_TARGET = 15;
export const MONTHLY_BONUS_POINTS = 10 as const;

export const COMPETITION_MONTHS = [
  { month: 1, name: 'Enero', short: 'Ene' },
  { month: 2, name: 'Febrero', short: 'Feb' },
  { month: 3, name: 'Marzo', short: 'Mar' },
  { month: 4, name: 'Abril', short: 'Abr' },
  { month: 5, name: 'Mayo', short: 'May' },
  { month: 6, name: 'Junio', short: 'Jun' },
  { month: 7, name: 'Julio', short: 'Jul' },
  { month: 8, name: 'Agosto', short: 'Ago' },
  { month: 9, name: 'Septiembre', short: 'Sep' },
  { month: 10, name: 'Octubre', short: 'Oct' },
  { month: 11, name: 'Noviembre', short: 'Nov' },
] as const;

export const DECEMBER_TEST_MONTH = {
  month: 12,
  name: 'Diciembre (Prueba)',
  short: 'Dic',
} as const;

/**
 * Diciembre 2026 queda habilitado para pruebas previas al inicio oficial en 2027.
 * A partir de la temporada oficial 2027, la ventana es estrictamente 1 Ene – 30 Nov.
 */
export function isDecemberAllowedForSeason(seasonYear: number): boolean {
  return seasonYear === 2026;
}

export function getMaxCompetitionMonth(seasonYear: number): number {
  return isDecemberAllowedForSeason(seasonYear) ? 12 : 11;
}

export function getSeasonMonths(
  seasonYear: number
): ReadonlyArray<{ month: number; name: string; short: string }> {
  return isDecemberAllowedForSeason(seasonYear)
    ? [...COMPETITION_MONTHS, DECEMBER_TEST_MONTH]
    : COMPETITION_MONTHS;
}

export const ACTIVITY_META: Record<
  ActivityType,
  {
    label: string;
    shortLabel: string;
    unit: string | null;
    summary: string;
  }
> = {
  gym: {
    label: 'Gym',
    shortLabel: 'Gym',
    unit: null,
    summary: '5 pts por sesión',
  },
  entreno: {
    label: 'Entrenamiento',
    shortLabel: 'Entrenamiento',
    unit: null,
    summary: '5 pts por sesión',
  },
  correr: {
    label: 'Correr',
    shortLabel: 'Correr',
    unit: 'km',
    summary: 'Mínimo 6 km · 5 pts',
  },
  bici: {
    label: 'Bici',
    shortLabel: 'Bici',
    unit: 'km',
    summary: 'Mínimo 14 km · 5 pts',
  },
  desafio: {
    label: 'Desafío',
    shortLabel: 'Desafío',
    unit: null,
    summary: 'Cumplido +30 · Fallado -10',
  },
};

/**
 * Motor estricto de puntuación de actividades de LA ODISEA.
 * Tramos NO acumulativos para Correr y Bici.
 */
export function calculateActivityPoints(params: {
  type: ActivityType;
  distanceKm?: number | null;
  challengeStatus?: ChallengeStatus | null;
}): ActivityPointCalculation {
  const { type, distanceKm, challengeStatus } = params;

  switch (type) {
    case 'gym':
      return {
        points: 5,
        meetsMinimum: true,
        tierLabel: 'Sesión de Gym',
        warning: null,
      };

    case 'entreno':
      return {
        points: 5,
        meetsMinimum: true,
        tierLabel: 'Sesión de Entrenamiento',
        warning: null,
      };

    case 'correr': {
      const km = typeof distanceKm === 'number' && !Number.isNaN(distanceKm) ? distanceKm : 0;
      if (km < 6) {
        return {
          points: 0,
          meetsMinimum: false,
          tierLabel: 'Bajo mínimo (< 6 km)',
          warning: 'No alcanza el mínimo de 6 km para sumar puntos en Correr.',
        };
      }
      return {
        points: 5,
        meetsMinimum: true,
        tierLabel: 'Correr (≥ 6 km)',
        warning: null,
      };
    }

    case 'bici': {
      const km = typeof distanceKm === 'number' && !Number.isNaN(distanceKm) ? distanceKm : 0;
      if (km < 14) {
        return {
          points: 0,
          meetsMinimum: false,
          tierLabel: 'Bajo mínimo (< 14 km)',
          warning: 'No alcanza el mínimo de 14 km para sumar puntos en Bici.',
        };
      }
      return {
        points: 5,
        meetsMinimum: true,
        tierLabel: 'Bici (≥ 14 km)',
        warning: null,
      };
    }

    case 'desafio': {
      if (challengeStatus === 'failed') {
        return {
          points: -10,
          meetsMinimum: true,
          tierLabel: 'Desafío fallado',
          warning: null,
        };
      }
      return {
        points: 30,
        meetsMinimum: true,
        tierLabel: 'Desafío cumplido',
        warning: null,
      };
    }
  }
}

/**
 * Parsea YYYY-MM-DD de forma segura sin problemas de huso horario.
 */
export function parseIsoDate(dateStr: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/**
 * Valida la ventana de competencia:
 * - Temporada oficial (2027+): estrictamente 1 de enero al 30 de noviembre (Diciembre excluido).
 * - Temporada de prueba 2026: habilita también diciembre 2026 para probar antes del arranque 2027.
 */
export function isValidCompetitionDate(dateStr: string, seasonYear: number): boolean {
  const parsed = parseIsoDate(dateStr);
  if (!parsed) return false;
  if (parsed.year !== seasonYear) return false;
  const maxMonth = getMaxCompetitionMonth(seasonYear);
  return parsed.month >= 1 && parsed.month <= maxMonth;
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(dateStr: string): string {
  const parsed = parseIsoDate(dateStr);
  if (!parsed) return dateStr;
  const monthObj = COMPETITION_MONTHS.find((m) => m.month === parsed.month);
  const monthLabel = monthObj ? monthObj.short : 'Dic';
  return `${parsed.day} ${monthLabel}`;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Calcula el progreso de la temporada y el objetivo proporcional esperado
 * para determinar si cada jugador va "Al día", "Adelantado +X pts" o "Atrasado -X pts".
 */
export function getSeasonProgress(
  seasonYear: number,
  referenceDateStr: string | null,
  now: Date = new Date()
): SeasonProgress {
  const decAllowed = isDecemberAllowedForSeason(seasonYear);
  const maxMonth = getMaxCompetitionMonth(seasonYear);
  const effectiveStr = referenceDateStr ?? formatIsoDate(now);
  const parsed = parseIsoDate(effectiveStr) ?? {
    year: seasonYear,
    month: Math.min(maxMonth, now.getMonth() + 1),
    day: now.getDate(),
  };

  const seasonStartUtc = Date.UTC(seasonYear, 0, 1); // 1 enero
  const seasonEndUtc = decAllowed
    ? Date.UTC(seasonYear, 11, 31) // 31 diciembre (modo prueba 2026)
    : Date.UTC(seasonYear, 10, 30); // 30 noviembre (temporada oficial 2027+)
  const msPerDay = 86_400_000;
  const totalSeasonDays = Math.round((seasonEndUtc - seasonStartUtc) / msPerDay) + 1;

  const currentUtc = Date.UTC(parsed.year, parsed.month - 1, parsed.day);
  const isDecemberNow = !decAllowed && parsed.month === 12 && parsed.year === seasonYear;

  let elapsedDays: number;
  let daysRemaining: number;
  let seasonCompleted = false;
  let beforeSeasonStart = false;

  if (currentUtc < seasonStartUtc) {
    elapsedDays = 0;
    daysRemaining = totalSeasonDays;
    beforeSeasonStart = true;
  } else if (currentUtc > seasonEndUtc) {
    elapsedDays = totalSeasonDays;
    daysRemaining = 0;
    seasonCompleted = true;
  } else {
    elapsedDays = Math.round((currentUtc - seasonStartUtc) / msPerDay) + 1;
    daysRemaining = Math.round((seasonEndUtc - currentUtc) / msPerDay);
  }

  const expectedPointsToDate = beforeSeasonStart
    ? 0
    : Math.round((ANNUAL_MINIMUM_POINTS * elapsedDays) / totalSeasonDays);
  const currentMonth = beforeSeasonStart
    ? 1
    : seasonCompleted
      ? maxMonth
      : Math.min(maxMonth, Math.max(1, parsed.month));
  const progressPct = beforeSeasonStart
    ? 0
    : Math.round((elapsedDays / totalSeasonDays) * 1000) / 10;

  return {
    seasonYear,
    referenceDate: effectiveStr,
    totalSeasonDays,
    elapsedDays,
    daysRemaining,
    expectedPointsToDate,
    currentMonth,
    seasonCompleted,
    isDecemberNow,
    progressPct,
  };
}

/**
 * Calcula la Liga Individual (1° al 8°) con progreso hacia 720 pts, indicador de ritmo,
 * detección exacta de empates y zonas de premio / castigo.
 */
export function computeIndividualStandings(
  players: Player[],
  teams: Team[],
  activities: Activity[],
  monthlyBonuses: MonthlyBonus[],
  seasonYear: number,
  referenceDateStr: string | null,
  now: Date = new Date()
): IndividualStanding[] {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const seasonProgress = getSeasonProgress(seasonYear, referenceDateStr, now);
  const maxMonth = getMaxCompetitionMonth(seasonYear);

  const validActivities = activities.filter((a) => isValidCompetitionDate(a.date, seasonYear));
  const validBonuses = monthlyBonuses.filter(
    (b) => b.year === seasonYear && b.month >= 1 && b.month <= maxMonth
  );

  const rawRows = players.map((player) => {
    const playerActivities = validActivities.filter((a) => a.player_id === player.id);
    const playerBonuses = validBonuses.filter((b) => b.player_id === player.id);

    const activityPoints = playerActivities.reduce((sum, a) => sum + a.points, 0);
    const bonusPoints = playerBonuses.reduce((sum, b) => sum + b.points, 0);
    const totalPoints = activityPoints + bonusPoints;

    const goalProgressPct = Math.max(
      0,
      Math.min(100, Math.round((totalPoints / ANNUAL_MINIMUM_POINTS) * 1000) / 10)
    );
    const expectedPoints = seasonProgress.expectedPointsToDate;
    const paceDiff = totalPoints - expectedPoints;
    const paceStatus: PaceStatus =
      paceDiff > 0 ? 'ahead' : paceDiff < 0 ? 'behind' : 'on_track';

    const projectedAnnual =
      seasonProgress.elapsedDays > 0
        ? Math.round((totalPoints / seasonProgress.elapsedDays) * seasonProgress.totalSeasonDays)
        : totalPoints;

    const resolvedTeam: Team | null = player.team_id
      ? (teamMap.get(player.team_id) ?? null)
      : null;

    return {
      player,
      team: resolvedTeam,
      activityPoints,
      bonusPoints,
      totalPoints,
      monthlyWins: playerBonuses.length,
      activitiesCount: playerActivities.length,
      goalTarget: ANNUAL_MINIMUM_POINTS,
      goalProgressPct,
      expectedPoints,
      paceDiff,
      paceStatus,
      projectedAnnual,
    };
  });

  rawRows.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    return a.player.name.localeCompare(b.player.name, 'es');
  });

  const minScore = rawRows.length > 0 ? rawRows[rawRows.length - 1].totalPoints : 0;

  return rawRows.map((row, idx) => {
    let rank = idx + 1;
    if (idx > 0 && rawRows[idx - 1].totalPoints === row.totalPoints) {
      let firstSameIdx = idx - 1;
      while (firstSameIdx > 0 && rawRows[firstSameIdx - 1].totalPoints === row.totalPoints) {
        firstSameIdx--;
      }
      rank = firstSameIdx + 1;
    }

    const tiedWithIds = rawRows
      .filter((other) => other.player.id !== row.player.id && other.totalPoints === row.totalPoints)
      .map((other) => other.player.id);
    const isTied = tiedWithIds.length > 0;

    let zone: IndividualStanding['zone'] = 'neutral';
    if (rank === 1) {
      zone = 'gold';
    } else if (rank === 2) {
      zone = 'silver';
    } else if (row.totalPoints === minScore && rawRows.length >= 3) {
      zone = 'asado';
    }

    return {
      ...row,
      rank,
      isTied,
      tiedWithIds,
      zone,
    };
  });
}

/**
 * Calcula el Torneo de Constructores (4 parejas).
 * Puntaje exacto = suma de los puntos totales de ambos integrantes (actividades + desafíos + bonos).
 */
export function computeConstructorStandings(
  individualStandings: IndividualStanding[],
  teams: Team[]
): ConstructorStanding[] {
  const rawTeams = teams.map((team) => {
    const members = individualStandings
      .filter((s) => s.player.team_id === team.id)
      .sort((a, b) => b.totalPoints - a.totalPoints);

    const activityPoints = members.reduce((sum, m) => sum + m.activityPoints, 0);
    const bonusPoints = members.reduce((sum, m) => sum + m.bonusPoints, 0);
    const totalPoints = members.reduce((sum, m) => sum + m.totalPoints, 0);

    return {
      team,
      members,
      activityPoints,
      bonusPoints,
      totalPoints,
    };
  });

  rawTeams.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    return a.team.name.localeCompare(b.team.name, 'es');
  });

  const minScore = rawTeams.length > 0 ? rawTeams[rawTeams.length - 1].totalPoints : 0;

  return rawTeams.map((row, idx) => {
    let rank = idx + 1;
    if (idx > 0 && rawTeams[idx - 1].totalPoints === row.totalPoints) {
      let firstSameIdx = idx - 1;
      while (firstSameIdx > 0 && rawTeams[firstSameIdx - 1].totalPoints === row.totalPoints) {
        firstSameIdx--;
      }
      rank = firstSameIdx + 1;
    }

    const tiedWithIds = rawTeams
      .filter((other) => other.team.id !== row.team.id && other.totalPoints === row.totalPoints)
      .map((other) => other.team.id);
    const isTied = tiedWithIds.length > 0;

    let zone: ConstructorStanding['zone'] = 'neutral';
    if (rank === 1) {
      zone = 'gold';
    } else if (row.totalPoints === minScore && rawTeams.length >= 2) {
      zone = 'asado_after';
    }

    return {
      ...row,
      rank,
      isTied,
      tiedWithIds,
      zone,
    };
  });
}

/**
 * Calcula el ranking exclusivo de un mes calendario.
 * REGLA CLAVE: Solo computa actividades y desafíos cargados en ese mes.
 * Los bonos mensuales de +10 pts NO alteran el ranking mensual de ningún mes.
 */
export function computeMonthlyStandings(
  players: Player[],
  teams: Team[],
  activities: Activity[],
  monthlyBonuses: MonthlyBonus[],
  month: number,
  seasonYear: number
): MonthlyStanding[] {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const monthActivities = activities.filter((a) => {
    const parsed = parseIsoDate(a.date);
    return parsed !== null && parsed.year === seasonYear && parsed.month === month;
  });

  // Soporta múltiples ganadores en caso de empate mensual en el 1° puesto
  const monthBonuses = monthlyBonuses.filter(
    (b) => b.year === seasonYear && b.month === month
  );

  const rawRows = players.map((player) => {
    const mine = monthActivities.filter((a) => a.player_id === player.id);
    const monthlyPoints = mine.reduce((sum, a) => sum + a.points, 0);
    const resolvedTeam: Team | null = player.team_id
      ? (teamMap.get(player.team_id) ?? null)
      : null;

    return {
      player,
      team: resolvedTeam,
      monthlyPoints,
      activitiesCount: mine.length,
      hasWonBonus: monthBonuses.some((b) => b.player_id === player.id),
    };
  });

  rawRows.sort((a, b) => {
    if (b.monthlyPoints !== a.monthlyPoints) return b.monthlyPoints - a.monthlyPoints;
    return a.player.name.localeCompare(b.player.name, 'es');
  });

  return rawRows.map((row, idx) => {
    let rank = idx + 1;
    if (idx > 0 && rawRows[idx - 1].monthlyPoints === row.monthlyPoints) {
      let firstSameIdx = idx - 1;
      while (firstSameIdx > 0 && rawRows[firstSameIdx - 1].monthlyPoints === row.monthlyPoints) {
        firstSameIdx--;
      }
      rank = firstSameIdx + 1;
    }

    const tiedWithIds = rawRows
      .filter(
        (other) =>
          other.player.id !== row.player.id &&
          other.monthlyPoints === row.monthlyPoints &&
          row.monthlyPoints > 0
      )
      .map((other) => other.player.id);

    return {
      ...row,
      rank,
      isTied: tiedWithIds.length > 0,
      tiedWithIds,
    };
  });
}

/**
 * Estadísticas detalladas para el perfil del jugador.
 */
export function computePlayerProfileStats(
  playerId: string,
  individualStandings: IndividualStanding[],
  activities: Activity[],
  monthlyBonuses: MonthlyBonus[],
  seasonYear: number
): PlayerProfileStats | null {
  const standing = individualStandings.find((s) => s.player.id === playerId);
  if (!standing) return null;

  const playerActivities = activities
    .filter((a) => a.player_id === playerId && isValidCompetitionDate(a.date, seasonYear))
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));

  const playerBonuses = monthlyBonuses
    .filter((b) => b.player_id === playerId && b.year === seasonYear)
    .sort((a, b) => a.month - b.month);

  const breakdownByType: Record<ActivityType, { count: number; points: number }> = {
    gym: { count: 0, points: 0 },
    entreno: { count: 0, points: 0 },
    correr: { count: 0, points: 0 },
    bici: { count: 0, points: 0 },
    desafio: { count: 0, points: 0 },
  };

  let totalRunningKm = 0;
  let totalCyclingKm = 0;
  let longestRunKm = 0;
  let longestRideKm = 0;
  let challengesCompleted = 0;
  let challengesFailed = 0;

  for (const act of playerActivities) {
    breakdownByType[act.type].count += 1;
    breakdownByType[act.type].points += act.points;

    if (act.type === 'correr' && act.distance_km) {
      totalRunningKm += act.distance_km;
      if (act.distance_km > longestRunKm) longestRunKm = act.distance_km;
    }
    if (act.type === 'bici' && act.distance_km) {
      totalCyclingKm += act.distance_km;
      if (act.distance_km > longestRideKm) longestRideKm = act.distance_km;
    }
    if (act.type === 'desafio') {
      if (act.challenge_status === 'completed') challengesCompleted += 1;
      if (act.challenge_status === 'failed') challengesFailed += 1;
    }
  }

  let cumulative = 0;
  const seasonMonths = getSeasonMonths(seasonYear);
  const monthlyEvolution: PlayerMonthlyEvolution[] = seasonMonths.map((m) => {
    const mActs = playerActivities.filter((a) => {
      const parsed = parseIsoDate(a.date);
      return parsed?.month === m.month;
    });
    const activityPoints = mActs.reduce((sum, a) => sum + a.points, 0);
    const wonMonth = playerBonuses.some((b) => b.month === m.month);
    const bonusPoints = wonMonth ? MONTHLY_BONUS_POINTS : 0;
    cumulative += activityPoints + bonusPoints;

    return {
      month: m.month,
      shortLabel: m.short,
      activityPoints,
      bonusPoints,
      cumulativePoints: cumulative,
      wonMonth,
    };
  });

  return {
    standing,
    monthlyEvolution,
    breakdownByType,
    totalRunningKm: Math.round(totalRunningKm * 10) / 10,
    totalCyclingKm: Math.round(totalCyclingKm * 10) / 10,
    longestRunKm: Math.round(longestRunKm * 10) / 10,
    longestRideKm: Math.round(longestRideKm * 10) / 10,
    challengesCompleted,
    challengesFailed,
    monthlyBonusWins: playerBonuses,
    recentActivities: playerActivities.slice(0, 12),
  };
}

/**
 * Estadísticas detalladas para el perfil de un Clan (pareja de 2 integrantes).
 */
export function computeClanProfileStats(
  teamId: string,
  constructorStandings: ConstructorStanding[],
  activities: Activity[],
  monthlyBonuses: MonthlyBonus[],
  seasonYear: number,
  referenceDateStr: string | null,
  now: Date = new Date()
): ClanProfileStats | null {
  const standing = constructorStandings.find((c) => c.team.id === teamId);
  if (!standing) return null;

  const memberIds = new Set(standing.members.map((m) => m.player.id));
  const memberCount = Math.max(1, standing.members.length);
  const seasonProgress = getSeasonProgress(seasonYear, referenceDateStr, now);

  const clanActivities = activities
    .filter((a) => memberIds.has(a.player_id) && isValidCompetitionDate(a.date, seasonYear))
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));

  const clanBonuses = monthlyBonuses
    .filter((b) => memberIds.has(b.player_id) && b.year === seasonYear)
    .sort((a, b) => a.month - b.month);

  const breakdownByType: Record<ActivityType, { count: number; points: number }> = {
    gym: { count: 0, points: 0 },
    entreno: { count: 0, points: 0 },
    correr: { count: 0, points: 0 },
    bici: { count: 0, points: 0 },
    desafio: { count: 0, points: 0 },
  };

  let totalRunningKm = 0;
  let totalCyclingKm = 0;
  let longestRunKm = 0;
  let longestRideKm = 0;

  for (const act of clanActivities) {
    breakdownByType[act.type].count += 1;
    breakdownByType[act.type].points += act.points;

    if (act.type === 'correr' && act.distance_km) {
      totalRunningKm += act.distance_km;
      if (act.distance_km > longestRunKm) longestRunKm = act.distance_km;
    }
    if (act.type === 'bici' && act.distance_km) {
      totalCyclingKm += act.distance_km;
      if (act.distance_km > longestRideKm) longestRideKm = act.distance_km;
    }
  }

  let cumulative = 0;
  const seasonMonths = getSeasonMonths(seasonYear);
  const monthlyEvolution: PlayerMonthlyEvolution[] = seasonMonths.map((m) => {
    const mActs = clanActivities.filter((a) => parseIsoDate(a.date)?.month === m.month);
    const activityPoints = mActs.reduce((sum, a) => sum + a.points, 0);
    const mBonuses = clanBonuses.filter((b) => b.month === m.month);
    const bonusPoints = mBonuses.reduce((sum, b) => sum + b.points, 0);
    cumulative += activityPoints + bonusPoints;

    return {
      month: m.month,
      shortLabel: m.short,
      activityPoints,
      bonusPoints,
      cumulativePoints: cumulative,
      wonMonth: mBonuses.length > 0,
    };
  });

  const goalTarget = ANNUAL_MINIMUM_POINTS * memberCount;
  const goalProgressPct = Math.max(
    0,
    Math.min(100, Math.round((standing.totalPoints / goalTarget) * 1000) / 10)
  );
  const expectedPoints = seasonProgress.expectedPointsToDate * memberCount;
  const paceDiff = standing.totalPoints - expectedPoints;
  const paceStatus: PaceStatus =
    paceDiff > 0 ? 'ahead' : paceDiff < 0 ? 'behind' : 'on_track';
  const projectedAnnual =
    seasonProgress.elapsedDays > 0
      ? Math.round((standing.totalPoints / seasonProgress.elapsedDays) * seasonProgress.totalSeasonDays)
      : standing.totalPoints;

  return {
    standing,
    goalTarget,
    goalProgressPct,
    expectedPoints,
    paceDiff,
    paceStatus,
    projectedAnnual,
    monthlyEvolution,
    breakdownByType,
    totalRunningKm: Math.round(totalRunningKm * 10) / 10,
    totalCyclingKm: Math.round(totalCyclingKm * 10) / 10,
    longestRunKm: Math.round(longestRunKm * 10) / 10,
    longestRideKm: Math.round(longestRideKm * 10) / 10,
    monthlyWinsCount: clanBonuses.length,
    recentActivities: clanActivities.slice(0, 10),
  };
}
