import React, { useState } from 'react';
import { ChevronRight, Clock, Shield, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { useOdisea } from '../../context/OdiseaContext';
import {
  ANNUAL_MINIMUM_POINTS,
  getSeasonMonths,
  isDecemberAllowedForSeason,
} from '../../engine/scoring';
import type { ConstructorStanding, IndividualStanding } from '../../types/odisea';
import {
  GrillFireIcon,
  LaurelIcon,
  MedalBadgeIcon,
  TrophyBadgeIcon,
} from '../icons/OdiseaIcons';

interface StandingsViewProps {
  onSelectPlayer: (playerId: string) => void;
  onGoToMonthly: () => void;
}

type LeagueTab = 'individual' | 'constructores';

export const StandingsView: React.FC<StandingsViewProps> = ({
  onSelectPlayer,
  onGoToMonthly,
}) => {
  const {
    seasonProgress,
    individualStandings,
    constructorStandings,
    currentMonthStandings,
  } = useOdisea();
  const [leagueTab, setLeagueTab] = useState<LeagueTab>('individual');

  if (!seasonProgress) return null;

  const seasonMonths = getSeasonMonths(seasonProgress.seasonYear);
  const currentMonthMeta = seasonMonths.find(
    (m) => m.month === seasonProgress.currentMonth
  );
  const isDecTestSeason = isDecemberAllowedForSeason(seasonProgress.seasonYear);
  const monthLeader = currentMonthStandings[0];
  const hasMonthLeaderTie =
    monthLeader && monthLeader.isTied && monthLeader.monthlyPoints > 0;

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Encabezado Hero: Cuenta regresiva + Líder del mes */}
      <section className="odisea-card rounded-2xl p-4 relative overflow-hidden">
        <div
          className="absolute -top-16 -right-14 w-44 h-44 rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(201,164,92,0.14) 0%, rgba(30,58,95,0.06) 55%, transparent 75%)',
          }}
        />

        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C9A45C]">
              <Clock className="w-3.5 h-3.5" />
              {isDecTestSeason ? 'Prueba Dic 2026 · al 31 Dic' : 'Cuenta regresiva al 30 Nov'}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-epic text-3xl font-bold text-[#F4F4F2] tabular-nums leading-none">
                {seasonProgress.daysRemaining}
              </span>
              <span className="text-xs text-[#9CA3AF] font-medium">
                {seasonProgress.daysRemaining === 1 ? 'día restante' : 'días restantes'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToMonthly}
            className="text-right rounded-xl bg-[#0E1014]/75 border border-[#262B36] hover:border-[#C9A45C]/45 px-3 py-2 transition-colors max-w-[180px]"
          >
            <div className="flex items-center justify-end gap-1 text-[10px] uppercase tracking-[0.12em] text-[#9CA3AF]">
              <LaurelIcon className="w-3.5 h-3.5 text-[#D4AF37]" />
              Líder {currentMonthMeta?.short}
            </div>
            {monthLeader && monthLeader.monthlyPoints > 0 ? (
              <div className="mt-0.5">
                <p className="text-xs font-bold text-[#F4F4F2] truncate">
                  {monthLeader.player.nickname}
                  {hasMonthLeaderTie ? ' (Empate)' : ''}
                </p>
                <p className="text-[11px] font-semibold text-[#D4AF37] tabular-nums">
                  {monthLeader.monthlyPoints} pts · +10 en juego
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-[#9CA3AF] mt-1">Sin cargas aún</p>
            )}
          </button>
        </div>

        {/* Barra de avance de la temporada + ritmo esperado */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-[11px] text-[#9CA3AF] mb-1.5">
            <span>
              Avance de temporada ({seasonProgress.progressPct}%)
            </span>
            <span className="tabular-nums text-[#F4F4F2]/90">
              Ritmo al día:{' '}
              <strong className="text-[#3B82F6]">{seasonProgress.expectedPointsToDate}</strong> /{' '}
              {ANNUAL_MINIMUM_POINTS} pts
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#0E1014] overflow-hidden border border-[#262B36]/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#1E3A5F] via-[#3B82F6] to-[#C9A45C] transition-all duration-500"
              style={{ width: `${Math.min(100, seasonProgress.progressPct)}%` }}
            />
          </div>
        </div>
      </section>

      {/* Segmented Control: Liga Individual vs Constructores */}
      <div
        role="tablist"
        aria-label="Seleccionar tabla de posiciones"
        className="grid grid-cols-2 p-1 rounded-xl bg-[#171A21] border border-[#262B36]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={leagueTab === 'individual'}
          onClick={() => setLeagueTab('individual')}
          className={`py-2.5 px-3 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center justify-center gap-1.5 ${
            leagueTab === 'individual'
              ? 'bg-[#0E1014] text-[#D4AF37] border border-[#C9A45C]/40 shadow-sm'
              : 'text-[#9CA3AF] hover:text-[#F4F4F2]'
          }`}
        >
          <TrophyBadgeIcon className="w-3.5 h-3.5" />
          Liga Individual
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={leagueTab === 'constructores'}
          onClick={() => setLeagueTab('constructores')}
          className={`py-2.5 px-3 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center justify-center gap-1.5 ${
            leagueTab === 'constructores'
              ? 'bg-[#0E1014] text-[#D4AF37] border border-[#C9A45C]/40 shadow-sm'
              : 'text-[#9CA3AF] hover:text-[#F4F4F2]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Constructores
        </button>
      </div>

      {/* Tabla activa */}
      {leagueTab === 'individual' ? (
        <section className="space-y-2.5" aria-label="Tabla Liga Individual">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-epic text-xs font-semibold uppercase tracking-[0.16em] text-[#9CA3AF]">
              Clasificación General · 8 Atletas
            </h2>
            <span className="text-[11px] text-[#9CA3AF]">Tocá un jugador para ver perfil</span>
          </div>

          {individualStandings.map((row) => (
            <IndividualCard
              key={row.player.id}
              row={row}
              onClick={() => onSelectPlayer(row.player.id)}
            />
          ))}
        </section>
      ) : (
        <section className="space-y-3" aria-label="Tabla Torneo de Constructores">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-epic text-xs font-semibold uppercase tracking-[0.16em] text-[#9CA3AF]">
              Torneo de Constructores · 4 Parejas
            </h2>
            <span className="text-[11px] text-[#9CA3AF]">Suma exacta + bonos</span>
          </div>

          {constructorStandings.map((teamRow) => (
            <ConstructorCard
              key={teamRow.team.id}
              row={teamRow}
              onSelectPlayer={onSelectPlayer}
            />
          ))}
        </section>
      )}
    </div>
  );
};

const IndividualCard: React.FC<{
  row: IndividualStanding;
  onClick: () => void;
}> = ({ row, onClick }) => {
  const cardStyle =
    row.zone === 'gold'
      ? 'odisea-card-gold'
      : row.zone === 'silver'
        ? 'odisea-card-silver'
        : row.zone === 'asado'
          ? 'odisea-card-asado'
          : 'odisea-card';

  const expectedPct = Math.min(100, Math.round((row.expectedPoints / row.goalTarget) * 100));

  const pacePill =
    row.paceStatus === 'ahead' ? (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 tabular-nums">
        <TrendingUp className="w-3 h-3" />
        Adelantado +{row.paceDiff} pts
      </span>
    ) : row.paceStatus === 'on_track' ? (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#60A5FA] tabular-nums">
        Al día
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E5736E] tabular-nums">
        <TrendingDown className="w-3 h-3" />
        Atrasado {row.paceDiff} pts
      </span>
    );

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${cardStyle} w-full rounded-2xl p-3.5 text-left transition-all duration-150 hover:brightness-110 active:scale-[0.99]`}
    >
      <div className="flex items-center justify-between gap-3">
        {/* Posición + Avatar + Nombre */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-7 text-center shrink-0">
            {row.rank === 1 ? (
              <LaurelIcon className="w-6 h-6 text-[#D4AF37] mx-auto" />
            ) : row.rank === 2 ? (
              <MedalBadgeIcon className="w-5 h-5 text-[#C0C6CE] mx-auto" />
            ) : (
              <span
                className={`font-epic text-base font-bold tabular-nums ${
                  row.zone === 'asado' ? 'text-[#E06C65]' : 'text-[#9CA3AF]'
                }`}
              >
                {row.rank}°
              </span>
            )}
          </div>

          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-[#F4F4F2] shrink-0 border"
            style={{
              backgroundColor: `${row.team.color_accent}20`,
              borderColor: `${row.team.color_accent}66`,
            }}
          >
            {row.player.initials}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-[#F4F4F2] truncate">
                {row.player.name}
              </span>
              {row.monthlyWins > 0 && (
                <span
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#D4AF37]/15 text-[10px] font-bold text-[#D4AF37] tabular-nums shrink-0"
                  title={`${row.monthlyWins} bonus mensual(es) ganado(s)`}
                >
                  <LaurelIcon className="w-3 h-3" />
                  {row.monthlyWins}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: row.team.color_accent }}
              />
              <span className="text-[11px] text-[#9CA3AF] truncate">{row.team.name}</span>
            </div>
          </div>
        </div>

        {/* Puntaje total */}
        <div className="text-right shrink-0 flex items-center gap-1.5">
          <div>
            <div className="text-xl font-extrabold text-[#F4F4F2] tabular-nums leading-none">
              {row.totalPoints}
            </div>
            <div className="text-[10px] text-[#9CA3AF] tabular-nums mt-0.5">
              {row.bonusPoints > 0
                ? `${row.activityPoints} + ${row.bonusPoints} bon`
                : 'pts totales'}
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF]/60" />
        </div>
      </div>

      {/* Badges de Premio / Castigo / Empate */}
      {(row.zone !== 'neutral' || row.isTied) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {row.zone === 'gold' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D4AF37]/16 border border-[#D4AF37]/45 text-[10px] font-semibold text-[#F5DFA0]">
              <TrophyBadgeIcon className="w-3 h-3 text-[#D4AF37]" />
              1° · Trofeo + Medalla
            </span>
          )}
          {row.zone === 'silver' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#C0C6CE]/14 border border-[#C0C6CE]/40 text-[10px] font-semibold text-[#E2E6EC]">
              <MedalBadgeIcon className="w-3 h-3 text-[#C0C6CE]" />
              2° · Medalla de Plata
            </span>
          )}
          {row.zone === 'asado' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#C2413B]/22 border border-[#C2413B]/55 text-[10px] font-semibold text-[#FCA5A5]">
              <GrillFireIcon className="w-3 h-3 text-[#EF645E]" />
              Zona de Asado (8° · Divide pago)
            </span>
          )}
          {row.isTied && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/50 text-[10px] font-semibold text-amber-200 animate-pulse-soft">
              <span aria-hidden="true">🥊</span>
              Duelo de desempate (estilo La Velada)
            </span>
          )}
        </div>
      )}

      {/* Barra de progreso hacia mínimo de 720 pts */}
      <div className="mt-3 pt-2.5 border-t border-[#262B36]/75">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          {pacePill}
          <span className="text-[11px] text-[#9CA3AF] tabular-nums">
            <strong className="text-[#F4F4F2]">{row.totalPoints}</strong> / {row.goalTarget} pts (
            {row.goalProgressPct}%)
          </span>
        </div>
        <div className="relative h-2 w-full rounded-full bg-[#0E1014] overflow-hidden border border-[#262B36]">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              row.totalPoints >= row.goalTarget
                ? 'bg-gradient-to-r from-[#C9A45C] to-[#F2D16B]'
                : row.zone === 'asado'
                  ? 'bg-gradient-to-r from-[#8E2D28] to-[#C2413B]'
                  : row.paceStatus === 'ahead'
                    ? 'bg-gradient-to-r from-[#1E3A5F] to-[#3B82F6]'
                    : 'bg-gradient-to-r from-[#3B4252] to-[#9CA3AF]'
            }`}
            style={{ width: `${row.goalProgressPct}%` }}
          />
          {/* Marcador vertical del ritmo proporcional esperado */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[#F4F4F2]/70"
            style={{ left: `${expectedPct}%` }}
            title={`Ritmo esperado hoy: ${row.expectedPoints} pts`}
          />
        </div>
      </div>
    </button>
  );
};

const ConstructorCard: React.FC<{
  row: ConstructorStanding;
  onSelectPlayer: (playerId: string) => void;
}> = ({ row, onSelectPlayer }) => {
  const cardStyle =
    row.zone === 'gold'
      ? 'odisea-card-gold'
      : row.zone === 'asado_after'
        ? 'odisea-card-asado'
        : 'odisea-card';

  return (
    <div className={`${cardStyle} rounded-2xl p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#0E1014]/80 border border-[#262B36] flex items-center justify-center shrink-0">
            {row.rank === 1 ? (
              <LaurelIcon className="w-5 h-5 text-[#D4AF37]" />
            ) : (
              <span
                className={`font-epic text-sm font-bold tabular-nums ${
                  row.zone === 'asado_after' ? 'text-[#E06C65]' : 'text-[#9CA3AF]'
                }`}
              >
                {row.rank}°
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: row.team.color_accent }}
              />
              <h3 className="font-epic text-sm font-bold text-[#F4F4F2] truncate">
                {row.team.name}
              </h3>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-0.5 tabular-nums">
              {row.activityPoints} pts actividad
              {row.bonusPoints > 0 ? ` + ${row.bonusPoints} pts bonos` : ''}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-2xl font-extrabold text-[#F4F4F2] tabular-nums leading-none">
            {row.totalPoints}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-[#9CA3AF] mt-0.5">pts</div>
        </div>
      </div>

      {/* Badges Constructores */}
      {(row.zone !== 'neutral' || row.isTied) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {row.zone === 'gold' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D4AF37]/16 border border-[#D4AF37]/45 text-[10px] font-semibold text-[#F5DFA0]">
              <Shield className="w-3 h-3 text-[#D4AF37]" />
              1° Constructores · 2 camisetas personalizadas
            </span>
          )}
          {row.zone === 'asado_after' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#C2413B]/24 border border-[#C2413B]/55 text-[10px] font-semibold text-[#FCA5A5]">
              <GrillFireIcon className="w-3 h-3 text-[#EF645E]" />
              Zona de Asado + After (4° · Paga todo)
            </span>
          )}
          {row.isTied && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/50 text-[10px] font-semibold text-amber-200 animate-pulse-soft">
              <span aria-hidden="true">🥊</span>
              Duelo de desempate (estilo La Velada)
            </span>
          )}
        </div>
      )}

      {/* Desglose individual de la pareja */}
      <div className="mt-3.5 pt-3 border-t border-[#262B36]/80 grid grid-cols-2 gap-2">
        {row.members.map((member) => {
          const sharePct =
            row.totalPoints > 0 ? Math.round((member.totalPoints / row.totalPoints) * 100) : 50;
          return (
            <button
              key={member.player.id}
              type="button"
              onClick={() => onSelectPlayer(member.player.id)}
              className="rounded-xl bg-[#0E1014]/70 border border-[#262B36] hover:border-[#C9A45C]/45 p-2.5 text-left transition-colors"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-semibold text-[#F4F4F2] truncate">
                  {member.player.nickname}
                </span>
                <span className="text-xs font-bold text-[#D4AF37] tabular-nums">
                  {member.totalPoints}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#171A21] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${sharePct}%`,
                    backgroundColor: row.team.color_accent,
                  }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between text-[10px] text-[#9CA3AF] tabular-nums">
                <span>Aporte {sharePct}%</span>
                <span>{member.rank}° indiv.</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
