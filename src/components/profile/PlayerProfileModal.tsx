import React, { useEffect, useMemo, useState } from 'react';
import {
  Bike,
  Camera,
  CheckCircle2,
  Footprints,
  ImagePlus,
  KeyRound,
  Loader2,
  Save,
  Shield,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useOdisea } from '../../context/OdiseaContext';
import {
  ACTIVITY_META,
  ANNUAL_MINIMUM_POINTS,
  computePlayerProfileStats,
  formatDisplayDate,
  isDecemberAllowedForSeason,
} from '../../engine/scoring';
import { compressAvatarImage } from '../../services/driveStorage';
import type { ActivityType } from '../../types/odisea';
import { hashPin, verifyPin } from '../../utils/pin';
import { BannerCropModal } from '../clans/BannerCropModal';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { ActivityTypeIcon, LaurelIcon } from '../icons/OdiseaIcons';

interface PlayerProfileModalProps {
  playerId: string | null;
  onClose: () => void;
}

const BREAKDOWN_ORDER: ActivityType[] = ['gym', 'entreno', 'correr', 'bici', 'desafio'];

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  playerId,
  onClose,
}) => {
  const {
    state,
    currentPlayer,
    isAdminUnlocked,
    individualStandings,
    seasonProgress,
    updatePlayer,
    updateTeam,
  } = useOdisea();
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | null>(null);
  const [showPinForm, setShowPinForm] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSaved, setPinSaved] = useState(false);
  const [savingPin, setSavingPin] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  // Estado de edición de Mi Clan (solo disponible para los integrantes del clan)
  const [showClanEditor, setShowClanEditor] = useState(false);
  const [clanNameInput, setClanNameInput] = useState('');
  const [clanColorInput, setClanColorInput] = useState('#C9A45C');
  const [savingClan, setSavingClan] = useState(false);
  const [clanError, setClanError] = useState<string | null>(null);
  const [pendingBannerFile, setPendingBannerFile] = useState<File | null>(null);

  const stats = useMemo(() => {
    if (!playerId || !state) return null;
    return computePlayerProfileStats(
      playerId,
      individualStandings,
      state.activities,
      state.monthly_bonuses,
      state.season.year
    );
  }, [playerId, state, individualStandings]);

  useEffect(() => {
    if (stats?.standing.team) {
      setClanNameInput(stats.standing.team.name);
      setClanColorInput(stats.standing.team.color_accent);
      setClanError(null);
    }
  }, [stats?.standing.team?.id, stats?.standing.team?.name, stats?.standing.team?.color_accent]);

  if (!playerId || !stats || !seasonProgress) return null;

  const { standing } = stats;
  const isOwnProfile = currentPlayer?.id === standing.player.id;
  const canEditAvatar = isOwnProfile || isAdminUnlocked;
  const ownClan = isOwnProfile ? standing.team : null;

  const handleSaveClanInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownClan) return;
    const trimmed = clanNameInput.trim();
    if (!trimmed) {
      setClanError('El nombre del clan no puede estar vacío.');
      return;
    }
    setClanError(null);
    setSavingClan(true);
    try {
      await updateTeam({
        ...ownClan,
        name: trimmed,
        color_accent: clanColorInput,
      });
    } finally {
      setSavingClan(false);
    }
  };

  const handleClanBannerChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !ownClan) return;
    setClanError(null);
    setPendingBannerFile(file);
    event.target.value = '';
  };

  const handleConfirmCroppedBanner = async (bannerDataUrl: string) => {
    if (!ownClan) return;
    setClanError(null);
    setSavingClan(true);
    try {
      await updateTeam({
        ...ownClan,
        banner_url: bannerDataUrl,
      });
      setPendingBannerFile(null);
    } catch (err) {
      setClanError(err instanceof Error ? err.message : 'No se pudo guardar el banner del clan.');
    } finally {
      setSavingClan(false);
    }
  };

  const handleRemoveClanBanner = async () => {
    if (!ownClan) return;
    setSavingClan(true);
    try {
      await updateTeam({
        ...ownClan,
        banner_url: null,
      });
    } finally {
      setSavingClan(false);
    }
  };
  const maxMonthPts = Math.max(
    40,
    ...stats.monthlyEvolution.map((m) => m.activityPoints + m.bonusPoints)
  );
  const activeMonthPoint =
    selectedMonthIdx !== null ? stats.monthlyEvolution[selectedMonthIdx] : null;
  const decAllowed = state ? isDecemberAllowedForSeason(state.season.year) : false;

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarError(null);
    setSavingAvatar(true);
    try {
      const dataUrl = await compressAvatarImage(file);
      await updatePlayer({
        ...standing.player,
        avatar_url: dataUrl,
      });
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'No se pudo guardar la foto.');
    } finally {
      setSavingAvatar(false);
      event.target.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarError(null);
    setSavingAvatar(true);
    try {
      await updatePlayer({
        ...standing.player,
        avatar_url: null,
      });
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleChangeOwnPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinSaved(false);

    if (!verifyPin(currentPinInput, standing.player.pin_hash)) {
      setPinError('Tu PIN actual no coincide.');
      return;
    }
    if (!/^\d{4}$/.test(newPinInput.trim())) {
      setPinError('El nuevo PIN debe tener exactamente 4 números.');
      return;
    }
    if (newPinInput.trim() !== confirmPinInput.trim()) {
      setPinError('La confirmación del nuevo PIN no coincide.');
      return;
    }

    setSavingPin(true);
    try {
      await updatePlayer({
        ...standing.player,
        pin_hash: hashPin(newPinInput.trim()),
      });
      setCurrentPinInput('');
      setNewPinInput('');
      setConfirmPinInput('');
      setPinSaved(true);
      setShowPinForm(false);
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Perfil de ${standing.player.name}`}
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#0E1014] border-t sm:border border-[#262B36] shadow-2xl animate-modal-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija */}
        <div className="sticky top-0 z-10 bg-[#0E1014]/95 backdrop-blur-md px-5 py-4 border-b border-[#262B36] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <PlayerAvatar
                player={standing.player}
                accentColor={standing.team?.color_accent ?? '#64748B'}
                size="lg"
                borderWidth="2"
              />
              {canEditAvatar && (
                <label
                  title="Cambiar foto de perfil"
                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#D4AF37] text-[#0E1014] flex items-center justify-center cursor-pointer shadow-md hover:bg-[#E2BE4C] transition-colors"
                >
                  {savingAvatar ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Camera className="w-3 h-3" />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleAvatarChange(e)}
                    disabled={savingAvatar}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-epic text-base font-bold text-[#F4F4F2] truncate">
                  {standing.player.name}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[#171A21] border border-[#262B36] text-[10px] font-bold text-[#D4AF37] tabular-nums shrink-0">
                  {standing.rank}° puesto
                </span>
              </div>
              <p className="text-xs text-[#9CA3AF] flex items-center gap-1.5 mt-0.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: standing.team?.color_accent ?? '#64748B' }}
                />
                {standing.team?.name ?? 'Solo Individual'} · "{standing.player.nickname}"
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar perfil"
            className="p-2 rounded-xl bg-[#171A21] border border-[#262B36] text-[#9CA3AF] hover:text-[#F4F4F2]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Foto de perfil editable (para tu propio perfil o Admin) */}
          {canEditAvatar && (
            <div className="odisea-card rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F4F2]">
                  <Camera className="w-4 h-4 text-[#D4AF37]" />
                  Foto de perfil
                </div>
                <div className="flex items-center gap-1.5">
                  <label className="px-3 py-1 rounded-lg bg-[#0E1014] border border-[#C9A45C]/45 text-[11px] font-semibold text-[#F5DFA0] hover:border-[#D4AF37] cursor-pointer transition-colors inline-flex items-center gap-1.5">
                    {savingAvatar ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Guardando...
                      </>
                    ) : standing.player.avatar_url ? (
                      'Cambiar foto'
                    ) : (
                      'Agregar foto'
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleAvatarChange(e)}
                      disabled={savingAvatar}
                      className="hidden"
                    />
                  </label>
                  {standing.player.avatar_url && (
                    <button
                      type="button"
                      disabled={savingAvatar}
                      onClick={() => void handleRemoveAvatar()}
                      aria-label="Quitar foto de perfil"
                      title="Quitar foto de perfil"
                      className="p-1.5 rounded-lg bg-[#0E1014] border border-[#262B36] hover:border-[#C2413B]/60 text-[#9CA3AF] hover:text-[#FCA5A5] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              {avatarError && <p className="text-[11px] text-[#FCA5A5]">{avatarError}</p>}
            </div>
          )}

          {/* Edición de Mi Clan (nombre, color y banner · exclusivo de sus integrantes) */}
          {ownClan && (
            <div className="odisea-card rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F4F2] min-w-0">
                  <Shield className="w-4 h-4 shrink-0" style={{ color: ownClan.color_accent }} />
                  <span className="truncate">Mi Clan · {ownClan.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowClanEditor((prev) => !prev);
                    setClanError(null);
                  }}
                  className="px-3 py-1 rounded-lg bg-[#0E1014] border border-[#C9A45C]/45 text-[11px] font-semibold text-[#F5DFA0] hover:border-[#D4AF37] transition-colors shrink-0"
                >
                  {showClanEditor ? 'Cerrar' : 'Editar clan'}
                </button>
              </div>

              {showClanEditor && (
                <div className="space-y-3 pt-1 animate-fade-up">
                  {/* Banner del Clan */}
                  <div className="space-y-1.5">
                    <span className="block text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                      Banner del Clan
                    </span>
                    {ownClan.banner_url ? (
                      <div
                        style={{ aspectRatio: '900 / 320' }}
                        className="relative w-full rounded-xl overflow-hidden border border-[#262B36]"
                      >
                        <img
                          src={ownClan.banner_url}
                          alt={`Banner de ${ownClan.name}`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-2 right-2 flex gap-1.5">
                          <label className="px-2.5 py-1 rounded-lg bg-[#0E1014]/85 backdrop-blur-md border border-[#262B36] text-[10px] font-semibold text-[#F4F4F2] cursor-pointer hover:border-[#D4AF37]">
                            Cambiar
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleClanBannerChange}
                              disabled={savingClan}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            disabled={savingClan}
                            onClick={() => void handleRemoveClanBanner()}
                            aria-label="Quitar banner"
                            className="p-1 rounded-lg bg-[#0E1014]/85 backdrop-blur-md border border-[#262B36] text-[#FCA5A5]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#3A4152] hover:border-[#D4AF37] bg-[#0E1014]/75 py-4 px-3 cursor-pointer transition-colors text-xs text-[#9CA3AF] hover:text-[#F4F4F2]">
                        {savingClan ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#D4AF37]" />
                        ) : (
                          <ImagePlus className="w-4 h-4 text-[#C9A45C]" />
                        )}
                        <span>Subir foto de banner del clan</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleClanBannerChange}
                          disabled={savingClan}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  {/* Nombre y color del Clan */}
                  <form onSubmit={handleSaveClanInfo} className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Color del clan"
                      value={clanColorInput}
                      onChange={(e) => setClanColorInput(e.target.value)}
                      className="w-9 h-9 rounded-lg bg-transparent border-0 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      maxLength={32}
                      placeholder="Nombre del clan"
                      value={clanNameInput}
                      onChange={(e) => setClanNameInput(e.target.value)}
                      className="flex-1 rounded-lg bg-[#0E1014] border border-[#262B36] focus:border-[#D4AF37] px-3 py-2 text-xs text-[#F4F4F2] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={savingClan}
                      className="px-3 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE4C] text-[#0E1014] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Guardar
                    </button>
                  </form>

                  {clanError && <p className="text-[11px] text-[#FCA5A5]">{clanError}</p>}
                </div>
              )}
            </div>
          )}

          {/* Autogestión de PIN personal (solo visible en tu propio perfil) */}
          {isOwnProfile && (
            <div className="odisea-card rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F4F2]">
                  <KeyRound className="w-4 h-4 text-[#D4AF37]" />
                  Mi PIN de acceso personal
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowPinForm((prev) => !prev);
                    setPinError(null);
                    setPinSaved(false);
                  }}
                  className="px-3 py-1 rounded-lg bg-[#0E1014] border border-[#C9A45C]/45 text-[11px] font-semibold text-[#F5DFA0] hover:border-[#D4AF37] transition-colors"
                >
                  {showPinForm ? 'Cancelar' : 'Cambiar mi PIN'}
                </button>
              </div>

              {pinSaved && (
                <p className="text-[11px] text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Tu PIN personal se actualizó correctamente.
                </p>
              )}

              {showPinForm && (
                <form onSubmit={handleChangeOwnPin} className="space-y-2.5 pt-1 animate-fade-up">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] text-[#9CA3AF] mb-1">PIN actual</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="••••"
                        value={currentPinInput}
                        onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, ''))}
                        className="w-full rounded-lg bg-[#0E1014] border border-[#262B36] focus:border-[#D4AF37] px-2.5 py-2 text-center text-sm tracking-[0.25em] text-[#F4F4F2] tabular-nums focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#9CA3AF] mb-1">Nuevo PIN</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="••••"
                        value={newPinInput}
                        onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ''))}
                        className="w-full rounded-lg bg-[#0E1014] border border-[#262B36] focus:border-[#D4AF37] px-2.5 py-2 text-center text-sm tracking-[0.25em] text-[#F4F4F2] tabular-nums focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#9CA3AF] mb-1">Repetir</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="••••"
                        value={confirmPinInput}
                        onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, ''))}
                        className="w-full rounded-lg bg-[#0E1014] border border-[#262B36] focus:border-[#D4AF37] px-2.5 py-2 text-center text-sm tracking-[0.25em] text-[#F4F4F2] tabular-nums focus:outline-none"
                      />
                    </div>
                  </div>
                  {pinError && <p className="text-[11px] text-[#FCA5A5]">{pinError}</p>}
                  <button
                    type="submit"
                    disabled={savingPin}
                    className="w-full py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E2BE4C] text-[#0E1014] text-xs font-bold transition-colors"
                  >
                    {savingPin ? 'Guardando PIN...' : 'Guardar nuevo PIN'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* KPIs principales: Total, Proyección Anual y Bonos */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="odisea-card rounded-xl p-3 text-center">
              <span className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                Puntaje total
              </span>
              <p className="text-2xl font-extrabold text-[#F4F4F2] tabular-nums mt-0.5">
                {standing.totalPoints}
              </p>
              <span className="text-[10px] text-[#C9A45C] tabular-nums">
                {standing.activitiesCount} cargas
              </span>
            </div>

            <div className="odisea-card rounded-xl p-3 text-center">
              <span className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                Proyección
              </span>
              <p
                className={`text-2xl font-extrabold tabular-nums mt-0.5 ${
                  standing.projectedAnnual >= ANNUAL_MINIMUM_POINTS
                    ? 'text-emerald-400'
                    : 'text-[#E5736E]'
                }`}
              >
                {standing.projectedAnnual}
              </p>
              <span className="text-[10px] text-[#9CA3AF]">al 30 Nov</span>
            </div>

            <div className="odisea-card rounded-xl p-3 text-center">
              <span className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                Coronas Mes
              </span>
              <p className="text-2xl font-extrabold text-[#D4AF37] tabular-nums mt-0.5 flex items-center justify-center gap-1">
                <LaurelIcon className="w-5 h-5" />
                {standing.monthlyWins}
              </p>
              <span className="text-[10px] text-[#9CA3AF] tabular-nums">
                +{standing.bonusPoints} pts bonus
              </span>
            </div>
          </div>

          {/* Estado frente al mínimo anual de 720 pts */}
          <div className="odisea-card rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F2]">
                <Target className="w-4 h-4 text-[#C9A45C]" />
                Objetivo mínimo anual (720 pts)
              </div>
              <span className="text-xs font-bold text-[#D4AF37] tabular-nums">
                {standing.goalProgressPct}%
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-[#0E1014] border border-[#262B36] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1E3A5F] via-[#3B82F6] to-[#D4AF37]"
                style={{ width: `${standing.goalProgressPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span
                className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                  standing.paceStatus === 'ahead'
                    ? 'text-emerald-400'
                    : standing.paceStatus === 'on_track'
                      ? 'text-[#60A5FA]'
                      : 'text-[#E5736E]'
                }`}
              >
                {standing.paceStatus === 'ahead' ? (
                  <>
                    <TrendingUp className="w-3.5 h-3.5" />
                    Adelantado +{standing.paceDiff} pts vs ritmo hoy
                  </>
                ) : standing.paceStatus === 'on_track' ? (
                  'Exactamente al día con el ritmo de 15 pts/sem'
                ) : (
                  <>
                    <TrendingDown className="w-3.5 h-3.5" />
                    Atrasado {standing.paceDiff} pts vs ritmo hoy
                  </>
                )}
              </span>
              <span className="text-[#9CA3AF] tabular-nums">
                Faltan {Math.max(0, ANNUAL_MINIMUM_POINTS - standing.totalPoints)} pts
              </span>
            </div>
          </div>

          {/* Gráfico de evolución mensual */}
          <div className="odisea-card rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#C9A45C]">
                Evolución Mensual ({decAllowed ? 'Ene–Dic' : 'Ene–Nov'})
              </h3>
              <span className="text-[11px] text-[#9CA3AF] tabular-nums">
                {activeMonthPoint
                  ? `${activeMonthPoint.shortLabel}: ${activeMonthPoint.activityPoints} pts${
                      activeMonthPoint.bonusPoints > 0 ? ' +10 bonus' : ''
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
                const heightPct = totalM > 0 ? Math.max(8, Math.round((totalM / maxMonthPts) * 100)) : 3;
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
                        className={`w-full max-w-[22px] rounded-t-md transition-all duration-300 relative ${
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
            <div className="mt-2.5 flex items-center gap-4 text-[10px] text-[#9CA3AF]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#1E3A5F] border border-[#3B82F6]/40" />
                Mes regular
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#D4AF37]" />
                Mes ganado (+10 bonus)
              </span>
            </div>
          </div>

          {/* Kilómetros acumulados en el año */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="odisea-card rounded-xl p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#9CA3AF]">
                <Footprints className="w-4 h-4 text-[#C9A45C]" />
                Km Corridos
              </div>
              <p className="text-xl font-extrabold text-[#F4F4F2] tabular-nums mt-1">
                {stats.totalRunningKm} <span className="text-xs font-medium text-[#9CA3AF]">km</span>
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
                {stats.totalCyclingKm} <span className="text-xs font-medium text-[#9CA3AF]">km</span>
              </p>
              <p className="text-[10px] text-[#9CA3AF] mt-0.5 tabular-nums">
                Mayor rodada: {stats.longestRideKm} km
              </p>
            </div>
          </div>

          {/* Desglose de puntos por tipo de actividad */}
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

          {/* Últimas cargas del jugador */}
          {stats.recentActivities.length > 0 && (
            <div className="odisea-card rounded-2xl p-4 space-y-2.5">
              <h3 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#9CA3AF]">
                Actividad Reciente
              </h3>
              <div className="divide-y divide-[#262B36]/75">
                {stats.recentActivities.slice(0, 5).map((act) => (
                  <div
                    key={act.id}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#F4F4F2]">
                        {ACTIVITY_META[act.type].label}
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
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal interactivo para encuadrar y hacer zoom al banner del clan */}
      <BannerCropModal
        file={pendingBannerFile}
        clanName={ownClan?.name ?? 'tu Clan'}
        onCancel={() => setPendingBannerFile(null)}
        onConfirm={handleConfirmCroppedBanner}
      />
    </div>
  );
};
