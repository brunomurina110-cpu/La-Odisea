import React, { useMemo, useState } from 'react';
import { Award, BarChart3, Bike, Calendar, Footprints, Flame, Users } from 'lucide-react';
import { useOdisea } from '../../context/OdiseaContext';
import {
  ACTIVITY_META,
  getSeasonMonths,
  isValidCompetitionDate,
  parseIsoDate,
} from '../../engine/scoring';
import type { ActivityType } from '../../types/odisea';
import { ActivityTypeIcon, LaurelIcon } from '../icons/OdiseaIcons';

interface StatsViewProps {
  onSelectPlayer: (playerId: string) => void;
}

const ACTIVITY_TYPES: ActivityType[] = ['gym', 'entreno', 'correr', 'bici', 'desafio'];

export const StatsView: React.FC<StatsViewProps> = ({ onSelectPlayer }) => {
  const { state } = useOdisea();
  // Arrays vacíos significan "Todos"
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [selectedMonths, setSelectedMonths] = useState<number[]>([]);

  const seasonMonths = useMemo(
    () => (state ? getSeasonMonths(state.season.year) : []),
    [state]
  );

  const togglePlayer = (id: string) => {
    setSelectedPlayerIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const toggleMonth = (month: number) => {
    setSelectedMonths((prev) =>
      prev.includes(month) ? prev.filter((m) => m !== month) : [...prev, month]
    );
  };

  const analytics = useMemo(() => {
    if (!state) return null;

    const activePlayerIds =
      selectedPlayerIds.length > 0
        ? new Set(selectedPlayerIds)
        : new Set(state.players.map((p) => p.id));

    const activeMonths =
      selectedMonths.length > 0
        ? new Set(selectedMonths)
        : new Set(seasonMonths.map((m) => m.month));

    const teamMap = new Map(state.teams.map((t) => [t.id, t]));
    const playerMap = new Map(state.players.map((p) => [p.id, p]));

    const filteredActivities = state.activities.filter((a) => {
      if (!isValidCompetitionDate(a.date, state.season.year)) return false;
      if (!activePlayerIds.has(a.player_id)) return false;
      const parsed = parseIsoDate(a.date);
      return parsed !== null && activeMonths.has(parsed.month);
    });

    const filteredBonuses = state.monthly_bonuses.filter(
      (b) =>
        b.year === state.season.year &&
        activePlayerIds.has(b.player_id) &&
        activeMonths.has(b.month)
    );

    const activityPoints = filteredActivities.reduce((s, a) => s + a.points, 0);
    const bonusPoints = filteredBonuses.reduce((s, b) => s + b.points, 0);
    const totalPoints = activityPoints + bonusPoints;
    const totalSessions = filteredActivities.length;

    let totalRunningKm = 0;
    let totalCyclingKm = 0;
    let longestRun: { km: number; playerName: string } | null = null;
    let longestRide: { km: number; playerName: string } | null = null;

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
          longestRun = { km: act.distance_km, playerName: pName };
        }
      }
      if (act.type === 'bici' && act.distance_km) {
        totalCyclingKm += act.distance_km;
        if (!longestRide || act.distance_km > longestRide.km) {
          longestRide = { km: act.distance_km, playerName: pName };
        }
      }
    }

    // Comparativa por jugador seleccionado
    const playerRows = state.players
      .filter((p) => activePlayerIds.has(p.id))
      .map((player) => {
        const pActs = filteredActivities.filter((a) => a.player_id === player.id);
        const pBon = filteredBonuses.filter((b) => b.player_id === player.id);
        const pts = pActs.reduce((s, a) => s + a.points, 0) + pBon.reduce((s, b) => s + b.points, 0);
        const runKm = pActs
          .filter((a) => a.type === 'correr')
          .reduce((s, a) => s + (a.distance_km ?? 0), 0);
        const bikeKm = pActs
          .filter((a) => a.type === 'bici')
          .reduce((s, a) => s + (a.distance_km ?? 0), 0);
        const team = player.team_id ? teamMap.get(player.team_id) : undefined;

        return {
          player,
          accent: team?.color_accent ?? '#64748B',
          points: pts,
          sessions: pActs.length,
          bonuses: pBon.length,
          runKm: Math.round(runKm * 10) / 10,
          bikeKm: Math.round(bikeKm * 10) / 10,
        };
      })
      .sort((a, b) => b.points - a.points || a.player.nickname.localeCompare(b.player.nickname));

    // Evolución por mes seleccionado
    const monthlySeries = seasonMonths
      .filter((m) => activeMonths.has(m.month))
      .map((m) => {
        const mActs = filteredActivities.filter((a) => parseIsoDate(a.date)?.month === m.month);
        const mBons = filteredBonuses.filter((b) => b.month === m.month);
        const pts = mActs.reduce((s, a) => s + a.points, 0) + mBons.reduce((s, b) => s + b.points, 0);
        return {
          month: m.month,
          short: m.short,
          name: m.name,
          points: pts,
          sessions: mActs.length,
        };
      });

    // Mes con más puntos
    const bestMonth = monthlySeries.reduce<(typeof monthlySeries)[number] | null>(
      (best, cur) => (!best || cur.points > best.points ? cur : best),
      null
    );

    return {
      totalPoints,
      activityPoints,
      bonusPoints,
      totalSessions,
      totalRunningKm: Math.round(totalRunningKm * 10) / 10,
      totalCyclingKm: Math.round(totalCyclingKm * 10) / 10,
      longestRun,
      longestRide,
      bestMonth: bestMonth && bestMonth.points > 0 ? bestMonth : null,
      byType,
      playerRows,
      monthlySeries,
    };
  }, [state, selectedPlayerIds, selectedMonths, seasonMonths]);

  if (!state || !analytics) return null;

  const maxPlayerPts = Math.max(1, ...analytics.playerRows.map((r) => r.points));
  const maxMonthPts = Math.max(1, ...analytics.monthlySeries.map((m) => m.points));

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Título */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-epic text-lg font-bold text-[#F4F4F2] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#D4AF37]" />
            Estadísticas
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Combiná uno o varios jugadores y meses para comparar métricas
          </p>
        </div>
        {(selectedPlayerIds.length > 0 || selectedMonths.length > 0) && (
          <button
            type="button"
            onClick={() => {
              setSelectedPlayerIds([]);
              setSelectedMonths([]);
            }}
            className="text-[11px] font-semibold text-[#C9A45C] hover:text-[#F5DFA0] shrink-0"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {/* Filtros multi-selección: Usuarios + Meses */}
      <section className="odisea-card rounded-2xl p-3.5 space-y-3">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C9A45C]">
              <Users className="w-3.5 h-3.5" />
              Jugadores ({selectedPlayerIds.length === 0 ? 'Todos' : selectedPlayerIds.length})
            </span>
          </div>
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

        <div className="pt-2 border-t border-[#262B36]/80">
          <div className="flex items-center justify-between mb-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C9A45C]">
              <Calendar className="w-3.5 h-3.5" />
              Meses ({selectedMonths.length === 0 ? 'Todos' : selectedMonths.length})
            </span>
          </div>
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

      {/* KPIs principales del filtro */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="odisea-card rounded-2xl p-3.5">
          <span className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            Puntos en selección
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
              ? `Máx: ${analytics.longestRun.km} km (${analytics.longestRun.playerName})`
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
              ? `Máx: ${analytics.longestRide.km} km (${analytics.longestRide.playerName})`
              : 'Sin rodadas aún'}
          </span>
        </div>
      </section>

      {/* Comparativa entre jugadores seleccionados */}
      <section className="odisea-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#C9A45C]">
            Comparativa por Jugador
          </h2>
          <span className="text-[11px] text-[#9CA3AF]">Tocá para abrir perfil</span>
        </div>

        <div className="space-y-2.5">
          {analytics.playerRows.map((row, idx) => {
            const pct = row.points > 0 ? Math.max(4, Math.round((row.points / maxPlayerPts) * 100)) : 0;
            return (
              <button
                key={row.player.id}
                type="button"
                onClick={() => onSelectPlayer(row.player.id)}
                className="w-full text-left group space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-bold text-[#9CA3AF] w-5 tabular-nums">
                      {idx + 1}°
                    </span>
                    <span className="font-semibold text-[#F4F4F2] group-hover:text-[#D4AF37] transition-colors truncate">
                      {row.player.nickname}
                    </span>
                    {row.bonuses > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-[#D4AF37] font-bold tabular-nums">
                        <LaurelIcon className="w-3 h-3" />
                        {row.bonuses}
                      </span>
                    )}
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <span className="font-extrabold text-[#F4F4F2]">{row.points} pts</span>
                    <span className="text-[10px] text-[#9CA3AF] ml-1.5">
                      ({row.sessions} carg.)
                    </span>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-[#0E1014] overflow-hidden border border-[#262B36]/80">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: idx === 0 && row.points > 0 ? '#D4AF37' : row.accent,
                    }}
                  />
                </div>
                {(row.runKm > 0 || row.bikeKm > 0) && (
                  <div className="flex gap-3 pl-7 text-[10px] text-[#9CA3AF] tabular-nums">
                    {row.runKm > 0 && <span>Correr: {row.runKm} km</span>}
                    {row.bikeKm > 0 && <span>Bici: {row.bikeKm} km</span>}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Evolución por mes seleccionado */}
      {analytics.monthlySeries.length > 0 && (
        <section className="odisea-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#C9A45C]">
              Puntos por Mes
            </h2>
            {analytics.bestMonth && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#D4AF37] font-semibold tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                Pico: {analytics.bestMonth.short} ({analytics.bestMonth.points} pts)
              </span>
            )}
          </div>

          <div
            className="grid gap-1.5 items-end h-36 pt-3"
            style={{
              gridTemplateColumns: `repeat(${analytics.monthlySeries.length}, minmax(0, 1fr))`,
            }}
          >
            {analytics.monthlySeries.map((m) => {
              const heightPct =
                m.points > 0 ? Math.max(8, Math.round((m.points / maxMonthPts) * 100)) : 3;
              const isPeak = analytics.bestMonth?.month === m.month;
              return (
                <div key={m.month} className="flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[9px] font-bold text-[#9CA3AF] tabular-nums">
                    {m.points > 0 ? m.points : ''}
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[26px] rounded-t-md transition-all duration-500 ${
                        isPeak
                          ? 'bg-gradient-to-t from-[#C9A45C] to-[#F2D16B]'
                          : m.points > 0
                            ? 'bg-gradient-to-t from-[#1E3A5F] to-[#3B82F6]'
                            : 'bg-[#262B36]/50'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[9px] font-semibold text-[#9CA3AF]">{m.short}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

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
