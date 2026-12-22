import React, { useState } from 'react';
import {
  CalendarCog,
  Camera,
  CheckCircle2,
  Cloud,
  Database,
  ExternalLink,
  FolderOpen,
  ImagePlus,
  Loader2,
  Lock,
  RotateCcw,
  ScrollText,
  ShieldCheck,
  Swords,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import {
  DRIVE_ROOT_FOLDER_URL,
  getDriveFolderUrl,
  KNOWN_DRIVE_SUBFOLDERS,
} from '../../config/driveFolders';
import { useOdisea } from '../../context/OdiseaContext';
import {
  formatIsoDate,
  isDecemberAllowedForSeason,
  isValidCompetitionDate,
} from '../../engine/scoring';
import {
  compressImageFile,
  resolveDriveUploadEndpoint,
  testDriveUploadEndpoint,
  uploadActivityPhotoToDrive,
} from '../../services/driveStorage';
import type { ChallengeStatus, Player, SeasonConfig, Team } from '../../types/odisea';
import {
  GrillFireIcon,
  LaurelIcon,
  MedalBadgeIcon,
  TrophyBadgeIcon,
} from '../icons/OdiseaIcons';

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  onGoToMonthly: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({ open, onClose, onGoToMonthly }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Panel de Administrador"
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#0E1014] border-t sm:border border-[#262B36] shadow-2xl animate-modal-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#0E1014]/95 backdrop-blur-md px-5 py-4 border-b border-[#262B36] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="font-epic text-base font-bold text-[#F4F4F2]">Panel de Admin</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de admin"
            className="p-2 rounded-xl bg-[#171A21] border border-[#262B36] text-[#9CA3AF] hover:text-[#F4F4F2]"
          >
            <XCircle className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 pb-8">
          <RulesAdminView
            initialSection="admin"
            adminOnly
            onGoToMonthly={() => {
              onClose();
              onGoToMonthly();
            }}
          />
        </div>
      </div>
    </div>
  );
};

interface RulesAdminViewProps {
  initialSection?: 'reglamento' | 'admin';
  adminOnly?: boolean;
  onGoToMonthly: () => void;
}

export const RulesAdminView: React.FC<RulesAdminViewProps> = ({
  initialSection = 'reglamento',
  adminOnly = false,
  onGoToMonthly,
}) => {
  const {
    state,
    backend,
    currentPlayer,
    isAdminUnlocked,
    unlockAdmin,
    lockAdmin,
    addActivity,
    updatePlayer,
    updateSeasonConfig,
    resetToDemo,
  } = useOdisea();

  const canAccessAdmin = Boolean(
    currentPlayer?.is_admin || currentPlayer?.nickname.toLowerCase() === 'bruno'
  );
  const [section, setSection] = useState<'reglamento' | 'admin'>(
    canAccessAdmin ? initialSection : 'reglamento'
  );
  const [adminPinInput, setAdminPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  if (!state) return null;

  const activeSection: 'reglamento' | 'admin' = canAccessAdmin ? section : 'reglamento';

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlockAdmin(adminPinInput)) {
      setAdminPinInput('');
      setPinError(null);
    } else {
      setPinError('PIN de administrador incorrecto.');
    }
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Sub-navegación Reglamento vs Admin (oculta si se abrió el modal directo de Admin) */}
      {!adminOnly &&
        (canAccessAdmin ? (
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#171A21] border border-[#262B36]">
            <button
              type="button"
              onClick={() => setSection('reglamento')}
              className={`py-2.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                activeSection === 'reglamento'
                  ? 'bg-[#0E1014] text-[#D4AF37] border border-[#C9A45C]/40'
                  : 'text-[#9CA3AF] hover:text-[#F4F4F2]'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              Reglamento
            </button>
            <button
              type="button"
              onClick={() => setSection('admin')}
              className={`py-2.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                activeSection === 'admin'
                  ? 'bg-[#0E1014] text-[#D4AF37] border border-[#C9A45C]/40'
                  : 'text-[#9CA3AF] hover:text-[#F4F4F2]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Panel Admin
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-1">
            <ScrollText className="w-4 h-4 text-[#D4AF37]" />
            <h1 className="font-epic text-base font-bold text-[#F4F4F2]">Reglamento Oficial</h1>
          </div>
        ))}

      {activeSection === 'reglamento' ? (
        <RulesDocument />
      ) : !isAdminUnlocked ? (
        <form
          onSubmit={handleUnlock}
          className="odisea-card rounded-2xl p-6 text-center space-y-4"
        >
          <div className="w-12 h-12 rounded-full bg-[#C9A45C]/15 border border-[#C9A45C]/45 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <div>
            <h2 className="font-epic text-base font-bold text-[#F4F4F2]">
              Acceso de Administrador
            </h2>
            <p className="text-xs text-[#9CA3AF] mt-1">
              Cargá desafíos (+30 / -10), conectá Google Drive, editá jugadores/equipos y gestioná
              cierres mensuales.
            </p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            placeholder="PIN de administrador (4 dígitos)"
            value={adminPinInput}
            onChange={(e) => {
              setAdminPinInput(e.target.value);
              setPinError(null);
            }}
            className="w-full max-w-[220px] mx-auto block rounded-xl bg-[#0E1014] border border-[#262B36] focus:border-[#D4AF37] px-4 py-2.5 text-center text-base tracking-[0.35em] text-[#F4F4F2] tabular-nums focus:outline-none"
          />
          {pinError && <p className="text-xs text-[#FCA5A5]">{pinError}</p>}
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E2BE4C] text-[#0E1014] text-xs font-bold transition-colors"
          >
            Desbloquear Panel Admin
          </button>
        </form>
      ) : (
        <AdminPanel
          backend={backend}
          players={state.players}
          teams={state.teams}
          season={state.season}
          onLock={lockAdmin}
          onAddChallenge={async ({
            playerId,
            status,
            points,
            date,
            description,
            proofUrl,
            driveFileId,
            driveViewUrl,
          }) => {
            await addActivity({
              player_id: playerId,
              type: 'desafio',
              distance_km: null,
              challenge_status: status,
              points,
              date,
              notes: description,
              proof_url: proofUrl,
              drive_file_id: driveFileId,
              drive_view_url: driveViewUrl,
            });
          }}
          onSavePlayer={updatePlayer}
          onSaveSeason={updateSeasonConfig}
          onResetDemo={resetToDemo}
          onGoToMonthly={onGoToMonthly}
        />
      )}
    </div>
  );
};

export const RulesDocument: React.FC = () => (
  <div className="space-y-3.5">
    <section className="odisea-card rounded-2xl p-4 space-y-2">
      <h2 className="font-epic text-sm font-bold text-[#D4AF37]">1. Duración y Formato</h2>
      <p className="text-xs text-[#F4F4F2]/85 leading-relaxed">
        <strong>LA ODISEA</strong> se disputa durante <strong>11 meses exactos</strong>: del{' '}
        <strong>1 de enero al 30 de noviembre</strong>. Compiten{' '}
        <strong>11 participantes en la Liga General</strong> y{' '}
        <strong>10 participantes en Clanes</strong> (5 parejas de 2 integrantes).
      </p>
    </section>

    <section className="odisea-card rounded-2xl p-4 space-y-3">
      <h2 className="font-epic text-sm font-bold text-[#D4AF37]">2. Sistema de Puntuación</h2>

      <div className="divide-y divide-[#262B36] text-xs">
        <div className="py-2 flex items-center justify-between">
          <span className="font-semibold text-[#F4F4F2]">Gym</span>
          <span className="font-bold text-[#D4AF37] tabular-nums">5 pts / sesión</span>
        </div>
        <div className="py-2 flex items-center justify-between">
          <span className="font-semibold text-[#F4F4F2]">Entrenamiento</span>
          <span className="font-bold text-[#D4AF37] tabular-nums">5 pts / sesión</span>
        </div>
        <div className="py-2 flex items-center justify-between">
          <div>
            <span className="font-semibold text-[#F4F4F2]">Correr</span>
            <p className="text-[11px] text-[#9CA3AF]">Mínimo 6 km para sumar puntos</p>
          </div>
          <span className="font-bold text-[#D4AF37] tabular-nums shrink-0">5 pts</span>
        </div>
        <div className="py-2 flex items-center justify-between">
          <div>
            <span className="font-semibold text-[#F4F4F2]">Bici</span>
            <p className="text-[11px] text-[#9CA3AF]">Mínimo 14 km para sumar puntos</p>
          </div>
          <span className="font-bold text-[#D4AF37] tabular-nums shrink-0">5 pts</span>
        </div>
        <div className="py-2 flex items-center justify-between gap-3">
          <div>
            <span className="font-semibold text-[#F4F4F2]">Desafío</span>
            <p className="text-[11px] text-[#9CA3AF]">
              Puntaje a sumar o restar definido en el momento del desafío por el grupo.
            </p>
          </div>
          <span className="tabular-nums font-bold shrink-0 text-[#D4AF37]">
            Variable (+/-)
          </span>
        </div>
        <div className="py-2 flex items-center justify-between gap-3">
          <div>
            <span className="font-semibold text-[#F4F4F2]">Bonus Mensual (1° del mes)</span>
            <p className="text-[11px] text-[#9CA3AF]">
              Se calcula solo con actividades del mes. Si dos o más empatan en el 1° puesto, todos
              los primeros reciben los +10 pts.
            </p>
          </div>
          <span className="font-bold text-[#D4AF37] tabular-nums shrink-0">+10 pts</span>
        </div>
      </div>
    </section>

    <section className="odisea-card rounded-2xl p-4 space-y-1.5">
      <h2 className="font-epic text-sm font-bold text-[#D4AF37]">3. Objetivo Mínimo Anual</h2>
      <p className="text-xs text-[#F4F4F2]/85 leading-relaxed">
        Cada jugador debe alcanzar un mínimo de <strong>720 puntos anuales</strong> (ritmo
        referencial de <strong>15 pts por semana</strong>). Las barras de progreso muestran en vivo
        si estás <em>Al día</em>, <em>Adelantado</em> o <em>Atrasado</em> frente al calendario.
      </p>
    </section>

    <section className="odisea-card rounded-2xl p-4 space-y-2.5">
      <h2 className="font-epic text-sm font-bold text-[#D4AF37]">
        4. Gloria, Castigos y Desempate
      </h2>

      <div className="space-y-2 text-xs">
        <div className="rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/35 p-3 flex items-center gap-2.5">
          <TrophyBadgeIcon className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <div>
            <strong className="text-[#F5DFA0]">1° Individual:</strong>{' '}
            <span className="text-[#F4F4F2]/90">Trofeo + Medalla de Oro.</span>
          </div>
        </div>
        <div className="rounded-xl bg-[#C0C6CE]/10 border border-[#C0C6CE]/30 p-3 flex items-center gap-2.5">
          <MedalBadgeIcon className="w-4 h-4 text-[#C0C6CE] shrink-0" />
          <div>
            <strong className="text-[#E2E6EC]">2° Individual:</strong>{' '}
            <span className="text-[#F4F4F2]/90">Medalla de 2° puesto.</span>
          </div>
        </div>
        <div className="rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/35 p-3 flex items-center gap-2.5">
          <LaurelIcon className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <div>
            <strong className="text-[#F5DFA0]">1° Clanes:</strong>{' '}
            <span className="text-[#F4F4F2]/90">2 camisetas personalizadas.</span>
          </div>
        </div>
        <div className="rounded-xl bg-[#C2413B]/15 border border-[#C2413B]/45 p-3 flex items-center gap-2.5">
          <GrillFireIcon className="w-4 h-4 text-[#EF645E] shrink-0" />
          <div>
            <strong className="text-[#FCA5A5]">Último Individual:</strong>{' '}
            <span className="text-[#F4F4F2]/90">Entra en la división del pago del asado.</span>
          </div>
        </div>
        <div className="rounded-xl bg-[#C2413B]/18 border border-[#C2413B]/55 p-3 flex items-center gap-2.5">
          <GrillFireIcon className="w-4 h-4 text-[#EF645E] shrink-0" />
          <div>
            <strong className="text-[#FCA5A5]">Último Clanes:</strong>{' '}
            <span className="text-[#F4F4F2]/90">La pareja última paga el asado + after.</span>
          </div>
        </div>
        <div className="rounded-xl bg-amber-500/12 border border-amber-400/40 p-3 flex items-center gap-2.5">
          <span className="text-base shrink-0" aria-hidden="true">
            🥊
          </span>
          <div>
            <strong className="text-amber-200">Desempate oficial:</strong>{' '}
            <span className="text-[#F4F4F2]/90">
              Ante igualdad exacta de puntos en cualquiera de las tablas, se define en{' '}
              <strong>Duelo de desempate (estilo La Velada)</strong>.
            </span>
          </div>
        </div>
      </div>
    </section>
  </div>
);

interface AdminPanelProps {
  backend: 'local' | 'supabase';
  players: Player[];
  teams: Team[];
  season: SeasonConfig;
  onLock: () => void;
  onAddChallenge: (params: {
    playerId: string;
    status: ChallengeStatus;
    points: number;
    date: string;
    description: string;
    proofUrl: string | null;
    driveFileId: string | null;
    driveViewUrl: string | null;
  }) => Promise<void>;
  onSavePlayer: (player: Player) => Promise<void>;
  onSaveSeason: (season: SeasonConfig) => Promise<void>;
  onResetDemo: () => Promise<void>;
  onGoToMonthly: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({
  backend,
  players,
  teams,
  season,
  onLock,
  onAddChallenge,
  onSavePlayer,
  onSaveSeason,
  onResetDemo,
  onGoToMonthly,
}) => {
  // Estado para cargar Desafío (exclusivo Admin)
  const defaultChallengeDate =
    season.reference_date ??
    (isValidCompetitionDate(formatIsoDate(new Date()), season.year)
      ? formatIsoDate(new Date())
      : `${season.year}-11-30`);

  const [challengePlayerId, setChallengePlayerId] = useState(players[0]?.id ?? '');
  const [challengeStatus, setChallengeStatus] = useState<ChallengeStatus>('completed');
  const [challengePointsInput, setChallengePointsInput] = useState('30');
  const [challengeDate, setChallengeDate] = useState(defaultChallengeDate);
  const [challengeDesc, setChallengeDesc] = useState('');
  const [challengePhotoDataUrl, setChallengePhotoDataUrl] = useState<string | null>(null);
  const [challengePhotoError, setChallengePhotoError] = useState<string | null>(null);
  const [savingChallenge, setSavingChallenge] = useState(false);

  // Estado Google Drive Bridge
  const [driveUrlInput, setDriveUrlInput] = useState(season.drive_upload_url ?? '');
  const [testingDrive, setTestingDrive] = useState(false);
  const [driveTestResult, setDriveTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Estado edición Jugadores / Temporada (nombre/banner de cada clan lo editan sus integrantes desde su perfil)
  const [playerDrafts, setPlayerDrafts] = useState<Record<string, Player>>(() =>
    Object.fromEntries(players.map((p) => [p.id, { ...p }]))
  );
  const [yearInput, setYearInput] = useState(String(season.year));
  const [refDateInput, setRefDateInput] = useState(season.reference_date ?? '');
  const decAllowed = isDecemberAllowedForSeason(season.year);

  const challengeDateValid = isValidCompetitionDate(challengeDate, season.year);
  const parsedChallengeMagnitude = Math.abs(Math.round(Number(challengePointsInput) || 0));
  const signedChallengePoints =
    challengeStatus === 'completed' ? parsedChallengeMagnitude : -parsedChallengeMagnitude;
  const canSubmitChallenge =
    !savingChallenge &&
    challengeDateValid &&
    parsedChallengeMagnitude > 0 &&
    challengeDesc.trim().length > 0 &&
    !!challengePlayerId;

  const activeDriveEndpoint = resolveDriveUploadEndpoint(season.drive_upload_url);

  const handleChallengePhotoSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setChallengePhotoError(null);
    try {
      const compressed = await compressImageFile(file);
      setChallengePhotoDataUrl(compressed);
    } catch (err) {
      setChallengePhotoError(err instanceof Error ? err.message : 'Error procesando la foto.');
    } finally {
      event.target.value = '';
    }
  };

  const handleSubmitChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitChallenge) return;
    setSavingChallenge(true);
    setChallengePhotoError(null);
    try {
      let proofUrl: string | null = challengePhotoDataUrl;
      let driveFileId: string | null = null;
      let driveViewUrl: string | null = null;

      if (challengePhotoDataUrl) {
        const targetPlayer = players.find((p) => p.id === challengePlayerId);
        if (targetPlayer) {
          const uploaded = await uploadActivityPhotoToDrive({
            dataUrl: challengePhotoDataUrl,
            player: targetPlayer,
            activityType: 'desafio',
            date: challengeDate,
            rootFolderId: season.drive_root_folder_id,
            uploadEndpoint: activeDriveEndpoint,
          });
          proofUrl = uploaded.imageUrl;
          driveFileId = uploaded.driveFileId;
          driveViewUrl = uploaded.driveViewUrl;
        }
      }

      await onAddChallenge({
        playerId: challengePlayerId,
        status: challengeStatus,
        points: signedChallengePoints,
        date: challengeDate,
        description: challengeDesc.trim(),
        proofUrl,
        driveFileId,
        driveViewUrl,
      });
      setChallengeDesc('');
      setChallengePhotoDataUrl(null);
    } catch (err) {
      setChallengePhotoError(
        err instanceof Error ? err.message : 'No se pudo subir la foto del desafío.'
      );
    } finally {
      setSavingChallenge(false);
    }
  };

  const handleTestDrive = async () => {
    const trimmed = driveUrlInput.trim();
    if (!trimmed) {
      setDriveTestResult({
        ok: false,
        message: 'Pegá primero la URL del Web App de Apps Script terminada en /exec.',
      });
      return;
    }
    setTestingDrive(true);
    setDriveTestResult(null);
    try {
      const res = await testDriveUploadEndpoint(trimmed);
      setDriveTestResult(res);
    } finally {
      setTestingDrive(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Cabecera Admin + Estado persistencia */}
      <div className="odisea-card-gold rounded-2xl p-4 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#F5DFA0]">
            <Unlock className="w-4 h-4 text-[#D4AF37]" />
            Modo Administrador Activo
          </div>
          <p className="text-[11px] text-[#9CA3AF] mt-0.5 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-[#3B82F6]" />
            Datos:{' '}
            <strong className="text-[#F4F4F2]">
              {backend === 'supabase' ? 'Supabase Realtime' : 'LocalStorage (Demo)'}
            </strong>
          </p>
        </div>
        <button
          type="button"
          onClick={onLock}
          className="px-3 py-1.5 rounded-lg bg-[#0E1014] border border-[#262B36] text-xs font-semibold text-[#9CA3AF] hover:text-[#F4F4F2]"
        >
          Bloquear
        </button>
      </div>

      {/* Cargar Desafío (puntaje editable + foto comprobante para el Feed) */}
      <form onSubmit={handleSubmitChallenge} className="odisea-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Swords className="w-4 h-4 text-[#D4AF37]" />
            <h3 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#D4AF37]">
              Cargar Desafío
            </h3>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F5DFA0] font-semibold">
            Solo Admin
          </span>
        </div>

        <p className="text-[11px] text-[#9CA3AF]">
          Definí los puntos a sumar o restar y adjuntá la foto de prueba para que aparezca en el
          Feed a nombre del jugador.
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#9CA3AF] mb-1">
              Jugador
            </label>
            <select
              value={challengePlayerId}
              onChange={(e) => setChallengePlayerId(e.target.value)}
              className="w-full rounded-lg bg-[#0E1014] border border-[#262B36] px-2.5 py-2 text-xs text-[#F4F4F2] focus:outline-none focus:border-[#D4AF37]"
            >
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.nickname})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#9CA3AF] mb-1">
              Fecha ({decAllowed ? 'Ene–Dic' : 'Ene–Nov'})
            </label>
            <input
              type="date"
              min={`${season.year}-01-01`}
              max={decAllowed ? `${season.year}-12-31` : `${season.year}-11-30`}
              value={challengeDate}
              onChange={(e) => setChallengeDate(e.target.value)}
              className="w-full rounded-lg bg-[#0E1014] border border-[#262B36] px-2.5 py-2 text-xs text-[#F4F4F2] tabular-nums focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
        </div>

        {/* Resultado (Sumar / Restar) + Cantidad personalizada de puntos */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setChallengeStatus('completed');
              if (challengePointsInput === '10') setChallengePointsInput('30');
            }}
            className={`rounded-xl p-2.5 border text-center transition-all flex items-center justify-center gap-1.5 text-xs font-bold ${
              challengeStatus === 'completed'
                ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
                : 'bg-[#0E1014] border-[#262B36] text-[#9CA3AF]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Sumar (+)
          </button>
          <button
            type="button"
            onClick={() => {
              setChallengeStatus('failed');
              if (challengePointsInput === '30') setChallengePointsInput('10');
            }}
            className={`rounded-xl p-2.5 border text-center transition-all flex items-center justify-center gap-1.5 text-xs font-bold ${
              challengeStatus === 'failed'
                ? 'bg-[#C2413B]/20 border-[#C2413B]/70 text-[#FCA5A5]'
                : 'bg-[#0E1014] border-[#262B36] text-[#9CA3AF]'
            }`}
          >
            <XCircle className="w-4 h-4 shrink-0" />
            Restar (-)
          </button>
          <div className="relative">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={500}
              aria-label="Puntos del desafío"
              placeholder="Pts"
              value={challengePointsInput}
              onChange={(e) => setChallengePointsInput(e.target.value.replace(/[^0-9]/g, ''))}
              className="w-full h-full rounded-xl bg-[#0E1014] border border-[#262B36] focus:border-[#D4AF37] px-3 pr-8 py-2 text-sm font-extrabold text-[#F4F4F2] tabular-nums focus:outline-none"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-[#9CA3AF]">
              pts
            </span>
          </div>
        </div>

        <input
          type="text"
          maxLength={140}
          placeholder="Descripción del desafío (ej. Correr 21k antes de fin de mes)"
          value={challengeDesc}
          onChange={(e) => setChallengeDesc(e.target.value)}
          className="w-full rounded-xl bg-[#0E1014] border border-[#262B36] focus:border-[#D4AF37] px-3 py-2 text-xs text-[#F4F4F2] placeholder:text-[#9CA3AF]/50 focus:outline-none"
        />

        {/* Foto de prueba del desafío (se sube a Drive del jugador y aparece en el Feed) */}
        <div className="space-y-2">
          <span className="block text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            Foto de prueba para el Feed (opcional)
          </span>
          {challengePhotoDataUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-[#262B36]">
              <img
                src={challengePhotoDataUrl}
                alt="Vista previa foto de desafío"
                className="w-full max-h-48 object-cover"
              />
              <button
                type="button"
                onClick={() => setChallengePhotoDataUrl(null)}
                aria-label="Quitar foto del desafío"
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#0E1014]/85 border border-[#262B36] text-[#FCA5A5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-dashed border-[#3A4152] hover:border-[#D4AF37] bg-[#0E1014]/70 cursor-pointer text-xs font-semibold text-[#F4F4F2] transition-colors">
                <Camera className="w-4 h-4 text-[#D4AF37]" />
                Sacar foto
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => void handleChallengePhotoSelect(e)}
                  className="hidden"
                />
              </label>
              <label className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-dashed border-[#3A4152] hover:border-[#C9A45C] bg-[#0E1014]/70 cursor-pointer text-xs font-semibold text-[#F4F4F2] transition-colors">
                <ImagePlus className="w-4 h-4 text-[#60A5FA]" />
                Subir foto
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleChallengePhotoSelect(e)}
                  className="hidden"
                />
              </label>
            </div>
          )}
          {challengePhotoError && (
            <p className="text-[11px] text-[#FCA5A5]">{challengePhotoError}</p>
          )}
        </div>

        {!challengeDateValid && (
          <p className="text-[11px] text-[#FCA5A5]">
            La fecha debe estar dentro de la temporada {season.year} ({decAllowed ? '1 Ene – 31 Dic' : '1 Ene – 30 Nov'}).
          </p>
        )}

        <button
          type="submit"
          disabled={!canSubmitChallenge}
          className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 ${
            canSubmitChallenge
              ? 'bg-[#D4AF37] hover:bg-[#E2BE4C] text-[#0E1014]'
              : 'bg-[#262B36] text-[#9CA3AF]/60 cursor-not-allowed'
          }`}
        >
          {savingChallenge ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Subiendo y registrando...
            </>
          ) : (
            `Registrar Desafío (${signedChallengePoints >= 0 ? `+${signedChallengePoints}` : signedChallengePoints} pts)`
          )}
        </button>
      </form>

      {/* NUEVA SECCIÓN: Conexión con Google Drive ("La Odisea") */}
      <section className="odisea-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-[#3B82F6]" />
            <h3 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#C9A45C]">
              Google Drive · Fotos del Feed
            </h3>
          </div>
          <a
            href={DRIVE_ROOT_FOLDER_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#60A5FA] hover:text-[#93C5FD]"
          >
            Abrir carpeta
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
          Carpeta raíz vinculada: <strong className="text-[#F4F4F2]">La Odisea</strong> (
          <code className="text-[10px] text-[#C9A45C]">1-EqoCkB91BdqaVhMlF2mC1PdNVH3r6I7</code>).
          Pegá acá la URL del Web App creado con{' '}
          <code className="text-[10px] text-[#F4F4F2]">google-apps-script/drive-upload.gs</code>{' '}
          para que cada foto vaya directo a la subcarpeta del jugador y se vea en el Feed.
        </p>

        <div className="space-y-2">
          <input
            type="url"
            placeholder="https://script.google.com/macros/s/.../exec"
            value={driveUrlInput}
            onChange={(e) => {
              setDriveUrlInput(e.target.value);
              setDriveTestResult(null);
            }}
            className="w-full rounded-xl bg-[#0E1014] border border-[#262B36] focus:border-[#C9A45C] px-3 py-2 text-xs text-[#F4F4F2] placeholder:text-[#9CA3AF]/50 focus:outline-none"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-[#9CA3AF]">
              Estado:{' '}
              <strong className={activeDriveEndpoint ? 'text-emerald-400' : 'text-amber-300'}>
                {activeDriveEndpoint ? 'Conectado a Drive' : 'Preview local (sin URL aún)'}
              </strong>
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleTestDrive()}
                disabled={testingDrive}
                className="px-3 py-1.5 rounded-lg bg-[#0E1014] border border-[#262B36] hover:border-[#3B82F6] text-xs font-semibold text-[#F4F4F2] inline-flex items-center gap-1"
              >
                {testingDrive && <Loader2 className="w-3 h-3 animate-spin" />}
                Probar
              </button>
              <button
                type="button"
                onClick={() =>
                  void onSaveSeason({
                    ...season,
                    drive_upload_url: driveUrlInput.trim() || null,
                  })
                }
                className="px-3.5 py-1.5 rounded-lg bg-[#D4AF37] text-[#0E1014] text-xs font-bold"
              >
                Guardar URL
              </button>
            </div>
          </div>

          {driveTestResult && (
            <p
              className={`text-[11px] rounded-lg px-2.5 py-1.5 border ${
                driveTestResult.ok
                  ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-300'
                  : 'bg-[#C2413B]/15 border-[#C2413B]/45 text-[#FCA5A5]'
              }`}
            >
              {driveTestResult.message}
            </p>
          )}
        </div>
      </section>

      {/* Acceso rápido a cierres mensuales */}
      <div className="odisea-card rounded-2xl p-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-bold text-[#F4F4F2]">Cierres Mensuales y Correcciones</h3>
          <p className="text-[11px] text-[#9CA3AF] mt-0.5">
            Otorgá Bonus +10 en Meses y editá o borrá cualquier carga desde el Feed.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToMonthly}
          className="px-3 py-2 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 text-xs font-semibold text-[#F5DFA0] shrink-0"
        >
          Ir a Meses
        </button>
      </div>

      {/* Editar los participantes + vínculo a subcarpeta de Google Drive */}
      <section className="odisea-card rounded-2xl p-4 space-y-3">
        <div>
          <h3 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#C9A45C]">
            Los {players.length} Participantes, Clanes y Subcarpetas Drive
          </h3>
          <p className="text-[11px] text-[#9CA3AF] mt-0.5">
            El nombre y banner de cada clan lo edita cualquiera de sus integrantes desde su propio perfil.
          </p>
        </div>

        <div className="space-y-2.5">
          {players.map((p) => {
            const draft = playerDrafts[p.id] ?? p;
            return (
              <div
                key={p.id}
                className="rounded-xl bg-[#0E1014] border border-[#262B36] p-3 space-y-2"
              >
                <div className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={draft.name}
                    placeholder="Nombre completo"
                    onChange={(e) =>
                      setPlayerDrafts((prev) => ({
                        ...prev,
                        [p.id]: { ...draft, name: e.target.value },
                      }))
                    }
                    className="col-span-7 rounded-lg bg-[#171A21] border border-[#262B36] px-2.5 py-1.5 text-xs text-[#F4F4F2] focus:outline-none focus:border-[#C9A45C]"
                  />
                  <input
                    type="text"
                    value={draft.nickname}
                    placeholder="Apodo"
                    onChange={(e) =>
                      setPlayerDrafts((prev) => ({
                        ...prev,
                        [p.id]: { ...draft, nickname: e.target.value },
                      }))
                    }
                    className="col-span-5 rounded-lg bg-[#171A21] border border-[#262B36] px-2.5 py-1.5 text-xs text-[#F4F4F2] focus:outline-none focus:border-[#C9A45C]"
                  />
                </div>

                {/* Subcarpeta personal de Google Drive */}
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-3.5 h-3.5 text-[#C9A45C] shrink-0" />
                  <select
                    aria-label={`Subcarpeta Drive de ${draft.nickname}`}
                    value={draft.drive_folder_id ?? ''}
                    onChange={(e) =>
                      setPlayerDrafts((prev) => ({
                        ...prev,
                        [p.id]: { ...draft, drive_folder_id: e.target.value || null },
                      }))
                    }
                    className="flex-1 rounded-lg bg-[#171A21] border border-[#262B36] px-2.5 py-1.5 text-xs text-[#F4F4F2] focus:outline-none focus:border-[#C9A45C]"
                  >
                    <option value="">Auto por nombre en Drive / La Odisea</option>
                    {KNOWN_DRIVE_SUBFOLDERS.map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        Drive / La Odisea / {folder.name}
                      </option>
                    ))}
                  </select>
                  <a
                    href={getDriveFolderUrl(draft.drive_folder_id)}
                    target="_blank"
                    rel="noreferrer"
                    title="Abrir subcarpeta en Google Drive"
                    className="p-1.5 rounded-lg bg-[#171A21] border border-[#262B36] text-[#60A5FA] hover:text-[#93C5FD]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Grupo de ${draft.nickname}`}
                    value={draft.team_id ?? ''}
                    onChange={(e) =>
                      setPlayerDrafts((prev) => ({
                        ...prev,
                        [p.id]: { ...draft, team_id: e.target.value || null },
                      }))
                    }
                    className="flex-1 rounded-lg bg-[#171A21] border border-[#262B36] px-2.5 py-1.5 text-xs text-[#F4F4F2] focus:outline-none focus:border-[#C9A45C]"
                  >
                    <option value="">Solo Individual (Sin grupo)</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const trimmedName = draft.name.trim();
                      const parts = trimmedName.split(/\s+/);
                      const initials =
                        parts.length >= 2
                          ? `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
                          : trimmedName.slice(0, 2).toUpperCase();
                      const updated: Player = {
                        ...draft,
                        initials: initials || draft.initials,
                      };
                      void onSavePlayer(updated);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#D4AF37] text-[#0E1014] text-xs font-bold shrink-0"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Control oficial de Temporada 2027 vs Período de Prueba 2026 */}
      <section className="odisea-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarCog className="w-4 h-4 text-[#C9A45C]" />
            <h3 className="font-epic text-xs font-bold uppercase tracking-[0.14em] text-[#C9A45C]">
              Control de Temporada
            </h3>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              season.year === 2027
                ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                : 'bg-amber-500/15 border-amber-400/50 text-amber-200'
            }`}
          >
            {season.year === 2027 ? 'Temporada 2027 activa' : 'En período de prueba'}
          </span>
        </div>

        <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
          {season.year === 2027
            ? 'Temporada oficial 2027 activa: se permiten cargas del 1 de enero al 30 de noviembre de 2027. Podés volver a la prueba cuando quieras sin perder datos.'
            : 'Actualmente en período de prueba (Dic 2026 habilitado). Cuando estés listo, tocá el botón para iniciar la Temporada 2027.'}
        </p>

        {season.year !== 2027 ? (
          <button
            type="button"
            onClick={() => {
              setYearInput('2027');
              setRefDateInput('');
              void onSaveSeason({ ...season, year: 2027, reference_date: null });
            }}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#C9A45C] to-[#D4AF37] text-[#0E1014] text-xs font-extrabold tracking-wide shadow-[0_6px_20px_-6px_rgba(212,175,55,0.5)] hover:brightness-105 transition-all"
          >
            Iniciar Temporada 2027 (1 Ene – 30 Nov 2027)
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setYearInput('2026');
              setRefDateInput('');
              void onSaveSeason({ ...season, year: 2026, reference_date: null });
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0E1014] border border-[#C9A45C]/50 hover:border-[#D4AF37] text-[#F5DFA0] text-xs font-bold transition-colors"
          >
            Volver al período de prueba (Dic 2026)
          </button>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#9CA3AF] mb-1">
              Año Temporada
            </label>
            <input
              type="number"
              value={yearInput}
              onChange={(e) => setYearInput(e.target.value)}
              className="w-full rounded-lg bg-[#0E1014] border border-[#262B36] px-3 py-2 text-xs text-[#F4F4F2] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#9CA3AF] mb-1">
              Fecha simulada (vacío = hoy real)
            </label>
            <input
              type="date"
              value={refDateInput}
              onChange={(e) => setRefDateInput(e.target.value)}
              className="w-full rounded-lg bg-[#0E1014] border border-[#262B36] px-3 py-2 text-xs text-[#F4F4F2] tabular-nums"
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => void onResetDemo()}
            className="px-3 py-2 rounded-xl bg-[#0E1014] border border-[#262B36] hover:border-[#C2413B]/55 text-xs font-medium text-[#9CA3AF] hover:text-[#FCA5A5] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar demo
          </button>
          <button
            type="button"
            onClick={() =>
              void onSaveSeason({
                ...season,
                year: Number(yearInput) || season.year,
                reference_date: refDateInput.trim() ? refDateInput.trim() : null,
              })
            }
            className="px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0E1014] text-xs font-bold"
          >
            Guardar temporada
          </button>
        </div>
      </section>
    </div>
  );
};
