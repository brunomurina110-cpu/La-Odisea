import React, { useState } from 'react';
import { ArrowLeft, Delete, Eye, Lock, ShieldCheck } from 'lucide-react';
import { useOdisea } from '../../context/OdiseaContext';
import { DEFAULT_PLAYER_PIN } from '../../data/seed';
import type { Player } from '../../types/odisea';
import { OdiseaEmblem } from '../icons/OdiseaIcons';

export const ProfileGate: React.FC = () => {
  const { state, loginPlayer, enterAsGuest } = useOdisea();
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!state) return null;

  const teamMap = new Map(state.teams.map((t) => [t.id, t]));

  const handleDigit = (digit: string) => {
    if (!selectedPlayer || pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError(null);

    if (next.length === 4) {
      const ok = loginPlayer(selectedPlayer.id, next);
      if (!ok) {
        setError('PIN incorrecto. Probá nuevamente.');
        window.setTimeout(() => setPin(''), 320);
      }
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(null);
  };

  return (
    <div className="min-h-dvh flex flex-col justify-between px-4 py-8 max-w-md mx-auto animate-fade-up">
      {/* Cabecera de marca */}
      <div className="text-center pt-2">
        <div className="inline-flex items-center justify-center mb-3">
          <OdiseaEmblem className="w-14 h-14 drop-shadow-[0_0_24px_rgba(201,164,92,0.25)]" />
        </div>
        <h1 className="font-epic text-3xl font-bold tracking-[0.14em] text-[#F4F4F2]">
          LA ODISEA
        </h1>
        <p className="text-xs uppercase tracking-[0.22em] text-[#C9A45C] mt-1">
          {state.season.year === 2026
            ? 'Pretemporada 2026 · Prueba Dic'
            : `Temporada ${state.season.year} · Ene — Nov`}
        </p>
        <div className="greek-divider mt-5 mb-6" />
      </div>

      {/* Selector de perfil o teclado PIN */}
      {!selectedPlayer ? (
        <div className="flex-1 flex flex-col">
          <div className="mb-4 text-center">
            <h2 className="text-sm font-semibold text-[#F4F4F2]">
              Elegí tu perfil para entrar
            </h2>
            <p className="text-xs text-[#9CA3AF] mt-1">
              Acceso rápido con PIN de 4 dígitos · sin registro ni contraseñas largas
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {state.players.map((player) => {
              const team = player.team_id ? teamMap.get(player.team_id) : undefined;
              const accent = team?.color_accent ?? '#64748B';
              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlayer(player);
                    setPin('');
                    setError(null);
                  }}
                  className="odisea-card rounded-xl p-3.5 text-left transition-all duration-150 hover:border-[#C9A45C]/55 active:scale-[0.98] group"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold tracking-wider text-[#F4F4F2] shrink-0 border"
                      style={{
                        backgroundColor: `${accent}1A`,
                        borderColor: `${accent}66`,
                      }}
                    >
                      {player.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-semibold text-[#F4F4F2] truncate group-hover:text-[#C9A45C] transition-colors">
                          {player.nickname}
                        </span>
                        {player.is_admin && (
                          <ShieldCheck className="w-3.5 h-3.5 text-[#C9A45C] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#9CA3AF] truncate">{player.name}</p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: accent }}
                    />
                    <span className="text-[11px] text-[#9CA3AF] truncate">
                      {team?.name ?? 'Solo Individual'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={enterAsGuest}
            className="mt-5 w-full py-3 px-4 rounded-xl border border-[#262B36] bg-[#171A21]/60 hover:bg-[#171A21] text-xs font-medium text-[#9CA3AF] hover:text-[#F4F4F2] transition-colors flex items-center justify-center gap-2"
          >
            <Eye className="w-4 h-4 text-[#C9A45C]" />
            Explorar tablas como espectador
          </button>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center animate-fade-up">
          <button
            type="button"
            onClick={() => {
              setSelectedPlayer(null);
              setPin('');
              setError(null);
            }}
            className="self-start inline-flex items-center gap-1.5 text-xs text-[#9CA3AF] hover:text-[#F4F4F2] mb-5"
          >
            <ArrowLeft className="w-4 h-4" />
            Cambiar jugador
          </button>

          <div className="odisea-card rounded-2xl p-6 w-full text-center">
            <div className="w-14 h-14 rounded-full mx-auto mb-3 flex items-center justify-center text-base font-bold text-[#F4F4F2] border border-[#C9A45C]/50 bg-[#C9A45C]/15">
              {selectedPlayer.initials}
            </div>
            <h2 className="text-base font-bold text-[#F4F4F2]">{selectedPlayer.name}</h2>
            <p className="text-xs text-[#9CA3AF] mt-0.5 flex items-center justify-center gap-1.5">
              <Lock className="w-3 h-3 text-[#C9A45C]" />
              Ingresá tu PIN de 4 dígitos
            </p>

            {/* Indicadores de 4 dígitos */}
            <div className="flex items-center justify-center gap-3.5 my-6">
              {[0, 1, 2, 3].map((idx) => {
                const filled = idx < pin.length;
                return (
                  <div
                    key={idx}
                    className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                      filled
                        ? 'bg-[#D4AF37] scale-110 shadow-[0_0_12px_rgba(212,175,55,0.65)]'
                        : 'bg-[#262B36] border border-[#3A4152]'
                    }`}
                  />
                );
              })}
            </div>

            {error && (
              <p className="text-xs text-[#E06C65] font-medium mb-4">{error}</p>
            )}

            {/* Teclado numérico táctil */}
            <div className="grid grid-cols-3 gap-2.5 max-w-[240px] mx-auto">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDigit(d)}
                  className="h-12 rounded-xl bg-[#0E1014] border border-[#262B36] hover:border-[#C9A45C]/50 active:scale-95 text-lg font-semibold text-[#F4F4F2] tabular-nums transition-all"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPin('');
                  setError(null);
                }}
                className="h-12 rounded-xl bg-[#0E1014]/60 border border-[#262B36] text-[11px] font-medium text-[#9CA3AF] hover:text-[#F4F4F2]"
              >
                Limpiar
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="h-12 rounded-xl bg-[#0E1014] border border-[#262B36] hover:border-[#C9A45C]/50 active:scale-95 text-lg font-semibold text-[#F4F4F2] tabular-nums transition-all"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Borrar dígito"
                className="h-12 rounded-xl bg-[#0E1014]/60 border border-[#262B36] flex items-center justify-center text-[#9CA3AF] hover:text-[#F4F4F2] active:scale-95"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pie informativo de PINs demo */}
      <div className="pt-6 text-center">
        <p className="text-[11px] text-[#9CA3AF]/80">
          PIN demo para jugadores:{' '}
          <span className="text-[#C9A45C] font-semibold tabular-nums">{DEFAULT_PLAYER_PIN}</span>
        </p>
      </div>
    </div>
  );
};
