import React, { useMemo, useState } from 'react';
import {
  Bike,
  Footprints,
  Shield,
  Target,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useOdisea } from '../../context/OdiseaContext';
import {
  ACTIVITY_META,
  computeClanProfileStats,
  formatDisplayDate,
  isDecemberAllowedForSeason,
} from '../../engine/scoring';
import type { ActivityType } from '../../types/odisea';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { ActivityTypeIcon, LaurelIcon } from '../icons/OdiseaIcons';

interface ClanProfileModalProps {
  teamId: string | null;
  onClose: () => void;
  onSelectPlayer: (playerId: string) => void;
}

const BREAKDOWN_ORDER: ActivityType[] = ['gym', 'entreno', 'correr', 'bici', 'desafio'];

export const ClanProfileModal: React.FC<ClanProfileModalProps> = ({
  teamId,
  onClose,
  onSelectPlayer,
}) => {
  const { state, constructorStandings, seasonProgress } = useOdisea();
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | null>(null);

  const stats = useMemo(() => {
    if (!teamId || !state) return null;
    return computeClanProfileStats(
      teamId,
      constructorStandings,
      state.activities,
      state.monthly_bonuses,
      state.season.year,
      state.season.reference_date
    );
  }, [teamId, state, constructorStandings]);

  if (!teamId || !stats || !seasonProgress || !state) return null;

  const { standing } = stats;
  const maxMonthPts = Math.max(
    40,
    ...stats.monthlyEvolution.map((m) => m.activityPoints + m.bonusPoints)
  );
  const activeMonthPoint =
    selectedMonthIdx !== null ? stats.monthlyEvolution[selectedMonthIdx] : null;
  const decAllowed = isDecemberAllowedForSeason(state.season.year);
  const playerMap = new Map(state.players.map((p) => [p.id, p]));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Estadísticas de ${standing.team.name}`}
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#0E1014] border-t sm:border border-[#262B36] shadow-2xl animate-modal-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Banner superior del Clan (misma proporción exacta 900x320 del editor) */}
        {standing.team.banner_url ? (
          <div
            style={{ aspectRatio: '900 / 320' }}
            className="relative w-full overflow-hidden border-b border-[#262B36]"
          >
            <img
              src={standing.team.banner_url}
              alt={`Banner de ${standing.team.name}`}
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(14,16,20,0.35) 0%, rgba(14,16,20,0.92) 100%)',
              }}
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar perfil de clan"
              className="absolute top-3.5 right-3.5 p-2 rounded-xl bg-[#0E1014]/80 backdrop-blur-md border border-[#262B36] text-[#F4F4F2]"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3.5 left-5 right-5 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: standing.team.color_accent }}
                  />
                  <h2 className="font-epic text-lg font-bold text-[#F4F4F2] truncate">
                    {standing.team.name}
                  </h2>
                </div>
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#171A21]/90 border border-[#262B36] text-[10px] font-bold text-[#D4AF37] tabular-nums">
                  {standing.rank}° en Clanes
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="sticky top-0 z-10 bg-[#0E1014]/95 backdrop-blur-md px-5 py-4 border-b border-[#262B36] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center border shrink-0"
                style={{
                  backgroundColor: `${standing.team.color_accent}22`,
                  borderColor: `${standing.team.color_accent}70`,
                }}
              >
                <Shield className="w-5 h-5" style={{ color: standing.team.color_accent }} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-epic text-base font-bold text-[#F4F4F2] truncate">
                    {standing.team.name}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-[#171A21] border border-[#262B36] text-[10px] font-bold text-[#D4AF37] tabular-nums shrink-0">
                    {standing.rank}° puesto
                  </span>
                </div>
                <p className="text-xs text-[#9CA3AF] mt-0.5">
                  {standing.members.map((m) => m.player.nickname).join(' & ')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar perfil de clan"
              className="p-2 rounded-xl bg-[#171A21] border border-[#262B36] text-[#9CA3AF] hover:text-[#F4F4F2]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-5 space-y-4">
          {/* Integrantes del Clan */}
          <div className="grid grid-cols-2 gap-2.5">
            {standing.members.map((member) => {
              const sharePct =
                standing.totalPoints > 0
                  ? Math.round((member.totalPoints / standing.totalPoints) * 100)
                  : 50;
              return (
                <button
                  key={member.player.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectPlayer(member.player.id);
                  }}
                  className="odisea-card rounded-xl p-3 text-left hover:border-[#C9A45C]/55 transition-colors flex items-center gap-2.5"
                >
                  <PlayerAvatar
                    player={member.player}
                    accentColor={standing.team.color_accent}
                    size="sm"
                    borderWidth="2"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#F4F4F2] truncate">
                      {member.player.nickname}
                    </p>
                    <p className="text-[11px] font-bold text-[#D4AF37] tabular-nums">
                      {member.totalPoints} pts{' '}
                      <span className="text-[10px] font-normal text-[#9CA3AF]">({sharePct}%)</span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* KPIs principales del Clan */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="odisea-card rounded-xl p-3 text-center">
              <span className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                Puntaje total
              </span>
              <p className="text-2xl font-extrabold text-[#F4F4F2] tabular-nums mt-0.5">
                {standing.totalPoints}
              </p>
              <span className="text-[10px] text-[#C9A45C] tabular-nums">
                {standing.members.reduce((s, m) => s + m.activitiesCount, 0)} cargas
              </span>
            </div>

            <div className="odisea-card rounded-xl p-3 text-center">
              <span className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                Proyección
              </span>
              <p
                className={`text-2xl font-extrabold tabular-nums mt-0.5 ${
                  stats.projectedAnnual >= stats.goalTarget
                    ? 'text-emerald-400'
                    : 'text-[#E5736E]'
                }`}
              >
                {stats.projectedAnnual}
              </p>
              <span className="text-[10px] text-[#9CA3AF]">al 30 Nov</span>
            </div>

            <div className="odisea-card rounded-xl p-3 text-center">
              <span className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                Coronas Mes
              </span>
              <p className="text-2xl font-extrabold text-[#D4AF37] tabular-nums mt-0.5 flex items-center justify-center gap-1">
                <LaurelIcon className="w-5 h-5" />
                {stats.monthlyWinsCount}
              </p>
              <span className="text-[10px] text-[#9CA3AF] tabular-nums">
                +{standing.bonusPoints} pts bonus
              </span>
            </div>
          </div>

          {/* Objetivo mínimo conjunto del Clan (1440 pts) */}
          <div className="odisea-card rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F2]">
                <Target className="w-4 h-4 text-[#C9A45C]" />
                Objetivo anual del Clan ({stats.goalTarget} pts)
              </div>
              <span className="text-xs font-bold text-[#D4AF37] tabular-nums">
                {stats.goalProgressPct}%
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-[#0E1014] border border-[#262B36] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1E3A5F] via-[#3B82F6] to-[#D4AF37]"
                style={{ width: `${stats.goalProgressPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span
                className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                  stats.paceStatus === 'ahead'
                    ? 'text-emerald-400'
                    : stats.paceStatus === 'on_track'
                      ? 'text-[#60A5FA]'
                      : 'text-[#E5736E]'
                }`}
              >
                {stats.paceStatus === 'ahead' ? (
                  <>
                    <TrendingUp className="w-3.5 h-3.5" />
                    Adelantados +{stats.paceDiff} pts vs ritmo hoy
                  </>
                ) : stats.paceStatus === 'on_track' ? (
                  'Al día con el ritmo esperado'
                ) : (
                  <>
                    <TrendingDown className="w-3.5 h-3.5" />
                    Atrasados {stats.paceDiff} pts vs ritmo hoy
                  </>
                )}
              </span>
              <span className="text-[#9CA3AF] tabular-nums">
                Faltan {Math.max(0, stats.goalTarget - standing.totalPoints)} pts
              </span>
            </div>
          </div>

          {/* Gráfico de evolución mensual del Clan */}
          <div className="odisea-card rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#C9A45C]">
                Evolución Mensual ({decAllowed ? 'Ene–Dic' : 'Ene–Nov'})
              </h3>
              <span className="text-[11px] text-[#9CA3AF] tabular-nums">
                {activeMonthPoint
                  ? `${activeMonthPoint.shortLabel}: ${activeMonthPoint.activityPoints} pts${
                      activeMonthPoint.bonusPoints > 0
                        ? ` +${activeMonthPoint.bonusPoints} bon`
                        : ''
                    } (Acum: ${activeMonthPoint.cumulativePoints})`
                  : 'Tocá una barra para detalle'}
              </span>
            </div>

            <div
              className={`grid gap-1.5 items-end h-36 pt-3 ${
                stats.monthlyEvolution.length === 12 ? 'grid-cols-12' : 'grid-cols-11'
              }`}
            >
              {stats.monthlyEvolution.map((m, idx) => {
                const totalM = m.activityPoints + m.bonusPoints;
                const heightPct =
                  totalM > 0 ? Math.max(8, Math.round((totalM / maxMonthPts) * 100)) : 3;
                const isSelected = selectedMonthIdx === idx;
                return (
                  <button
                    key={m.month}
                    type="button"
                    onClick={() => setSelectedMonthIdx(isSelected ? null : idx)}
                    className="flex flex-col items-center gap-1 h-full justify-end group"
                  >
                    <span className="text-[9px] font-bold text-[#9CA3AF] group-hover:text-[#F4F4F2] tabular-nums">
                      {totalM > 0 ? totalM : ''}
                    </span>
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        className={`w-full max-w-[22px] rounded-t-md transition-all duration-300 ${
                          m.wonMonth
                            ? 'bg-gradient-to-t from-[#C9A45C] to-[#F2D16B]'
                            : isSelected
                              ? 'bg-[#3B82F6]'
                              : totalM > 0
                                ? 'bg-[#1E3A5F] group-hover:bg-[#3B82F6]/80'
                                : 'bg-[#262B36]/50'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`text-[9px] font-semibold ${
                        m.wonMonth
                          ? 'text-[#D4AF37]'
                          : isSelected
                            ? 'text-[#F4F4F2]'
                            : 'text-[#9CA3AF]'
                      }`}
                    >
                      {m.shortLabel.slice(0, 3)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Km acumulados del Clan */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="odisea-card rounded-xl p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#9CA3AF]">
                <Footprints className="w-4 h-4 text-[#C9A45C]" />
                Km Corridos
              </div>
              <p className="text-xl font-extrabold text-[#F4F4F2] tabular-nums mt-1">
                {stats.totalRunningKm}{' '}
                <span className="text-xs font-medium text-[#9CA3AF]">km</span>
              </p>
              <p className="text-[10px] text-[#9CA3AF] mt-0.5 tabular-nums">
                Mayor salida: {stats.longestRunKm} km
              </p>
            </div>

            <div className="odisea-card rounded-xl p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#9CA3AF]">
                <Bike className="w-4 h-4 text-[#3B82F6]" />
                Km en Bici
              </div>
              <p className="text-xl font-extrabold text-[#F4F4F2] tabular-nums mt-1">
                {stats.totalCyclingKm}{' '}
                <span className="text-xs font-medium text-[#9CA3AF]">km</span>
              </p>
              <p className="text-[10px] text-[#9CA3AF] mt-0.5 tabular-nums">
                Mayor rodada: {stats.longestRideKm} km
              </p>
            </div>
          </div>

          {/* Desglose por disciplina */}
          <div className="odisea-card rounded-2xl p-4 space-y-2.5">
            <h3 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#C9A45C]">
              Desglose por Actividad
            </h3>
            <div className="space-y-2">
              {BREAKDOWN_ORDER.map((actType) => {
                const entry = stats.breakdownByType[actType];
                const share =
                  standing.totalPoints > 0 && entry.points > 0
                    ? Math.min(100, Math.round((entry.points / standing.totalPoints) * 100))
                    : 0;
                return (
                  <div key={actType} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 text-[#F4F4F2] font-medium">
                        <ActivityTypeIcon type={actType} className="w-3.5 h-3.5 text-[#C9A45C]" />
                        {ACTIVITY_META[actType].label}
                        <span className="text-[10px] text-[#9CA3AF] tabular-nums">
                          ({entry.count})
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
                        className="h-full rounded-full bg-gradient-to-r from-[#1E3A5F] to-[#C9A45C]"
                        style={{ width: `${share}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actividad reciente del Clan */}
          {stats.recentActivities.length > 0 && (
            <div className="odisea-card rounded-2xl p-4 space-y-2.5">
              <h3 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#9CA3AF]">
                Actividad Reciente del Clan
              </h3>
              <div className="divide-y divide-[#262B36]/75">
                {stats.recentActivities.slice(0, 6).map((act) => {
                  const author = playerMap.get(act.player_id);
                  return (
                    <div
                      key={act.id}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[#F4F4F2]">
                          {author?.nickname ?? 'Jugador'} · {ACTIVITY_META[act.type].label}
                          {act.distance_km != null ? ` · ${act.distance_km} km` : ''}
                        </span>
                        {act.notes && (
                          <p className="text-[11px] text-[#9CA3AF] truncate">{act.notes}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <span
                          className={`font-bold ${
                            act.points < 0 ? 'text-[#FCA5A5]' : 'text-[#D4AF37]'
                          }`}
                        >
                          {act.points > 0 ? `+${act.points}` : act.points}
                        </span>
                        <span className="block text-[10px] text-[#9CA3AF]">
                          {formatDisplayDate(act.date)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
