import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Lock, RotateCcw, ShieldCheck } from 'lucide-react';
import { useOdisea } from '../../context/OdiseaContext';
import {
  computeMonthlyStandings,
  getSeasonMonths,
  isDecemberAllowedForSeason,
  MONTHLY_BONUS_POINTS,
} from '../../engine/scoring';
import { LaurelIcon } from '../icons/OdiseaIcons';

interface MonthlyViewProps {
  onSelectPlayer: (playerId: string) => void;
  onGoToAdmin: () => void;
}

export const MonthlyView: React.FC<MonthlyViewProps> = ({ onSelectPlayer, onGoToAdmin }) => {
  const {
    state,
    seasonProgress,
    isAdminUnlocked,
    awardMonthlyBonus,
    revokeMonthlyBonus,
  } = useOdisea();

  const [selectedMonth, setSelectedMonth] = useState<number>(
    seasonProgress?.currentMonth ?? 10
  );
  const [closingModalOpen, setClosingModalOpen] = useState(false);
  const [chosenWinnerId, setChosenWinnerId] = useState<string>('');

  const monthlyStandings = useMemo(() => {
    if (!state) return [];
    return computeMonthlyStandings(
      state.players,
      state.teams,
      state.activities,
      state.monthly_bonuses,
      selectedMonth,
      state.season.year
    );
  }, [state, selectedMonth]);

  if (!state || !seasonProgress) return null;

  const seasonMonths = getSeasonMonths(state.season.year);
  const decAllowed = isDecemberAllowedForSeason(state.season.year);
  const monthMeta =
    seasonMonths.find((m) => m.month === selectedMonth) ?? seasonMonths[seasonMonths.length - 1];
  const existingBonus = state.monthly_bonuses.find(
    (b) => b.year === state.season.year && b.month === selectedMonth
  );
  const existingWinner = existingBonus
    ? state.players.find((p) => p.id === existingBonus.player_id)
    : null;

  const topScore = monthlyStandings[0]?.monthlyPoints ?? 0;
  const tiedLeaders = monthlyStandings.filter(
    (r) => r.rank === 1 && r.monthlyPoints > 0
  );
  const hasTopTie = tiedLeaders.length > 1;

  // Conteo total de coronas mensuales por jugador para el Salón de la Fama
  const crownRanking = state.players
    .map((p) => ({
      player: p,
      wins: state.monthly_bonuses.filter(
        (b) => b.year === state.season.year && b.player_id === p.id
      ).length,
    }))
    .filter((x) => x.wins > 0)
    .sort((a, b) => b.wins - a.wins);

  const openCloseMonthFlow = () => {
    const defaultWinner = existingBonus?.player_id ?? monthlyStandings[0]?.player.id ?? '';
    setChosenWinnerId(defaultWinner);
    setClosingModalOpen(true);
  };

  const handleConfirmAward = async () => {
    if (!chosenWinnerId) return;
    await awardMonthlyBonus(selectedMonth, chosenWinnerId);
    setClosingModalOpen(false);
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Título */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-epic text-lg font-bold text-[#F4F4F2]">
            Carrera Mensual · Bonus +{MONTHLY_BONUS_POINTS}
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Solo suman actividades y desafíos de ese mes calendario ({decAllowed ? 'Ene–Dic 2026 prueba' : 'Ene–Nov'})
          </p>
        </div>
      </div>

      {/* Selector horizontal de meses */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {seasonMonths.map((m) => {
          const isSelected = m.month === selectedMonth;
          const isClosed = state.monthly_bonuses.some(
            (b) => b.year === state.season.year && b.month === m.month
          );
          const isCurrent = m.month === seasonProgress.currentMonth;
          return (
            <button
              key={m.month}
              type="button"
              onClick={() => {
                setSelectedMonth(m.month);
                setClosingModalOpen(false);
              }}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold shrink-0 transition-all flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-[#D4AF37]/16 border-[#D4AF37] text-[#F5DFA0]'
                  : 'bg-[#171A21] border-[#262B36] text-[#9CA3AF] hover:text-[#F4F4F2]'
              }`}
            >
              <span>{m.short}</span>
              {isClosed ? (
                <LaurelIcon className="w-3.5 h-3.5 text-[#D4AF37]" />
              ) : isCurrent ? (
                <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Banner de estado del mes seleccionado */}
      <section
        className={`rounded-2xl p-4 ${
          existingBonus ? 'odisea-card-gold' : 'odisea-card'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#C9A45C]">
              {monthMeta.name} {state.season.year}
            </span>
            {existingWinner ? (
              <div className="mt-1 flex items-center gap-2">
                <LaurelIcon className="w-5 h-5 text-[#D4AF37] shrink-0" />
                <div>
                  <p className="text-sm font-bold text-[#F4F4F2]">
                    Ganador del mes: {existingWinner.name}
                  </p>
                  <p className="text-[11px] text-[#D4AF37]">
                    Bonus +10 pts acreditado en Individual y Constructores
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-1">
                <p className="text-sm font-bold text-[#F4F4F2]">
                  {topScore > 0
                    ? hasTopTie
                      ? `Empate en la punta (${topScore} pts)`
                      : `Lidera ${monthlyStandings[0].player.nickname} con ${topScore} pts`
                    : 'Mes sin actividades cargadas todavía'}
                </p>
                <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                  Al cerrar el mes, el 1° suma +10 pts al acumulado anual sin afectar el mes siguiente.
                </p>
              </div>
            )}
          </div>

          {existingBonus ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[10px] font-bold text-[#F5DFA0] shrink-0">
              <CheckCircle2 className="w-3 h-3" />
              Cerrado
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1E3A5F]/60 border border-[#3B82F6]/45 text-[10px] font-bold text-[#93C5FD] shrink-0">
              En juego
            </span>
          )}
        </div>

        {/* Acción Admin: Cerrar mes y otorgar Bonus +10 */}
        <div className="mt-3.5 pt-3 border-t border-[#262B36]/80 flex flex-wrap items-center justify-between gap-2">
          {isAdminUnlocked ? (
            <>
              <button
                type="button"
                onClick={openCloseMonthFlow}
                className="px-3.5 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E2BE4C] text-[#0E1014] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Award className="w-4 h-4" />
                {existingBonus
                  ? 'Cambiar ganador del Bonus +10'
                  : `Cerrar ${monthMeta.name} y otorgar Bonus +10`}
              </button>
              {existingBonus && (
                <button
                  type="button"
                  onClick={() => void revokeMonthlyBonus(selectedMonth)}
                  className="px-3 py-2 rounded-xl bg-[#0E1014] border border-[#262B36] hover:border-[#C2413B]/60 text-xs font-medium text-[#9CA3AF] hover:text-[#FCA5A5] inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reabrir mes
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onGoToAdmin}
              className="text-[11px] font-medium text-[#9CA3AF] hover:text-[#C9A45C] inline-flex items-center gap-1.5 transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-[#C9A45C]" />
              Desbloqueá Modo Admin en Reglas para cerrar mes y otorgar Bonus +10
            </button>
          )}
        </div>

        {/* Selector inline para elegir ganador (incluye soporte para empate mensual) */}
        {closingModalOpen && isAdminUnlocked && (
          <div className="mt-3.5 rounded-xl bg-[#0E1014] border border-[#C9A45C]/45 p-3.5 space-y-3 animate-fade-up">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5DFA0]">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              {hasTopTie
                ? 'Empate mensual detectado · elegí al ganador del Bonus +10'
                : `Confirmar ganador de ${monthMeta.name} (+10 pts)`}
            </div>
            <select
              value={chosenWinnerId}
              onChange={(e) => setChosenWinnerId(e.target.value)}
              className="w-full rounded-lg bg-[#171A21] border border-[#262B36] px-3 py-2 text-xs text-[#F4F4F2] focus:outline-none focus:border-[#D4AF37]"
            >
              {monthlyStandings.map((row) => (
                <option key={row.player.id} value={row.player.id}>
                  {row.rank}° — {row.player.name} ({row.monthlyPoints} pts en {monthMeta.short})
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setClosingModalOpen(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-[#9CA3AF] hover:text-[#F4F4F2]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmAward()}
                className="px-3.5 py-1.5 rounded-lg bg-[#D4AF37] text-[#0E1014] text-xs font-bold"
              >
                Otorgar +10 pts
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Tabla exclusiva del mes seleccionado */}
      <section className="odisea-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#262B36] flex items-center justify-between">
          <h2 className="font-epic text-xs font-semibold uppercase tracking-[0.14em] text-[#9CA3AF]">
            Ranking exclusivo · {monthMeta.name}
          </h2>
          <span className="text-[11px] text-[#9CA3AF]">Sin bonos previos</span>
        </div>

        <div className="divide-y divide-[#262B36]/75">
          {monthlyStandings.map((row) => {
            const pct = topScore > 0 ? Math.round((row.monthlyPoints / topScore) * 100) : 0;
            return (
              <button
                key={row.player.id}
                type="button"
                onClick={() => onSelectPlayer(row.player.id)}
                className="w-full px-4 py-3 text-left hover:bg-[#1D212B]/65 transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className={`w-6 text-center font-epic text-sm font-bold tabular-nums shrink-0 ${
                      row.rank === 1 && row.monthlyPoints > 0
                        ? 'text-[#D4AF37]'
                        : 'text-[#9CA3AF]'
                    }`}
                  >
                    {row.rank}°
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-semibold text-[#F4F4F2] truncate">
                        {row.player.name}
                      </span>
                      {row.hasWonBonus && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#D4AF37]/18 border border-[#D4AF37]/45 text-[10px] font-bold text-[#F5DFA0]">
                          <LaurelIcon className="w-3 h-3 text-[#D4AF37]" />
                          +10
                        </span>
                      )}
                      {row.isTied && row.rank === 1 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/45 text-amber-200 font-semibold">
                          🥊 Empate
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 max-w-[160px] rounded-full bg-[#0E1014] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              row.rank === 1 ? '#D4AF37' : row.team.color_accent,
                          }}
                        />
                      </div>
                      <span className="text-[10px] text-[#9CA3AF] tabular-nums">
                        {row.activitiesCount} carg.
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-base font-extrabold text-[#F4F4F2] tabular-nums">
                    {row.monthlyPoints}
                  </span>
                  <span className="text-[10px] text-[#9CA3AF] block">pts</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Salón de la Fama Mensual */}
      <section className="odisea-card rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LaurelIcon className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="font-epic text-sm font-bold text-[#F4F4F2]">
              Salón de la Fama Mensual
            </h2>
          </div>
          <span className="text-[11px] text-[#C9A45C] font-semibold tabular-nums">
            {state.monthly_bonuses.filter((b) => b.year === state.season.year).length} / {seasonMonths.length} cerrados
          </span>
        </div>

        {/* Resumen de coronas por jugador */}
        {crownRanking.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {crownRanking.map(({ player, wins }) => (
              <button
                key={player.id}
                type="button"
                onClick={() => onSelectPlayer(player.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0E1014] border border-[#C9A45C]/35 text-[11px] hover:border-[#D4AF37] transition-colors"
              >
                <span className="font-semibold text-[#F4F4F2]">{player.nickname}</span>
                <span className="text-[#D4AF37] font-bold tabular-nums">
                  ×{wins} (+{wins * 10})
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {seasonMonths.map((m) => {
            const bonus = state.monthly_bonuses.find(
              (b) => b.year === state.season.year && b.month === m.month
            );
            const winner = bonus
              ? state.players.find((p) => p.id === bonus.player_id)
              : null;

            return (
              <button
                key={m.month}
                type="button"
                onClick={() => setSelectedMonth(m.month)}
                className={`rounded-xl p-2.5 text-left border transition-colors ${
                  bonus
                    ? 'bg-[#D4AF37]/8 border-[#C9A45C]/35 hover:border-[#D4AF37]'
                    : 'bg-[#0E1014]/65 border-[#262B36] hover:border-[#3A4152]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                    {m.name}
                  </span>
                  {bonus && <LaurelIcon className="w-3.5 h-3.5 text-[#D4AF37]" />}
                </div>
                {winner ? (
                  <div className="mt-1">
                    <p className="text-xs font-bold text-[#F4F4F2] truncate">{winner.nickname}</p>
                    <p className="text-[10px] font-semibold text-[#D4AF37] tabular-nums">+10 pts</p>
                  </div>
                ) : (
                  <p className="mt-1.5 text-[11px] text-[#9CA3AF]/60 italic">Pendiente</p>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
