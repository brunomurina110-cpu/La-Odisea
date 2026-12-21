import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Camera,
  CheckCircle2,
  FolderOpen,
  ImagePlus,
  Loader2,
  Lock,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { getDriveFolderNameById } from '../../config/driveFolders';
import { useOdisea } from '../../context/OdiseaContext';
import {
  ACTIVITY_META,
  calculateActivityPoints,
  formatDisplayDate,
  formatIsoDate,
  isValidCompetitionDate,
} from '../../engine/scoring';
import {
  compressImageFile,
  resolveDriveUploadEndpoint,
  uploadActivityPhotoToDrive,
} from '../../services/driveStorage';
import type { Activity, ActivityType, ChallengeStatus } from '../../types/odisea';
import { ActivityPhotoCard } from '../feed/ActivityPhotoCard';
import { ActivityTypeIcon } from '../icons/OdiseaIcons';

interface LogActivityViewProps {
  editingActivity?: Activity | null;
  onDone: () => void;
  onRequestLogin: () => void;
}

/** Los usuarios solo pueden cargar las 4 actividades diarias. Desafío queda reservado al Panel Admin. */
const USER_ACTIVITY_ORDER: ActivityType[] = ['gym', 'entreno', 'correr', 'bici'];

const RUN_SHORTCUTS = [
  { km: 6, label: '6k', pts: '+5' },
  { km: 8, label: '8k', pts: '+6' },
  { km: 10, label: '10k', pts: '+7' },
  { km: 15, label: '15k+', pts: '+20' },
];

const BIKE_SHORTCUTS = [
  { km: 14, label: '14k', pts: '+5' },
  { km: 20, label: '20k+', pts: '+6' },
];

export const LogActivityView: React.FC<LogActivityViewProps> = ({
  editingActivity = null,
  onDone,
  onRequestLogin,
}) => {
  const {
    state,
    currentPlayer,
    isAdminUnlocked,
    seasonProgress,
    addActivity,
    updateActivity,
    showToast,
  } = useOdisea();

  // Fecha automática: siempre toma la fecha actual activa (no elegible por usuarios)
  const automaticDate = useMemo(() => {
    if (editingActivity) return editingActivity.date;
    if (state?.season.reference_date) return state.season.reference_date;
    return formatIsoDate(new Date());
  }, [editingActivity, state?.season.reference_date]);

  const isEditingChallengeAsAdmin = Boolean(
    editingActivity && editingActivity.type === 'desafio' && isAdminUnlocked
  );

  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(
    editingActivity?.player_id ?? currentPlayer?.id ?? state?.players[0]?.id ?? ''
  );
  const [type, setType] = useState<ActivityType>(
    editingActivity?.type === 'desafio' && !isAdminUnlocked
      ? 'gym'
      : (editingActivity?.type ?? 'gym')
  );
  const [distanceInput, setDistanceInput] = useState<string>(
    editingActivity?.distance_km != null ? String(editingActivity.distance_km) : ''
  );
  const [challengeStatus, setChallengeStatus] = useState<ChallengeStatus>(
    editingActivity?.challenge_status ?? 'completed'
  );
  const [adminNotes, setAdminNotes] = useState<string>(editingActivity?.notes ?? '');
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(
    editingActivity?.proof_url ?? null
  );
  const [photoSource, setPhotoSource] = useState<'camera' | 'gallery' | null>(null);
  const [photoChanged, setPhotoChanged] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!state || !seasonProgress) return null;

  // Si está como espectador y no es Admin, pedir ingreso con PIN antes de cargar
  if (!currentPlayer && !isAdminUnlocked && !editingActivity) {
    return (
      <div className="odisea-card rounded-2xl p-6 text-center animate-fade-up mt-4">
        <div className="w-12 h-12 rounded-full bg-[#C9A45C]/15 border border-[#C9A45C]/45 flex items-center justify-center mx-auto mb-3">
          <Lock className="w-5 h-5 text-[#D4AF37]" />
        </div>
        <h2 className="font-epic text-lg font-bold text-[#F4F4F2]">Ingresá con tu PIN</h2>
        <p className="text-xs text-[#9CA3AF] mt-1.5 max-w-xs mx-auto">
          Para cargar una actividad a tu nombre, elegí tu perfil e ingresá tu PIN de 4 dígitos.
        </p>
        <button
          type="button"
          onClick={onRequestLogin}
          className="mt-5 px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#0E1014] text-xs font-bold tracking-wide hover:bg-[#E0BE52] transition-colors"
        >
          Elegir mi perfil
        </button>
      </div>
    );
  }

  const targetPlayerId = isAdminUnlocked
    ? selectedPlayerId
    : (currentPlayer?.id ?? selectedPlayerId);
  const targetPlayer = state.players.find((p) => p.id === targetPlayerId) ?? state.players[0];
  const targetTeam = targetPlayer.team_id
    ? state.teams.find((t) => t.id === targetPlayer.team_id)
    : undefined;

  const parsedKm =
    distanceInput.trim() === '' ? null : Number(distanceInput.replace(',', '.'));
  const kmIsValidNumber = parsedKm !== null && !Number.isNaN(parsedKm) && parsedKm >= 0;

  const calc = calculateActivityPoints({
    type,
    distanceKm: type === 'correr' || type === 'bici' ? (kmIsValidNumber ? parsedKm : 0) : null,
    challengeStatus: type === 'desafio' ? challengeStatus : null,
  });

  const dateValid = isValidCompetitionDate(automaticDate, state.season.year);
  const isDecemberToday = /^\d{4}-12-\d{2}$/.test(automaticDate);
  const isBeforeSeason2027 = state.season.year === 2027 && automaticDate < '2027-01-01';
  const needsDistance = type === 'correr' || type === 'bici';
  const cameraOnlyPhoto = type === 'gym' || type === 'entreno';
  const driveEndpoint = resolveDriveUploadEndpoint(state.season.drive_upload_url);
  const destinationFolderLabel =
    getDriveFolderNameById(targetPlayer.drive_folder_id) ?? targetPlayer.nickname;

  const needsPhoto = !isEditingChallengeAsAdmin;
  const hasPhoto = Boolean(photoPreviewUrl);

  const canSubmit =
    !submitting &&
    dateValid &&
    (!needsDistance || (kmIsValidNumber && calc.meetsMinimum)) &&
    (!needsPhoto || hasPhoto);

  const handlePhotoSelect = async (
    event: React.ChangeEvent<HTMLInputElement>,
    source: 'camera' | 'gallery'
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const compressed = await compressImageFile(file);
      setPhotoPreviewUrl(compressed);
      setPhotoSource(source);
      setPhotoChanged(true);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Error procesando la imagen.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setUploadError(null);

    try {
      let finalProofUrl = photoPreviewUrl;
      let finalDriveFileId = editingActivity?.drive_file_id ?? null;
      let finalDriveViewUrl = editingActivity?.drive_view_url ?? null;

      // Si el usuario adjuntó/cambió una foto, enviarla a su subcarpeta en Google Drive
      if (photoPreviewUrl && photoChanged && photoPreviewUrl.startsWith('data:image')) {
        setUploadStatus(
          driveEndpoint
            ? `Subiendo foto a Drive / La Odisea / ${destinationFolderLabel}...`
            : 'Guardando imagen para el Feed...'
        );
        const result = await uploadActivityPhotoToDrive({
          dataUrl: photoPreviewUrl,
          player: targetPlayer,
          activityType: type,
          date: automaticDate,
          distanceKm: needsDistance && kmIsValidNumber ? parsedKm : null,
          rootFolderId: state.season.drive_root_folder_id,
          uploadEndpoint: driveEndpoint,
        });
        finalProofUrl = result.imageUrl;
        finalDriveFileId = result.driveFileId;
        finalDriveViewUrl = result.driveViewUrl;

        if (result.uploadedToDrive) {
          showToast(`Foto archivada en Drive / ${result.folderName}`, 'gold');
        }
      } else if (!photoPreviewUrl) {
        finalDriveFileId = null;
        finalDriveViewUrl = null;
      }

      const payload = {
        player_id: targetPlayer.id,
        type,
        distance_km: needsDistance && kmIsValidNumber ? Math.round(parsedKm! * 100) / 100 : null,
        challenge_status: type === 'desafio' ? challengeStatus : null,
        points: calc.points,
        date: automaticDate,
        notes: isEditingChallengeAsAdmin ? adminNotes.trim() : '',
        proof_url: finalProofUrl,
        drive_file_id: finalDriveFileId,
        drive_view_url: finalDriveViewUrl,
      };

      if (editingActivity) {
        await updateActivity({
          ...editingActivity,
          ...payload,
        });
      } else {
        await addActivity(payload);
      }
      onDone();
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'No se pudo subir la foto a Google Drive. Intentá nuevamente.'
      );
    } finally {
      setSubmitting(false);
      setUploadStatus(null);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 animate-fade-up">
      {/* Encabezado con fecha automática y vista previa de puntos */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-epic text-lg font-bold text-[#F4F4F2]">
            {editingActivity ? 'Editar Actividad' : 'Cargar Actividad'}
          </h1>
          <div className="flex items-center gap-2 mt-0.5 text-xs text-[#9CA3AF]">
            <span>{targetPlayer.nickname}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-[#C9A45C] font-medium tabular-nums">
              <Calendar className="w-3 h-3" />
              Hoy, {formatDisplayDate(automaticDate)}
            </span>
          </div>
        </div>

        {/* Preview en vivo de puntos */}
        <div
          className={`px-3.5 py-2 rounded-xl border text-right shrink-0 transition-all ${
            calc.points > 0
              ? 'bg-[#D4AF37]/14 border-[#D4AF37]/50 text-[#F5DFA0]'
              : calc.points < 0
                ? 'bg-[#C2413B]/18 border-[#C2413B]/55 text-[#FCA5A5]'
                : 'bg-[#171A21] border-[#262B36] text-[#9CA3AF]'
          }`}
        >
          <div className="text-xl font-extrabold tabular-nums leading-none">
            {calc.points > 0 ? `+${calc.points}` : calc.points}
          </div>
          <div className="text-[10px] uppercase tracking-wider mt-0.5">pts</div>
        </div>
      </div>

      {/* Aviso si la fecha real está fuera de temporada */}
      {!dateValid && (
        <div className="flex items-center gap-2 rounded-xl bg-[#C2413B]/18 border border-[#C2413B]/50 px-3.5 py-2.5 text-xs text-[#FCA5A5]">
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#EF645E]" />
          <span>
            {isBeforeSeason2027
              ? 'La Temporada 2027 comienza el 1 de enero de 2027 (habilitada del 1 Ene al 30 Nov 2027).'
              : isDecemberToday
                ? 'Diciembre queda excluido del cómputo oficial de LA ODISEA (1 Ene – 30 Nov).'
                : `La fecha actual (${automaticDate}) está fuera de la temporada ${state.season.year}.`}
          </span>
        </div>
      )}

      {/* Selector de jugador solo en modo Admin */}
      {isAdminUnlocked && (
        <div className="odisea-card rounded-xl p-3">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#C9A45C] mb-1.5">
            Jugador (Modo Admin)
          </label>
          <select
            value={selectedPlayerId}
            onChange={(e) => setSelectedPlayerId(e.target.value)}
            className="w-full rounded-lg bg-[#0E1014] border border-[#262B36] px-3 py-2 text-sm text-[#F4F4F2] focus:outline-none focus:border-[#C9A45C]"
          >
            {state.players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.nickname})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* 1. Selección de actividad (solo 4 actividades diarias; Desafío es exclusivo del Admin) */}
      {!isEditingChallengeAsAdmin ? (
        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-2">
            1. Elegí la actividad
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            {USER_ACTIVITY_ORDER.map((actType) => {
              const selected = type === actType;
              const meta = ACTIVITY_META[actType];
              return (
                <button
                  key={actType}
                  type="button"
                  onClick={() => {
                    setType(actType);
                    if (actType === 'correr' && !distanceInput) setDistanceInput('6');
                    if (actType === 'bici' && !distanceInput) setDistanceInput('14');
                    // En Gym o Entrenamiento solo se permite foto tomada en el momento con cámara
                    if ((actType === 'gym' || actType === 'entreno') && photoSource === 'gallery') {
                      setPhotoPreviewUrl(null);
                      setPhotoSource(null);
                      setPhotoChanged(true);
                    }
                  }}
                  className={`rounded-xl p-3.5 text-left transition-all border active:scale-[0.98] ${
                    selected
                      ? 'bg-[#D4AF37]/14 border-[#D4AF37] shadow-[0_0_20px_rgba(212,175,55,0.16)]'
                      : 'bg-[#171A21] border-[#262B36] hover:border-[#3A4152]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                        selected
                          ? 'bg-[#D4AF37] text-[#0E1014]'
                          : 'bg-[#0E1014] text-[#C9A45C] border border-[#262B36]'
                      }`}
                    >
                      <ActivityTypeIcon type={actType} className="w-4 h-4" />
                    </span>
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        selected ? 'text-[#D4AF37]' : 'text-[#9CA3AF]'
                      }`}
                    >
                      {actType === 'gym' || actType === 'entreno'
                        ? '+5 pts'
                        : actType === 'correr'
                          ? '5–20 pts'
                          : '5–6 pts'}
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <div className="text-sm font-bold text-[#F4F4F2]">{meta.label}</div>
                    <div className="text-[11px] text-[#9CA3AF] leading-tight mt-0.5">
                      {actType === 'gym' || actType === 'entreno'
                        ? 'Sesión completa'
                        : actType === 'correr'
                          ? 'Mínimo 6 km'
                          : 'Mínimo 14 km'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Edición de Desafío existente solo cuando entra Admin desde el Feed */
        <div className="odisea-card rounded-2xl p-4 space-y-3">
          <span className="block text-xs font-semibold uppercase tracking-wider text-[#C9A45C]">
            Editar Desafío (Admin)
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setChallengeStatus('completed')}
              className={`rounded-xl p-3 border text-center transition-all flex flex-col items-center gap-1 ${
                challengeStatus === 'completed'
                  ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
                  : 'bg-[#0E1014] border-[#262B36] text-[#9CA3AF]'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
              <span className="text-xs font-bold">Cumplido (+30)</span>
            </button>
            <button
              type="button"
              onClick={() => setChallengeStatus('failed')}
              className={`rounded-xl p-3 border text-center transition-all flex flex-col items-center gap-1 ${
                challengeStatus === 'failed'
                  ? 'bg-[#C2413B]/20 border-[#C2413B]/70 text-[#FCA5A5]'
                  : 'bg-[#0E1014] border-[#262B36] text-[#9CA3AF]'
              }`}
            >
              <XCircle className="w-5 h-5" />
              <span className="text-xs font-bold">Fallado (-10)</span>
            </button>
          </div>
          <input
            type="text"
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="Descripción del desafío"
            className="w-full rounded-xl bg-[#0E1014] border border-[#262B36] px-3.5 py-2.5 text-xs text-[#F4F4F2] focus:outline-none focus:border-[#C9A45C]"
          />
        </div>
      )}

      {/* 2. Campo dinámico de kilómetros para Correr o Bici (tal cual está) */}
      {needsDistance && (
        <div className="odisea-card rounded-2xl p-4 space-y-3 animate-fade-up">
          <div className="flex items-center justify-between">
            <label
              htmlFor="distance-km"
              className="text-xs font-semibold uppercase tracking-wider text-[#C9A45C]"
            >
              Kilómetros recorridos ({type === 'correr' ? 'Correr' : 'Bici'})
            </label>
            <span className="text-[11px] text-[#9CA3AF]">{calc.tierLabel}</span>
          </div>

          <div className="relative">
            <input
              id="distance-km"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              max="300"
              placeholder={type === 'correr' ? 'Ej. 8.5' : 'Ej. 20.0'}
              value={distanceInput}
              onChange={(e) => setDistanceInput(e.target.value)}
              className="w-full rounded-xl bg-[#0E1014] border border-[#262B36] focus:border-[#D4AF37] px-4 py-3 pr-14 text-2xl font-bold text-[#F4F4F2] tabular-nums focus:outline-none"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#9CA3AF]">
              km
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {(type === 'correr' ? RUN_SHORTCUTS : BIKE_SHORTCUTS).map((sc) => {
              const isSelected = parsedKm === sc.km;
              return (
                <button
                  key={sc.km}
                  type="button"
                  onClick={() => setDistanceInput(String(sc.km))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-all border ${
                    isSelected
                      ? 'bg-[#D4AF37] text-[#0E1014] border-[#D4AF37]'
                      : 'bg-[#0E1014] text-[#F4F4F2] border-[#262B36] hover:border-[#C9A45C]/55'
                  }`}
                >
                  {sc.label}{' '}
                  <span className={isSelected ? 'text-[#0E1014]/80' : 'text-[#C9A45C]'}>
                    ({sc.pts})
                  </span>
                </button>
              );
            })}
          </div>

          {calc.warning && (
            <div className="flex items-center gap-2 rounded-xl bg-[#C2413B]/15 border border-[#C2413B]/45 px-3 py-2 text-xs text-[#FCA5A5]">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#EF645E]" />
              <span>{calc.warning}</span>
            </div>
          )}
        </div>
      )}

      {/* 3. Foto comprobante OBLIGATORIA conectada a Google Drive */}
      <div className="odisea-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C9A45C] inline-flex items-center gap-1.5">
            <Camera className="w-4 h-4" />
            Foto comprobante
            {needsPhoto && (
              <span className="px-1.5 py-0.5 rounded bg-[#C2413B]/25 border border-[#C2413B]/55 text-[9px] font-bold text-[#FCA5A5] tracking-normal">
                Obligatoria
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0E1014] border border-[#262B36] text-[10px] font-medium text-[#9CA3AF]">
            <FolderOpen className="w-3 h-3 text-[#C9A45C]" />
            La Odisea / {destinationFolderLabel}
          </span>
        </div>

        {photoPreviewUrl ? (
          <div className="relative rounded-xl overflow-hidden border border-[#262B36] bg-[#0E1014]">
            <ActivityPhotoCard
              imageUrl={photoPreviewUrl}
              type={type}
              distanceKm={needsDistance && kmIsValidNumber ? parsedKm : null}
              challengeStatus={type === 'desafio' ? challengeStatus : null}
              points={calc.points}
              folderName={destinationFolderLabel}
              accentColor={targetTeam?.color_accent ?? '#C9A45C'}
              alt="Vista previa de tu publicación"
            />
            <div className="absolute top-3 right-3 z-20 flex gap-1.5">
              <label className="px-2.5 py-1.5 rounded-lg bg-[#0E1014]/85 backdrop-blur-md border border-[#262B36] text-[11px] font-semibold text-[#F4F4F2] cursor-pointer hover:border-[#C9A45C] inline-flex items-center gap-1">
                <Camera className="w-3.5 h-3.5 text-[#D4AF37]" />
                {cameraOnlyPhoto ? 'Sacar otra' : 'Cámara'}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => void handlePhotoSelect(e, 'camera')}
                  className="hidden"
                />
              </label>
              {!cameraOnlyPhoto && (
                <label className="px-2.5 py-1.5 rounded-lg bg-[#0E1014]/85 backdrop-blur-md border border-[#262B36] text-[11px] font-semibold text-[#F4F4F2] cursor-pointer hover:border-[#C9A45C] inline-flex items-center gap-1">
                  <ImagePlus className="w-3.5 h-3.5 text-[#C9A45C]" />
                  Galería
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handlePhotoSelect(e, 'gallery')}
                    className="hidden"
                  />
                </label>
              )}
              <button
                type="button"
                onClick={() => {
                  setPhotoPreviewUrl(null);
                  setPhotoSource(null);
                  setPhotoChanged(true);
                }}
                aria-label="Quitar foto"
                className="p-1.5 rounded-lg bg-[#0E1014]/85 backdrop-blur-md border border-[#262B36] text-[#FCA5A5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : cameraOnlyPhoto ? (
          /* Gym y Entrenamiento: exclusivamente foto en el momento desde la cámara */
          <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#D4AF37]/60 hover:border-[#D4AF37] bg-[#0E1014]/75 py-7 px-4 cursor-pointer transition-colors text-center active:scale-[0.98]">
            <span className="w-12 h-12 rounded-full bg-[#D4AF37]/16 border border-[#D4AF37]/45 flex items-center justify-center text-[#D4AF37]">
              <Camera className="w-5 h-5" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#F4F4F2]">Sacar foto en el momento</p>
              <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                Para {ACTIVITY_META[type].label} solo se permite foto en vivo desde la cámara
              </p>
            </div>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => void handlePhotoSelect(e, 'camera')}
              className="hidden"
            />
          </label>
        ) : (
          /* Correr y Bici: permite sacar foto ahora o subir captura de galería */
          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#D4AF37]/60 hover:border-[#D4AF37] bg-[#0E1014]/75 py-6 px-3 cursor-pointer transition-colors text-center active:scale-[0.98]">
              <span className="w-11 h-11 rounded-full bg-[#D4AF37]/16 border border-[#D4AF37]/45 flex items-center justify-center text-[#D4AF37]">
                <Camera className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#F4F4F2]">Sacar foto</p>
                <p className="text-[10px] text-[#9CA3AF] mt-0.5">Abrir cámara ahora</p>
              </div>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => void handlePhotoSelect(e, 'camera')}
                className="hidden"
              />
            </label>

            <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#3A4152] hover:border-[#C9A45C] bg-[#0E1014]/75 py-6 px-3 cursor-pointer transition-colors text-center active:scale-[0.98]">
              <span className="w-11 h-11 rounded-full bg-[#1E3A5F]/45 border border-[#3B82F6]/45 flex items-center justify-center text-[#60A5FA]">
                <ImagePlus className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#F4F4F2]">Subir foto</p>
                <p className="text-[10px] text-[#9CA3AF] mt-0.5">Elegir de la galería</p>
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoSelect(e, 'gallery')}
                className="hidden"
              />
            </label>
          </div>
        )}

        <div className="flex items-center justify-between text-[10px] text-[#9CA3AF]">
          <span>
            {driveEndpoint
              ? 'Conectado a Google Drive (subida directa activa)'
              : 'Modo local activo · conectá el Apps Script en Admin para subir directo a Drive'}
          </span>
        </div>

        {uploadError && (
          <div className="flex items-center gap-2 rounded-xl bg-[#C2413B]/15 border border-[#C2413B]/45 px-3 py-2 text-xs text-[#FCA5A5]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}
      </div>

      {/* Botón CTA principal */}
      <div className="flex gap-2.5 pt-1">
        {editingActivity && (
          <button
            type="button"
            onClick={onDone}
            className="px-4 py-3.5 rounded-xl bg-[#171A21] border border-[#262B36] text-xs font-semibold text-[#9CA3AF] hover:text-[#F4F4F2]"
          >
            Cancelar
          </button>
        )}
        <button
          type="submit"
          disabled={!canSubmit}
          className={`flex-1 py-3.5 px-5 rounded-xl font-bold text-sm tracking-wide flex items-center justify-center gap-2 transition-all ${
            canSubmit
              ? 'bg-gradient-to-r from-[#C9A45C] to-[#D4AF37] text-[#0E1014] shadow-[0_8px_24px_-6px_rgba(212,175,55,0.45)] hover:brightness-105 active:scale-[0.99]'
              : 'bg-[#262B36] text-[#9CA3AF]/60 cursor-not-allowed'
          }`}
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {uploadStatus || 'Guardando...'}
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              {needsPhoto && !hasPhoto
                ? 'Subí una foto para registrar'
                : editingActivity
                  ? 'Guardar cambios'
                  : `Registrar ${ACTIVITY_META[type].label} (${calc.points >= 0 ? `+${calc.points}` : calc.points} pts)`}
            </>
          )}
        </button>
      </div>
    </form>
  );
};
