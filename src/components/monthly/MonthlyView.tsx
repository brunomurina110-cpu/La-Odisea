import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Lock, RotateCcw, ShieldCheck } from 'lucide-react';
import { useOdisea } from '../../context/OdiseaContext';
import { computeMonthlyStandings, getSeasonMonths } from '../../engine/scoring';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { LaurelIcon } from '../icons/OdiseaIcons';

interface MonthlyViewProps {
  onSelectPlayer: (playerId: string) => void;
  onGoToAdmin: () => void;
}

export const MonthlyView: React.FC<MonthlyViewProps> = ({ onSelectPlayer, onGoToAdmin }) => {
  const {
    state,
    currentPlayer,
    seasonProgress,
    isAdminUnlocked,
    awardMonthlyBonuses,
    revokeMonthlyBonus,
  } = useOdisea();

  const canAccessAdmin = Boolean(
    currentPlayer?.is_admin || currentPlayer?.nickname.toLowerCase() === 'bruno'
  );

  const [selectedMonth, setSelectedMonth] = useState<number>(
    seasonProgress?.currentMonth ?? 10
  );
  const [closingModalOpen, setClosingModalOpen] = useState(false);
  const [chosenWinnerIds, setChosenWinnerIds] = useState<string[]>([]);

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
  const monthMeta =
    seasonMonths.find((m) => m.month === selectedMonth) ?? seasonMonths[seasonMonths.length - 1];

  // Soporta múltiples ganadores en caso de empate en el 1° puesto del mes
  const existingMonthBonuses = state.monthly_bonuses.filter(
    (b) => b.year === state.season.year && b.month === selectedMonth
  );
  const existingWinners = existingMonthBonuses
    .map((b) => state.players.find((p) => p.id === b.player_id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const isMonthClosed = existingMonthBonuses.length > 0;

  const topScore = monthlyStandings[0]?.monthlyPoints ?? 0;
  const tiedLeaders = monthlyStandings.filter(
    (r) => r.rank === 1 && r.monthlyPoints > 0
  );
  const hasTopTie = tiedLeaders.length > 1;

  const closedMonthsCount = new Set(
    state.monthly_bonuses
      .filter((b) => b.year === state.season.year)
      .map((b) => b.month)
  ).size;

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
    if (existingMonthBonuses.length > 0) {
      setChosenWinnerIds(existingMonthBonuses.map((b) => b.player_id));
    } else if (tiedLeaders.length > 0) {
      // Pre-seleccionar automáticamente a TODOS los que empataron en el 1° puesto
      setChosenWinnerIds(tiedLeaders.map((r) => r.player.id));
    } else if (monthlyStandings[0]) {
      setChosenWinnerIds([monthlyStandings[0].player.id]);
    } else {
      setChosenWinnerIds([]);
    }
    setClosingModalOpen(true);
  };

  const toggleWinnerSelection = (playerId: string) => {
    setChosenWinnerIds((prev) =>
      prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId]
    );
  };

  const handleConfirmAward = async () => {
    if (chosenWinnerIds.length === 0) return;
    await awardMonthlyBonuses(selectedMonth, chosenWinnerIds);
    setClosingModalOpen(false);
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Título */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-epic text-lg font-bold text-[#F4F4F2]">Carrera Mensual</h1>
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
      <section className={`rounded-2xl p-4 ${isMonthClosed ? 'odisea-card-gold' : 'odisea-card'}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#C9A45C]">
              {monthMeta.name} {state.season.year}
            </span>
            {existingWinners.length > 0 ? (
              <div className="mt-1 flex items-center gap-2">
                <LaurelIcon className="w-5 h-5 text-[#D4AF37] shrink-0" />
                <div>
                  <p className="text-sm font-bold text-[#F4F4F2]">
                    {existingWinners.length > 1 ? 'Ganadores del mes: ' : 'Ganador del mes: '}
                    {existingWinners.map((w) => w.nickname).join(', ')}
                  </p>
                  <p className="text-[11px] text-[#D4AF37]">
                    Bonus +10 pts acreditado en Individual y Clanes
                    {existingWinners.length > 1 ? ' (empate en 1°)' : ''}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-1">
                <p className="text-sm font-bold text-[#F4F4F2]">
                  {topScore > 0
                    ? hasTopTie
                      ? `Empate en la punta: ${tiedLeaders
                          .map((r) => r.player.nickname)
                          .join(', ')} (${topScore} pts)`
                      : `Lidera ${monthlyStandings[0].player.nickname} con ${topScore} pts`
                    : 'Mes sin actividades cargadas todavía'}
                </p>
                <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                  Al cerrar el mes, el 1° (o todos los empatados en 1°) suma +10 pts al acumulado anual.
                </p>
              </div>
            )}
          </div>

          {isMonthClosed ? (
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

        {/* Acción Admin: Cerrar mes y otorgar Bonus +10 (solo visible para Bruno) */}
        {canAccessAdmin && (
          <div className="mt-3.5 pt-3 border-t border-[#262B36]/80 flex flex-wrap items-center justify-between gap-2">
            {isAdminUnlocked ? (
              <>
                <button
                  type="button"
                  onClick={openCloseMonthFlow}
                  className="px-3.5 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E2BE4C] text-[#0E1014] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Award className="w-4 h-4" />
                  {isMonthClosed
                    ? 'Editar ganador(es) del Bonus +10'
                    : `Cerrar ${monthMeta.name} y otorgar Bonus +10`}
                </button>
                {isMonthClosed && (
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
                Desbloqueá Modo Admin para cerrar mes y otorgar Bonus +10
              </button>
            )}
          </div>
        )}

        {/* Selector multi-ganador (si hay empate en el 1° puesto suma +10 pts a todos los primeros) */}
        {closingModalOpen && isAdminUnlocked && (
          <div className="mt-3.5 rounded-xl bg-[#0E1014] border border-[#C9A45C]/45 p-3.5 space-y-3 animate-fade-up">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5DFA0]">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0" />
              {hasTopTie
                ? `Empate en el 1° puesto · todos los primeros suman +10 pts`
                : `Confirmar ganador(es) de ${monthMeta.name} (+10 pts)`}
            </div>

            <div className="max-h-48 overflow-y-auto space-y-1.5">
              {monthlyStandings.map((row) => {
                const checked = chosenWinnerIds.includes(row.player.id);
                return (
                  <label
                    key={row.player.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border cursor-pointer text-xs transition-colors ${
                      checked
                        ? 'bg-[#D4AF37]/14 border-[#D4AF37]/60 text-[#F5DFA0]'
                        : 'bg-[#171A21] border-[#262B36] text-[#D1D5DB]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleWinnerSelection(row.player.id)}
                        className="accent-[#D4AF37]"
                      />
                      <span className="font-semibold truncate">
                        {row.rank}° — {row.player.nickname}
                      </span>
                    </span>
                    <span className="tabular-nums text-[11px] text-[#9CA3AF] shrink-0">
                      {row.monthlyPoints} pts
                    </span>
                  </label>
                );
              })}
            </div>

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
                disabled={chosenWinnerIds.length === 0}
                onClick={() => void handleConfirmAward()}
                className="px-3.5 py-1.5 rounded-lg bg-[#D4AF37] disabled:opacity-50 text-[#0E1014] text-xs font-bold"
              >
                {chosenWinnerIds.length > 1
                  ? `Otorgar +10 pts a los ${chosenWinnerIds.length}`
                  : 'Otorgar +10 pts'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Tabla del mes seleccionado */}
      <section className="odisea-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#262B36]">
          <h2 className="font-epic text-xs font-semibold uppercase tracking-[0.14em] text-[#9CA3AF]">
            Ranking {monthMeta.name}
          </h2>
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
                  <PlayerAvatar
                    player={row.player}
                    accentColor={row.team?.color_accent ?? '#64748B'}
                    size="sm"
                  />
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
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 max-w-[160px] rounded-full bg-[#0E1014] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              row.rank === 1 ? '#D4AF37' : (row.team?.color_accent ?? '#64748B'),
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
            {closedMonthsCount} / {seasonMonths.length} cerrados
          </span>
        </div>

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
            const bonuses = state.monthly_bonuses.filter(
              (b) => b.year === state.season.year && b.month === m.month
            );
            const winners = bonuses
              .map((b) => state.players.find((p) => p.id === b.player_id))
              .filter((p): p is NonNullable<typeof p> => Boolean(p));

            return (
              <button
                key={m.month}
                type="button"
                onClick={() => setSelectedMonth(m.month)}
                className={`rounded-xl p-2.5 text-left border transition-colors ${
                  winners.length > 0
                    ? 'bg-[#D4AF37]/8 border-[#C9A45C]/35 hover:border-[#D4AF37]'
                    : 'bg-[#0E1014]/65 border-[#262B36] hover:border-[#3A4152]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                    {m.name}
                  </span>
                  {winners.length > 0 && <LaurelIcon className="w-3.5 h-3.5 text-[#D4AF37]" />}
                </div>
                {winners.length > 0 ? (
                  <div className="mt-1">
                    <p className="text-xs font-bold text-[#F4F4F2] truncate">
                      {winners.map((w) => w.nickname).join(', ')}
                    </p>
                    <p className="text-[10px] font-semibold text-[#D4AF37] tabular-nums">
                      +10 pts{winners.length > 1 ? ' c/u' : ''}
                    </p>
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
