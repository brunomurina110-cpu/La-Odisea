import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Bike,
  Calendar,
  Footprints,
  Grid3X3,
  Shield,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useOdisea } from '../../context/OdiseaContext';
import {
  ACTIVITY_META,
  getSeasonMonths,
  isValidCompetitionDate,
  parseIsoDate,
} from '../../engine/scoring';
import type { ActivityType } from '../../types/odisea';
import { ActivityTypeIcon } from '../icons/OdiseaIcons';

interface StatsViewProps {
  onSelectPlayer: (playerId: string) => void;
}

type StatsScope = 'jugadores' | 'clanes';
type HeatmapMetric = 'cargas' | 'puntos';

const ACTIVITY_TYPES: ActivityType[] = ['gym', 'entreno', 'correr', 'bici', 'desafio'];

/** Paleta de colores bien diferenciados por jugador (inspirada en el gráfico de Progreso) */
const PLAYER_LINE_COLORS = [
  '#22C55E', // verde brillante
  '#EF4444', // rojo
  '#3B82F6', // azul
  '#F43F5E', // rosa fuerte
  '#E879F9', // magenta
  '#FACC15', // amarillo
  '#F97316', // naranja
  '#A855F7', // violeta
  '#22D3EE', // cian
];

interface EntitySeries {
  id: string;
  label: string;
  color: string;
  isPlayer: boolean;
  /** Puntos acumulados en cada punto del eje X (mismo largo que timelineDates) */
  cumulativeSeries: number[];
  finalPoints: number;
  monthlyCounts: Record<number, number>;
  monthlyPoints: Record<number, number>;
  totalCount: number;
  totalPoints: number;
}

function getHeatmapCellStyle(value: number, maxVal: number): { bg: string; text: string } {
  if (value <= 0) {
    return {
      bg: 'rgba(194, 65, 59, 0.26)',
      text: '#FCA5A5',
    };
  }
  const ratio = maxVal > 0 ? value / maxVal : 0;
  if (ratio >= 0.72) {
    return {
      bg: 'rgba(34, 197, 94, 0.28)',
      text: '#BBF7D0',
    };
  }
  if (ratio >= 0.42) {
    return {
      bg: 'rgba(245, 158, 11, 0.26)',
      text: '#FDE68A',
    };
  }
  return {
    bg: 'rgba(194, 65, 59, 0.28)',
    text: '#FECACA',
  };
}

export const StatsView: React.FC<StatsViewProps> = ({ onSelectPlayer }) => {
  const { state } = useOdisea();
  const [scope, setScope] = useState<StatsScope>('jugadores');
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [selectedClanIds, setSelectedClanIds] = useState<string[]>([]);
  const [selectedMonths, setSelectedMonths] = useState<number[]>([]);
  const [heatmapMetric, setHeatmapMetric] = useState<HeatmapMetric>('cargas');
  const [highlightedEntityId, setHighlightedEntityId] = useState<string | null>(null);

  const seasonMonths = useMemo(
    () => (state ? getSeasonMonths(state.season.year) : []),
    [state]
  );

  const togglePlayer = (id: string) => {
    setSelectedPlayerIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const toggleClan = (id: string) => {
    setSelectedClanIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const toggleMonth = (month: number) => {
    setSelectedMonths((prev) =>
      prev.includes(month) ? prev.filter((m) => m !== month) : [...prev, month]
    );
  };

  const analytics = useMemo(() => {
    if (!state) return null;

    const activeMonthsList =
      selectedMonths.length > 0
        ? seasonMonths.filter((m) => selectedMonths.includes(m.month))
        : [...seasonMonths];
    const activeMonthsSet = new Set(activeMonthsList.map((m) => m.month));

    const playerMap = new Map(state.players.map((p) => [p.id, p]));
    const playerColorMap = new Map(
      state.players.map((p, i) => [p.id, PLAYER_LINE_COLORS[i % PLAYER_LINE_COLORS.length]])
    );

    // Determinar jugadores activos según el alcance (Jugadores vs Clanes)
    let activePlayerIds: Set<string>;
    let activeTeams = state.teams;

    if (scope === 'jugadores') {
      activePlayerIds =
        selectedPlayerIds.length > 0
          ? new Set(selectedPlayerIds)
          : new Set(state.players.map((p) => p.id));
    } else {
      activeTeams =
        selectedClanIds.length > 0
          ? state.teams.filter((t) => selectedClanIds.includes(t.id))
          : state.teams;
      const teamIdSet = new Set(activeTeams.map((t) => t.id));
      activePlayerIds = new Set(
        state.players
          .filter((p) => p.team_id !== null && teamIdSet.has(p.team_id))
          .map((p) => p.id)
      );
    }

    const filteredActivities = state.activities.filter((a) => {
      if (!isValidCompetitionDate(a.date, state.season.year)) return false;
      if (!activePlayerIds.has(a.player_id)) return false;
      const parsed = parseIsoDate(a.date);
      return parsed !== null && activeMonthsSet.has(parsed.month);
    });

    const filteredBonuses = state.monthly_bonuses.filter(
      (b) =>
        b.year === state.season.year &&
        activePlayerIds.has(b.player_id) &&
        activeMonthsSet.has(b.month)
    );

    // KPIs globales del filtro
    const activityPoints = filteredActivities.reduce((s, a) => s + a.points, 0);
    const bonusPoints = filteredBonuses.reduce((s, b) => s + b.points, 0);
    const totalPoints = activityPoints + bonusPoints;
    const totalSessions = filteredActivities.length;

    let totalRunningKm = 0;
    let totalCyclingKm = 0;
    let longestRun: { km: number; label: string } | null = null;
    let longestRide: { km: number; label: string } | null = null;

    const byType: Record<ActivityType, { count: number; points: number }> = {
      gym: { count: 0, points: 0 },
      entreno: { count: 0, points: 0 },
      correr: { count: 0, points: 0 },
      bici: { count: 0, points: 0 },
      desafio: { count: 0, points: 0 },
    };

    for (const act of filteredActivities) {
      byType[act.type].count += 1;
      byType[act.type].points += act.points;
      const pName = playerMap.get(act.player_id)?.nickname ?? 'Jugador';

      if (act.type === 'correr' && act.distance_km) {
        totalRunningKm += act.distance_km;
        if (!longestRun || act.distance_km > longestRun.km) {
          longestRun = { km: act.distance_km, label: pName };
        }
      }
      if (act.type === 'bici' && act.distance_km) {
        totalCyclingKm += act.distance_km;
        if (!longestRide || act.distance_km > longestRide.km) {
          longestRide = { km: act.distance_km, label: pName };
        }
      }
    }

    // Construir línea de tiempo de fechas únicas (actividades + cierres mensuales)
    const dateSet = new Set<string>();
    for (const act of filteredActivities) dateSet.add(act.date);
    for (const bon of filteredBonuses) {
      const bonusDate = `${state.season.year}-${String(bon.month).padStart(2, '0')}-28`;
      dateSet.add(bonusDate);
    }
    const sortedDates = Array.from(dateSet).sort((a, b) => a.localeCompare(b));
    // Punto inicial 0 para que todas las líneas arranquen limpias desde el origen
    const timelineDates = sortedDates.length > 0 ? ['__start__', ...sortedDates] : ['__start__'];

    const buildSeriesForMembers = (
      id: string,
      label: string,
      color: string,
      isPlayer: boolean,
      memberIds: Set<string>
    ): EntitySeries => {
      const deltaByDate = new Map<string, number>();
      const monthlyCounts: Record<number, number> = {};
      const monthlyPoints: Record<number, number> = {};
      for (const m of activeMonthsList) {
        monthlyCounts[m.month] = 0;
        monthlyPoints[m.month] = 0;
      }

      let totalCount = 0;
      let totalPts = 0;

      for (const act of filteredActivities) {
        if (!memberIds.has(act.player_id)) continue;
        deltaByDate.set(act.date, (deltaByDate.get(act.date) ?? 0) + act.points);
        const m = parseIsoDate(act.date)?.month;
        if (m !== undefined && monthlyCounts[m] !== undefined) {
          monthlyCounts[m] += 1;
          monthlyPoints[m] += act.points;
        }
        totalCount += 1;
        totalPts += act.points;
      }

      for (const bon of filteredBonuses) {
        if (!memberIds.has(bon.player_id)) continue;
        const bDate = `${state.season.year}-${String(bon.month).padStart(2, '0')}-28`;
        deltaByDate.set(bDate, (deltaByDate.get(bDate) ?? 0) + bon.points);
        if (monthlyPoints[bon.month] !== undefined) {
          monthlyPoints[bon.month] += bon.points;
        }
        totalPts += bon.points;
      }

      let running = 0;
      const cumulativeSeries = timelineDates.map((d) => {
        if (d === '__start__') return 0;
        running += deltaByDate.get(d) ?? 0;
        return running;
      });

      return {
        id,
        label,
        color,
        isPlayer,
        cumulativeSeries,
        finalPoints: running,
        monthlyCounts,
        monthlyPoints,
        totalCount,
        totalPoints: totalPts,
      };
    };

    const entities: EntitySeries[] =
      scope === 'jugadores'
        ? state.players
            .filter((p) => activePlayerIds.has(p.id))
            .map((p) =>
              buildSeriesForMembers(
                p.id,
                p.nickname,
                playerColorMap.get(p.id) ?? '#C9A45C',
                true,
                new Set([p.id])
              )
            )
        : activeTeams.map((team) => {
            const members = new Set(
              state.players.filter((p) => p.team_id === team.id).map((p) => p.id)
            );
            return buildSeriesForMembers(team.id, team.name, team.color_accent, false, members);
          });

    entities.sort(
      (a, b) => b.finalPoints - a.finalPoints || a.label.localeCompare(b.label, 'es')
    );

    const maxCumulative = Math.max(
      10,
      ...entities.flatMap((e) => e.cumulativeSeries)
    );

    // Máximo por celda para escalar el mapa de calor
    const heatmapMax = Math.max(
      1,
      ...entities.flatMap((e) =>
        activeMonthsList.map((m) =>
          heatmapMetric === 'cargas'
            ? (e.monthlyCounts[m.month] ?? 0)
            : (e.monthlyPoints[m.month] ?? 0)
        )
      )
    );

    return {
      activeMonthsList,
      timelineDates,
      entities,
      maxCumulative,
      heatmapMax,
      totalPoints,
      activityPoints,
      bonusPoints,
      totalSessions,
      totalRunningKm: Math.round(totalRunningKm * 10) / 10,
      totalCyclingKm: Math.round(totalCyclingKm * 10) / 10,
      longestRun,
      longestRide,
      byType,
    };
  }, [
    state,
    scope,
    selectedPlayerIds,
    selectedClanIds,
    selectedMonths,
    seasonMonths,
    heatmapMetric,
  ]);

  if (!state || !analytics) return null;

  const hasActiveFilter =
    selectedMonths.length > 0 ||
    (scope === 'jugadores' ? selectedPlayerIds.length > 0 : selectedClanIds.length > 0);

  // Dimensiones SVG del gráfico acumulativo (Progreso)
  const chartW = 540;
  const chartH = 220;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  // Escala Y redondeada limpia
  const rawStep = Math.ceil(analytics.maxCumulative / 4 / 5) * 5 || 5;
  const yMax = rawStep * 4;
  const yTicks = [0, rawStep, rawStep * 2, rawStep * 3, yMax];

  const xCount = Math.max(1, analytics.timelineDates.length - 1);
  const toX = (idx: number) =>
    analytics.timelineDates.length <= 1 ? padL : padL + (idx / xCount) * plotW;
  const toY = (val: number) => padT + plotH - (Math.max(0, val) / yMax) * plotH;

  // Etiquetas de meses en el eje X (máx. 6 para no encimar)
  const xTickIndices: Array<{ idx: number; label: string }> = [];
  const seenMonths = new Set<number>();
  analytics.timelineDates.forEach((d, idx) => {
    if (d === '__start__') return;
    const m = parseIsoDate(d)?.month;
    if (m && !seenMonths.has(m)) {
      seenMonths.add(m);
      const meta = seasonMonths.find((sm) => sm.month === m);
      if (meta) xTickIndices.push({ idx, label: meta.short });
    }
  });

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Título */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-epic text-lg font-bold text-[#F4F4F2] flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#D4AF37]" />
          Estadísticas
        </h1>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={() => {
              setSelectedPlayerIds([]);
              setSelectedClanIds([]);
              setSelectedMonths([]);
              setHighlightedEntityId(null);
            }}
            className="text-[11px] font-semibold text-[#C9A45C] hover:text-[#F5DFA0] shrink-0"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {/* Selector Jugadores vs Clanes */}
      <div className="grid grid-cols-2 p-1 rounded-xl bg-[#171A21] border border-[#262B36]">
        <button
          type="button"
          onClick={() => {
            setScope('jugadores');
            setHighlightedEntityId(null);
          }}
          className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
            scope === 'jugadores'
              ? 'bg-[#0E1014] text-[#D4AF37] border border-[#C9A45C]/40'
              : 'text-[#9CA3AF] hover:text-[#F4F4F2]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Jugadores
        </button>
        <button
          type="button"
          onClick={() => {
            setScope('clanes');
            setHighlightedEntityId(null);
          }}
          className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
            scope === 'clanes'
              ? 'bg-[#0E1014] text-[#D4AF37] border border-[#C9A45C]/40'
              : 'text-[#9CA3AF] hover:text-[#F4F4F2]'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          Clanes
        </button>
      </div>

      {/* Filtros multi-selección */}
      <section className="odisea-card rounded-2xl p-3.5 space-y-3">
        {scope === 'jugadores' ? (
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C9A45C] mb-2">
              <Users className="w-3.5 h-3.5" />
              Jugadores ({selectedPlayerIds.length === 0 ? 'Todos' : selectedPlayerIds.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedPlayerIds([])}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  selectedPlayerIds.length === 0
                    ? 'bg-[#D4AF37] text-[#0E1014] border-[#D4AF37]'
                    : 'bg-[#0E1014] text-[#9CA3AF] border-[#262B36] hover:text-[#F4F4F2]'
                }`}
              >
                Todos
              </button>
              {state.players.map((p) => {
                const active = selectedPlayerIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => togglePlayer(p.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-[#D4AF37]/18 text-[#F5DFA0] border-[#D4AF37]'
                        : 'bg-[#0E1014] text-[#9CA3AF] border-[#262B36] hover:text-[#F4F4F2]'
                    }`}
                  >
                    {p.nickname}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C9A45C] mb-2">
              <Shield className="w-3.5 h-3.5" />
              Clanes ({selectedClanIds.length === 0 ? 'Todos' : selectedClanIds.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedClanIds([])}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  selectedClanIds.length === 0
                    ? 'bg-[#D4AF37] text-[#0E1014] border-[#D4AF37]'
                    : 'bg-[#0E1014] text-[#9CA3AF] border-[#262B36] hover:text-[#F4F4F2]'
                }`}
              >
                Todos
              </button>
              {state.teams.map((t) => {
                const active = selectedClanIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleClan(t.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#D4AF37]/18 text-[#F5DFA0] border-[#D4AF37]'
                        : 'bg-[#0E1014] text-[#9CA3AF] border-[#262B36] hover:text-[#F4F4F2]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: t.color_accent }}
                    />
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-[#262B36]/80">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C9A45C] mb-2">
            <Calendar className="w-3.5 h-3.5" />
            Meses ({selectedMonths.length === 0 ? 'Todos' : selectedMonths.length})
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedMonths([])}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                selectedMonths.length === 0
                  ? 'bg-[#3B82F6] text-white border-[#3B82F6]'
                  : 'bg-[#0E1014] text-[#9CA3AF] border-[#262B36] hover:text-[#F4F4F2]'
              }`}
            >
              Todos
            </button>
            {seasonMonths.map((m) => {
              const active = selectedMonths.includes(m.month);
              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => toggleMonth(m.month)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                    active
                      ? 'bg-[#1E3A5F] text-[#93C5FD] border-[#3B82F6]'
                      : 'bg-[#0E1014] text-[#9CA3AF] border-[#262B36] hover:text-[#F4F4F2]'
                  }`}
                >
                  {m.short}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* KPIs acumulativos (Puntos, Cargas, Km Corridos, Km Bici) */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="odisea-card rounded-2xl p-3.5">
          <span className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            Puntos acumulados
          </span>
          <p className="text-2xl font-extrabold text-[#D4AF37] tabular-nums mt-1">
            {analytics.totalPoints}
          </p>
          <span className="text-[10px] text-[#9CA3AF] tabular-nums">
            {analytics.activityPoints} act.
            {analytics.bonusPoints > 0 ? ` + ${analytics.bonusPoints} bonos` : ''}
          </span>
        </div>

        <div className="odisea-card rounded-2xl p-3.5">
          <span className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            Cargas totales
          </span>
          <p className="text-2xl font-extrabold text-[#F4F4F2] tabular-nums mt-1">
            {analytics.totalSessions}
          </p>
          <span className="text-[10px] text-[#9CA3AF]">actividades registradas</span>
        </div>

        <div className="odisea-card rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            <Footprints className="w-3.5 h-3.5 text-[#C9A45C]" />
            Km Corridos
          </div>
          <p className="text-xl font-extrabold text-[#F4F4F2] tabular-nums mt-1">
            {analytics.totalRunningKm} <span className="text-xs font-medium text-[#9CA3AF]">km</span>
          </p>
          <span className="text-[10px] text-[#9CA3AF] truncate block">
            {analytics.longestRun
              ? `Máx: ${analytics.longestRun.km} km (${analytics.longestRun.label})`
              : 'Sin corridas aún'}
          </span>
        </div>

        <div className="odisea-card rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            <Bike className="w-3.5 h-3.5 text-[#3B82F6]" />
            Km en Bici
          </div>
          <p className="text-xl font-extrabold text-[#F4F4F2] tabular-nums mt-1">
            {analytics.totalCyclingKm} <span className="text-xs font-medium text-[#9CA3AF]">km</span>
          </p>
          <span className="text-[10px] text-[#9CA3AF] truncate block">
            {analytics.longestRide
              ? `Máx: ${analytics.longestRide.km} km (${analytics.longestRide.label})`
              : 'Sin rodadas aún'}
          </span>
        </div>
      </section>

      {/* Gráfico de Progreso Acumulativo (multi-línea) */}
      <section className="odisea-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#D4AF37]" />
            <h2 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#C9A45C]">
              Progreso Acumulativo · {scope === 'jugadores' ? 'Jugadores' : 'Clanes'}
            </h2>
          </div>
          {highlightedEntityId && (
            <button
              type="button"
              onClick={() => setHighlightedEntityId(null)}
              className="text-[10px] text-[#9CA3AF] hover:text-[#F4F4F2]"
            >
              Ver todas
            </button>
          )}
        </div>

        {analytics.timelineDates.length <= 1 ? (
          <p className="text-xs text-[#9CA3AF] py-8 text-center">
            Aún no hay puntos cargados en el período seleccionado para trazar la curva.
          </p>
        ) : (
          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto block"
              role="img"
              aria-label="Gráfico de puntos acumulativos"
            >
              {/* Grilla horizontal y valores del eje Y */}
              {yTicks.map((tick) => {
                const y = toY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="#262B36"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#9CA3AF"
                      fontSize="10"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Eje vertical */}
              <line
                x1={padL}
                y1={padT}
                x2={padL}
                y2={padT + plotH}
                stroke="#3A4152"
                strokeWidth="1.2"
              />

              {/* Etiquetas de mes en el eje X */}
              {xTickIndices.map((t, i) => {
                // Evitar solapamiento cuando hay muchos meses
                if (xTickIndices.length > 7 && i % 2 === 1 && i !== xTickIndices.length - 1) {
                  return null;
                }
                return (
                  <text
                    key={`${t.label}-${t.idx}`}
                    x={toX(t.idx)}
                    y={chartH - 6}
                    textAnchor="middle"
                    fill="#9CA3AF"
                    fontSize="10"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {t.label}
                  </text>
                );
              })}

              {/* Líneas acumulativas por jugador o clan */}
              {analytics.entities.map((entity) => {
                const isDimmed =
                  highlightedEntityId !== null && highlightedEntityId !== entity.id;
                const isFocused = highlightedEntityId === entity.id;
                const pointsAttr = entity.cumulativeSeries
                  .map((val, idx) => `${toX(idx).toFixed(1)},${toY(val).toFixed(1)}`)
                  .join(' ');
                const lastIdx = entity.cumulativeSeries.length - 1;
                const lastVal = entity.cumulativeSeries[lastIdx] ?? 0;

                return (
                  <g key={entity.id} opacity={isDimmed ? 0.16 : 1}>
                    <polyline
                      fill="none"
                      stroke={entity.color}
                      strokeWidth={isFocused ? 3.2 : 2.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={pointsAttr}
                    />
                    <circle
                      cx={toX(lastIdx)}
                      cy={toY(lastVal)}
                      r={isFocused ? 4.2 : 3}
                      fill={entity.color}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* Leyenda interactiva */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {analytics.entities.map((entity) => {
            const active = highlightedEntityId === entity.id;
            return (
              <button
                key={entity.id}
                type="button"
                onClick={() =>
                  setHighlightedEntityId(active ? null : entity.id)
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] border transition-all ${
                  active
                    ? 'bg-[#0E1014] border-[#D4AF37] text-[#F4F4F2]'
                    : 'bg-[#0E1014]/70 border-[#262B36] text-[#D1D5DB] hover:border-[#3A4152]'
                }`}
              >
                <span
                  className="w-3 h-1 rounded-full shrink-0"
                  style={{ backgroundColor: entity.color }}
                />
                <span className="font-semibold truncate max-w-[110px]">{entity.label}</span>
                <span className="text-[10px] text-[#9CA3AF] tabular-nums">
                  {entity.finalPoints}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Mapa de Calor: Constancia mes a mes */}
      <section className="odisea-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Grid3X3 className="w-4 h-4 text-[#D4AF37]" />
            <h2 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#C9A45C]">
              Constancia Mes a Mes
            </h2>
          </div>

          <div className="inline-flex p-0.5 rounded-lg bg-[#0E1014] border border-[#262B36]">
            <button
              type="button"
              onClick={() => setHeatmapMetric('cargas')}
              className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition-colors ${
                heatmapMetric === 'cargas'
                  ? 'bg-[#171A21] text-[#D4AF37]'
                  : 'text-[#9CA3AF] hover:text-[#F4F4F2]'
              }`}
            >
              Cargas
            </button>
            <button
              type="button"
              onClick={() => setHeatmapMetric('puntos')}
              className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition-colors ${
                heatmapMetric === 'puntos'
                  ? 'bg-[#171A21] text-[#D4AF37]'
                  : 'text-[#9CA3AF] hover:text-[#F4F4F2]'
              }`}
            >
              Puntos
            </button>
          </div>
        </div>

        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full border-separate border-spacing-1 text-[11px] tabular-nums">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-[#171A21] text-left px-2 py-1.5 font-semibold text-[#9CA3AF] rounded-md">
                  {scope === 'jugadores' ? 'Jugador' : 'Clan'}
                </th>
                {analytics.activeMonthsList.map((m) => (
                  <th
                    key={m.month}
                    className="px-2 py-1.5 text-center font-semibold text-[#9CA3AF] min-w-[40px]"
                  >
                    {m.short}
                  </th>
                ))}
                <th className="px-2 py-1.5 text-center font-bold text-[#D4AF37] min-w-[44px]">
                  Tot.
                </th>
              </tr>
            </thead>
            <tbody>
              {analytics.entities.map((entity) => {
                const rowTotal =
                  heatmapMetric === 'cargas' ? entity.totalCount : entity.totalPoints;
                return (
                  <tr key={entity.id}>
                    <td className="sticky left-0 z-10 bg-[#171A21] pr-1.5">
                      {entity.isPlayer ? (
                        <button
                          type="button"
                          onClick={() => onSelectPlayer(entity.id)}
                          className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-[#0E1014] border border-[#262B36] hover:border-[#C9A45C] text-left transition-colors"
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: entity.color }}
                          />
                          <span className="font-semibold text-[#F4F4F2] truncate max-w-[82px]">
                            {entity.label}
                          </span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-[#0E1014] border border-[#262B36]">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: entity.color }}
                          />
                          <span className="font-semibold text-[#F4F4F2] truncate max-w-[96px]">
                            {entity.label}
                          </span>
                        </div>
                      )}
                    </td>

                    {analytics.activeMonthsList.map((m) => {
                      const val =
                        heatmapMetric === 'cargas'
                          ? (entity.monthlyCounts[m.month] ?? 0)
                          : (entity.monthlyPoints[m.month] ?? 0);
                      const cell = getHeatmapCellStyle(val, analytics.heatmapMax);
                      return (
                        <td
                          key={m.month}
                          className="text-center font-bold py-1.5 px-1 rounded-md border border-white/5"
                          style={{ backgroundColor: cell.bg, color: cell.text }}
                        >
                          {val}
                        </td>
                      );
                    })}

                    <td className="text-center font-extrabold py-1.5 px-1.5 rounded-md bg-[#0E1014] border border-[#262B36] text-[#F4F4F2]">
                      {rowTotal}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Leyenda cromática */}
        <div className="flex items-center justify-end gap-3 text-[10px] text-[#9CA3AF]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#C2413B]/45" />
            Baja
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/40" />
            Media
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/45" />
            Alta
          </span>
        </div>
      </section>

      {/* Desglose por disciplina */}
      <section className="odisea-card rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center gap-1.5">
          <Award className="w-4 h-4 text-[#C9A45C]" />
          <h2 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#C9A45C]">
            Desglose por Disciplina
          </h2>
        </div>

        <div className="space-y-2">
          {ACTIVITY_TYPES.map((actType) => {
            const entry = analytics.byType[actType];
            const share =
              analytics.activityPoints > 0 && entry.points > 0
                ? Math.min(100, Math.round((entry.points / analytics.activityPoints) * 100))
                : 0;
            return (
              <div key={actType} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 text-[#F4F4F2] font-medium">
                    <ActivityTypeIcon type={actType} className="w-3.5 h-3.5 text-[#C9A45C]" />
                    {ACTIVITY_META[actType].label}
                    <span className="text-[10px] text-[#9CA3AF] tabular-nums">
                      ({entry.count} carg.)
                    </span>
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      entry.points < 0 ? 'text-[#FCA5A5]' : 'text-[#F4F4F2]'
                    }`}
                  >
                    {entry.points > 0 ? `+${entry.points}` : entry.points} pts
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#0E1014] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1E3A5F] to-[#C9A45C] transition-all duration-500"
                    style={{ width: `${share}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
