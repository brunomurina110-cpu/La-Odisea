import React, { useMemo, useState } from 'react';
import { ExternalLink, Filter, SmilePlus, Trash2 } from 'lucide-react';
import { getDriveFolderNameById } from '../../config/driveFolders';
import { useOdisea } from '../../context/OdiseaContext';
import {
  ACTIVITY_META,
  formatDisplayDate,
  isValidCompetitionDate,
} from '../../engine/scoring';
import type { ActivityReaction, ActivityType } from '../../types/odisea';
import { ActivityTypeIcon } from '../icons/OdiseaIcons';
import { ActivityPhotoCard } from './ActivityPhotoCard';

interface FeedViewProps {
  onSelectPlayer: (playerId: string) => void;
}

const MAX_FEED_PHOTOS = 20;

const QUICK_EMOJIS = ['🔥', '💪', '👏', '🏆', '⚡', '😂', '❤️', '🫡', '💀', '🥩'];

const FILTER_TYPES: Array<{ id: ActivityType | 'all'; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'gym', label: 'Gym' },
  { id: 'entreno', label: 'Entrenamiento' },
  { id: 'correr', label: 'Correr' },
  { id: 'bici', label: 'Bici' },
  { id: 'desafio', label: 'Desafío' },
];

function isRenderableImage(url: string | null | undefined): boolean {
  if (!url) return false;
  return (
    url.startsWith('data:image') ||
    url.includes('lh3.googleusercontent.com') ||
    url.includes('drive.google.com/thumbnail') ||
    /\.(jpg|jpeg|png|webp|gif|svg)(\?|$)/i.test(url)
  );
}

/** Extrae el primer grafema/emoji si alguien escribe desde el teclado nativo de emojis del celular */
function extractSingleEmoji(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const seg = new Intl.Segmenter('es', { granularity: 'grapheme' });
    const first = seg.segment(trimmed)[Symbol.iterator]().next();
    return first.done ? '' : first.value.segment;
  }
  return Array.from(trimmed)[0] ?? '';
}

export const FeedView: React.FC<FeedViewProps> = ({ onSelectPlayer }) => {
  const { state, currentPlayer, isAdminUnlocked, deleteActivity, toggleReaction } = useOdisea();
  const [playerFilter, setPlayerFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<ActivityType | 'all'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pickerActivityId, setPickerActivityId] = useState<string | null>(null);
  const [detailsActivityId, setDetailsActivityId] = useState<string | null>(null);
  const [customEmojiInput, setCustomEmojiInput] = useState('');

  const feedItems = useMemo(() => {
    if (!state) return [];
    const showingChallengesOnly = typeFilter === 'desafio';
    return state.activities
      .filter((a) => isValidCompetitionDate(a.date, state.season.year))
      .filter((a) => (playerFilter === 'all' ? true : a.player_id === playerFilter))
      .filter((a) => (typeFilter === 'all' ? true : a.type === typeFilter))
      .filter((a) => (showingChallengesOnly ? true : isRenderableImage(a.proof_url)))
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)
      )
      .slice(0, MAX_FEED_PHOTOS);
  }, [state, playerFilter, typeFilter]);

  const reactionsByActivity = useMemo(() => {
    const map = new Map<string, ActivityReaction[]>();
    if (!state) return map;
    for (const r of state.reactions) {
      const list = map.get(r.activity_id) ?? [];
      list.push(r);
      map.set(r.activity_id, list);
    }
    return map;
  }, [state]);

  if (!state) return null;

  const playerMap = new Map(state.players.map((p) => [p.id, p]));
  const teamMap = new Map(state.teams.map((t) => [t.id, t]));

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Encabezado */}
      <div>
        <h1 className="font-epic text-lg font-bold text-[#F4F4F2]">Feed</h1>
      </div>

      {/* Filtros por jugador y tipo */}
      <div className="odisea-card rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[#C9A45C] shrink-0" />
          <select
            aria-label="Filtrar por jugador"
            value={playerFilter}
            onChange={(e) => setPlayerFilter(e.target.value)}
            className="flex-1 rounded-lg bg-[#0E1014] border border-[#262B36] px-3 py-1.5 text-xs text-[#F4F4F2] focus:outline-none focus:border-[#C9A45C]"
          >
            <option value="all">Todos los jugadores ({state.players.length})</option>
            {state.players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {FILTER_TYPES.map((ft) => {
            const active = typeFilter === ft.id;
            return (
              <button
                key={ft.id}
                type="button"
                onClick={() => setTypeFilter(ft.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 transition-colors border ${
                  active
                    ? 'bg-[#D4AF37]/16 border-[#D4AF37] text-[#F5DFA0]'
                    : 'bg-[#0E1014] border-[#262B36] text-[#9CA3AF] hover:text-[#F4F4F2]'
                }`}
              >
                {ft.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stream de fotos */}
      {feedItems.length === 0 ? (
        <div className="odisea-card rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-[#F4F4F2]">
            Todavía no hay fotos para este filtro
          </p>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Apenas alguien cargue una actividad con foto aparecerá acá.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {feedItems.map((act) => {
            const player = playerMap.get(act.player_id);
            const team = player?.team_id ? teamMap.get(player.team_id) : undefined;
            const canDelete =
              isAdminUnlocked || (currentPlayer !== null && currentPlayer.id === act.player_id);
            const hasInlinePhoto = isRenderableImage(act.proof_url);
            const isConfirmingDelete = confirmDeleteId === act.id;
            const folderName =
              getDriveFolderNameById(player?.drive_folder_id) ?? player?.nickname ?? '';

            const activitySummary = `${ACTIVITY_META[act.type].label}${
              act.distance_km != null ? ` · ${act.distance_km} km` : ''
            }${
              act.type === 'desafio'
                ? act.challenge_status === 'completed'
                  ? ' · Cumplido'
                  : ' · Fallado'
                : ''
            }`;

            // Agrupar reacciones por emoji
            const actReactions = reactionsByActivity.get(act.id) ?? [];
            const groupedMap = new Map<string, ActivityReaction[]>();
            for (const r of actReactions) {
              const arr = groupedMap.get(r.emoji) ?? [];
              arr.push(r);
              groupedMap.set(r.emoji, arr);
            }
            const reactionGroups = Array.from(groupedMap.entries()).sort(
              (a, b) => b[1].length - a[1].length
            );
            const pickerOpen = pickerActivityId === act.id;
            const detailsOpen = detailsActivityId === act.id;

            return (
              <article
                key={act.id}
                className="odisea-card rounded-2xl overflow-hidden transition-colors"
              >
                {/* Header del post */}
                <div className="px-3.5 py-3 flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => player && onSelectPlayer(player.id)}
                    className="flex items-center gap-2.5 min-w-0 text-left group"
                  >
                    <span
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold text-[#F4F4F2] shrink-0 border-2"
                      style={{
                        backgroundColor: `${team?.color_accent ?? '#64748B'}22`,
                        borderColor: team?.color_accent ?? '#64748B',
                      }}
                    >
                      {player?.initials ?? '??'}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#F4F4F2] group-hover:text-[#D4AF37] transition-colors truncate">
                          {player?.nickname ?? 'Jugador'}
                        </span>
                        <span className="text-[11px] text-[#9CA3AF] tabular-nums">
                          · {formatDisplayDate(act.date)}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#9CA3AF] truncate block">
                        {team?.name ?? 'Solo Individual'}
                      </span>
                    </div>
                  </button>

                  {/* Puntaje pill */}
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums border shrink-0 ${
                      act.points >= 20
                        ? 'bg-[#D4AF37]/16 border-[#D4AF37]/50 text-[#F5DFA0]'
                        : act.points > 0
                          ? 'bg-[#1E3A5F]/50 border-[#3B82F6]/40 text-[#93C5FD]'
                          : 'bg-[#C2413B]/20 border-[#C2413B]/55 text-[#FCA5A5]'
                    }`}
                  >
                    {act.points > 0 ? `+${act.points}` : act.points} pts
                  </span>
                </div>

                {/* Foto estática (sin expandir modal; para ampliar usar "Ver en Drive") */}
                {hasInlinePhoto && act.proof_url && (
                  <div className="border-y border-[#262B36]/80 overflow-hidden">
                    <ActivityPhotoCard
                      imageUrl={act.proof_url}
                      type={act.type}
                      distanceKm={act.distance_km}
                      challengeStatus={act.challenge_status}
                      points={act.points}
                      folderName={folderName}
                      accentColor={team?.color_accent ?? '#C9A45C'}
                      alt={`Foto de ${player?.nickname ?? 'jugador'} - ${activitySummary}`}
                    />
                  </div>
                )}

                {/* Barra de reacciones con emojis nativos */}
                <div className="px-3.5 pt-2.5 pb-1 space-y-2">
                  <div className="flex items-center flex-wrap gap-1.5">
                    {reactionGroups.map(([emoji, items]) => {
                      const reactedByMe =
                        currentPlayer !== null &&
                        items.some((i) => i.player_id === currentPlayer.id);
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => void toggleReaction(act.id, emoji)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums border transition-all active:scale-95 ${
                            reactedByMe
                              ? 'bg-[#D4AF37]/18 border-[#D4AF37]/70 text-[#F5DFA0]'
                              : 'bg-[#0E1014] border-[#262B36] text-[#F4F4F2] hover:border-[#3A4152]'
                          }`}
                        >
                          <span className="text-sm leading-none">{emoji}</span>
                          <span>{items.length}</span>
                        </button>
                      );
                    })}

                    {/* Botón para agregar reacción */}
                    <button
                      type="button"
                      onClick={() => {
                        setPickerActivityId(pickerOpen ? null : act.id);
                        setCustomEmojiInput('');
                      }}
                      aria-label="Reaccionar con emoji"
                      title="Reaccionar"
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border transition-colors ${
                        pickerOpen
                          ? 'bg-[#D4AF37]/16 border-[#D4AF37] text-[#F5DFA0]'
                          : 'bg-[#0E1014] border-[#262B36] text-[#9CA3AF] hover:text-[#F4F4F2] hover:border-[#C9A45C]/50'
                      }`}
                    >
                      <SmilePlus className="w-3.5 h-3.5" />
                      {actReactions.length === 0 && (
                        <span className="text-[11px] font-medium">Reaccionar</span>
                      )}
                    </button>

                    {/* Botón para ver quién reaccionó */}
                    {actReactions.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDetailsActivityId(detailsOpen ? null : act.id)
                        }
                        className="ml-auto text-[11px] font-medium text-[#9CA3AF] hover:text-[#D4AF37] transition-colors"
                      >
                        {detailsOpen
                          ? 'Ocultar'
                          : `Ver quién (${actReactions.length})`}
                      </button>
                    )}
                  </div>

                  {/* Selector de emojis rápidos + teclado nativo del celular */}
                  {pickerOpen && (
                    <div className="rounded-xl bg-[#0E1014] border border-[#262B36] p-2.5 space-y-2 animate-fade-up">
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_EMOJIS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => {
                              void toggleReaction(act.id, em);
                              setPickerActivityId(null);
                            }}
                            className="w-8 h-8 rounded-lg bg-[#171A21] hover:bg-[#262B36] flex items-center justify-center text-base transition-transform active:scale-90"
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const single = extractSingleEmoji(customEmojiInput);
                          if (single) {
                            void toggleReaction(act.id, single);
                            setCustomEmojiInput('');
                            setPickerActivityId(null);
                          }
                        }}
                        className="flex gap-1.5"
                      >
                        <input
                          type="text"
                          placeholder="Otro emoji del teclado..."
                          value={customEmojiInput}
                          onChange={(e) => setCustomEmojiInput(e.target.value)}
                          className="flex-1 rounded-lg bg-[#171A21] border border-[#262B36] px-2.5 py-1.5 text-xs text-[#F4F4F2] placeholder:text-[#9CA3AF]/60 focus:outline-none focus:border-[#C9A45C]"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#0E1014] text-xs font-bold"
                        >
                          Enviar
                        </button>
                      </form>
                    </div>
                  )}

                  {/* Detalle de quién puso cada emoji */}
                  {detailsOpen && reactionGroups.length > 0 && (
                    <div className="rounded-xl bg-[#0E1014] border border-[#262B36] p-2.5 space-y-1.5 animate-fade-up">
                      {reactionGroups.map(([emoji, items]) => {
                        const names = items
                          .map((i) => playerMap.get(i.player_id)?.nickname ?? 'Jugador')
                          .join(', ');
                        return (
                          <div key={emoji} className="flex items-start gap-2 text-xs">
                            <span className="text-sm leading-5 shrink-0">{emoji}</span>
                            <span className="text-[#F4F4F2]/90 leading-5">{names}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Pie del post (actividad + link Drive + eliminar) */}
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0E1014] border border-[#262B36] text-xs font-semibold text-[#F4F4F2]">
                        <ActivityTypeIcon type={act.type} className="w-3.5 h-3.5 text-[#C9A45C]" />
                        {activitySummary}
                      </span>

                      {act.drive_view_url && (
                        <a
                          href={act.drive_view_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#60A5FA] hover:text-[#93C5FD]"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Ver en Drive
                        </a>
                      )}
                    </div>

                    {act.notes && (
                      <p className="text-xs text-[#9CA3AF] leading-relaxed">{act.notes}</p>
                    )}
                  </div>

                  {canDelete && !isConfirmingDelete && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(act.id)}
                      aria-label="Eliminar publicación"
                      title="Eliminar publicación"
                      className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#FCA5A5] hover:bg-[#0E1014] transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Confirmación de borrado inline */}
                {isConfirmingDelete && (
                  <div className="px-3.5 py-2.5 border-t border-[#262B36] bg-[#0E1014]/60 flex items-center justify-between gap-2 animate-fade-up">
                    <span className="text-xs text-[#FCA5A5]">¿Eliminar esta carga?</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1 rounded-lg text-xs text-[#9CA3AF] hover:text-[#F4F4F2]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void deleteActivity(act.id);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#C2413B] text-xs font-semibold text-white"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
