import React, { useMemo, useState } from 'react';
import {
  Camera,
  ExternalLink,
  Filter,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { getDriveFolderNameById } from '../../config/driveFolders';
import { useOdisea } from '../../context/OdiseaContext';
import {
  ACTIVITY_META,
  formatDisplayDate,
  isValidCompetitionDate,
} from '../../engine/scoring';
import type { Activity, ActivityType } from '../../types/odisea';
import { ActivityTypeIcon } from '../icons/OdiseaIcons';
import { ActivityPhotoCard } from './ActivityPhotoCard';

interface FeedViewProps {
  onSelectPlayer: (playerId: string) => void;
  onEditActivity: (activity: Activity) => void;
}

const FILTER_TYPES: Array<{ id: ActivityType | 'all'; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'gym', label: 'Gym' },
  { id: 'entreno', label: 'Entreno' },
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

export const FeedView: React.FC<FeedViewProps> = ({
  onSelectPlayer,
  onEditActivity,
}) => {
  const { state, currentPlayer, isAdminUnlocked, deleteActivity } = useOdisea();
  const [playerFilter, setPlayerFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<ActivityType | 'all'>('all');
  const [onlyPhotos, setOnlyPhotos] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [lightboxPost, setLightboxPost] = useState<{
    activity: Activity;
    folderName: string;
    accentColor: string;
    playerNickname: string;
  } | null>(null);

  const filteredActivities = useMemo(() => {
    if (!state) return [];
    return state.activities
      .filter((a) => isValidCompetitionDate(a.date, state.season.year))
      .filter((a) => (playerFilter === 'all' ? true : a.player_id === playerFilter))
      .filter((a) => (typeFilter === 'all' ? true : a.type === typeFilter))
      .filter((a) => (onlyPhotos ? isRenderableImage(a.proof_url) : true))
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)
      );
  }, [state, playerFilter, typeFilter, onlyPhotos]);

  if (!state) return null;

  const playerMap = new Map(state.players.map((p) => [p.id, p]));
  const teamMap = new Map(state.teams.map((t) => [t.id, t]));
  const visibleItems = filteredActivities.slice(0, visibleCount);

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Encabezado */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-epic text-lg font-bold text-[#F4F4F2]">Feed Diario</h1>
          <p className="text-xs text-[#9CA3AF]">
            Fotos y cargas día a día · {filteredActivities.length} publicaciones
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setOnlyPhotos((prev) => !prev);
            setVisibleCount(20);
          }}
          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 border transition-colors ${
            onlyPhotos
              ? 'bg-[#D4AF37]/16 border-[#D4AF37] text-[#F5DFA0]'
              : 'bg-[#171A21] border-[#262B36] text-[#9CA3AF] hover:text-[#F4F4F2]'
          }`}
        >
          <Camera className="w-3.5 h-3.5" />
          Solo fotos
        </button>
      </div>

      {/* Filtros por jugador y tipo */}
      <div className="odisea-card rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[#C9A45C] shrink-0" />
          <select
            aria-label="Filtrar por jugador"
            value={playerFilter}
            onChange={(e) => {
              setPlayerFilter(e.target.value);
              setVisibleCount(20);
            }}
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
                onClick={() => {
                  setTypeFilter(ft.id);
                  setVisibleCount(20);
                }}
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

      {/* Stream estilo Instagram */}
      {visibleItems.length === 0 ? (
        <div className="odisea-card rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-[#F4F4F2]">Sin publicaciones para este filtro</p>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Probá quitando el filtro de fotos o seleccionando otro jugador.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((act) => {
            const player = playerMap.get(act.player_id);
            const team = player?.team_id ? teamMap.get(player.team_id) : undefined;
            const canModify =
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

            return (
              <article
                key={act.id}
                className="odisea-card rounded-2xl overflow-hidden transition-colors"
              >
                {/* Header del post estilo Instagram */}
                <div className="px-3.5 py-3 flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => player && onSelectPlayer(player.id)}
                    className="flex items-center gap-2.5 min-w-0 text-left group"
                  >
                    <span
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold text-[#F4F4F2] shrink-0 border-2"
                      style={{
                        backgroundColor: `${team?.color_accent ?? '#C9A45C'}22`,
                        borderColor: team?.color_accent ?? '#C9A45C',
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
                        {team?.name ?? 'LA ODISEA'}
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

                {/* Foto de fondo + datos de LA ODISEA superpuestos por delante */}
                {hasInlinePhoto && act.proof_url && (
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxPost({
                        activity: act,
                        folderName,
                        accentColor: team?.color_accent ?? '#C9A45C',
                        playerNickname: player?.nickname ?? 'Jugador',
                      })
                    }
                    className="block w-full text-left border-y border-[#262B36]/80 overflow-hidden group"
                  >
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
                  </button>
                )}

                {/* Pie del post: actividad, descripción de desafío (si aplica) y acciones */}
                <div className="px-3.5 py-3 flex items-center justify-between gap-3">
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

                  {canModify && !isConfirmingDelete && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditActivity(act)}
                        aria-label="Editar publicación"
                        className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#D4AF37] hover:bg-[#0E1014] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(act.id)}
                        aria-label="Eliminar publicación"
                        className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#FCA5A5] hover:bg-[#0E1014] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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

          {visibleCount < filteredActivities.length && (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 20)}
              className="w-full py-3 rounded-xl bg-[#171A21] border border-[#262B36] hover:border-[#C9A45C]/45 text-xs font-semibold text-[#C9A45C] transition-colors"
            >
              Ver más publicaciones ({filteredActivities.length - visibleCount} restantes)
            </button>
          )}
        </div>
      )}

      {/* Lightbox para ver la tarjeta fotográfica completa */}
      {lightboxPost && lightboxPost.activity.proof_url && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-fade-up"
          onClick={() => setLightboxPost(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightboxPost(null)}
            aria-label="Cerrar imagen"
            className="absolute top-4 right-4 p-2 rounded-full bg-[#171A21] border border-[#262B36] text-[#F4F4F2]"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="w-full max-w-xl rounded-2xl overflow-hidden border border-[#262B36] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <ActivityPhotoCard
              imageUrl={lightboxPost.activity.proof_url}
              type={lightboxPost.activity.type}
              distanceKm={lightboxPost.activity.distance_km}
              challengeStatus={lightboxPost.activity.challenge_status}
              points={lightboxPost.activity.points}
              folderName={lightboxPost.folderName}
              accentColor={lightboxPost.accentColor}
              alt={`Foto de ${lightboxPost.playerNickname}`}
            />
          </div>
          <div
            className="mt-3 flex items-center gap-3 text-xs text-[#F4F4F2]"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="font-semibold">{lightboxPost.playerNickname}</span>
            <span className="text-[#9CA3AF]">· {formatDisplayDate(lightboxPost.activity.date)}</span>
            {lightboxPost.activity.drive_view_url && (
              <a
                href={lightboxPost.activity.drive_view_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#60A5FA] font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Abrir en Drive
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
