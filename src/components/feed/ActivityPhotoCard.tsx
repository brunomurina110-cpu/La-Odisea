import React from 'react';
import { ACTIVITY_META, calculateActivityPoints } from '../../engine/scoring';
import type { ActivityType, ChallengeStatus } from '../../types/odisea';

interface ActivityPhotoCardProps {
  imageUrl: string;
  type: ActivityType;
  distanceKm?: number | null;
  challengeStatus?: ChallengeStatus | null;
  points: number;
  folderName: string;
  accentColor?: string;
  alt: string;
  className?: string;
}

/**
 * Tarjeta fotográfica insignia de LA ODISEA:
 * Foto real de fondo (subida por el jugador o desde Drive) con los datos épicos
 * superpuestos por delante (pill superior, métrica hero, tramo/puntos y carpeta Drive).
 */
export const ActivityPhotoCard: React.FC<ActivityPhotoCardProps> = ({
  imageUrl,
  type,
  distanceKm = null,
  challengeStatus = null,
  points,
  folderName,
  accentColor = '#C9A45C',
  alt,
  className = '',
}) => {
  const meta = ACTIVITY_META[type];
  const calc = calculateActivityPoints({
    type,
    distanceKm,
    challengeStatus,
  });

  const heroMetric =
    (type === 'correr' || type === 'bici') && distanceKm != null && distanceKm > 0
      ? `${distanceKm} km`
      : type === 'gym'
        ? 'Gym'
        : type === 'entreno'
          ? 'Entrenamiento'
          : challengeStatus === 'failed'
            ? 'Fallado'
            : 'Cumplido';

  const ptsText = points > 0 ? `+${points} pts` : `${points} pts`;
  const subtitle =
    type === 'gym' || type === 'entreno'
      ? `Sesión completa · ${ptsText}`
      : `${calc.tierLabel} · ${ptsText}`;

  return (
    <div
      className={`relative w-full aspect-[10/7] bg-[#0A0C10] overflow-hidden select-none ${className}`}
    >
      {/* Foto real de fondo */}
      <img
        src={imageUrl}
        alt={alt}
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />

      {/* Velos oscuros sutiles para garantizar legibilidad sobre cualquier foto */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(14,16,20,0.52) 0%, rgba(14,16,20,0.08) 38%, rgba(14,16,20,0.48) 68%, rgba(14,16,20,0.92) 100%)',
        }}
      />

      {/* Sutil resplandor del color de equipo en la esquina superior derecha */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 82% 18%, ${accentColor}26 0%, transparent 55%)`,
        }}
      />

      {/* Pill superior izquierdo: LA ODISEA · ACTIVIDAD */}
      <div className="absolute top-3.5 left-3.5 z-10">
        <span
          className="inline-flex items-center px-3 py-1 rounded-full bg-[#0E1014]/75 backdrop-blur-md text-[11px] font-bold tracking-[0.14em] uppercase text-[#F4F4F2] shadow-md"
          style={{ border: `1px solid ${accentColor}75` }}
        >
          LA ODISEA · {meta.label}
        </span>
      </div>

      {/* Datos principales superpuestos abajo */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-3.5 pt-8 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F4F4F2] tabular-nums leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
            {heroMetric}
          </div>
          <p className="mt-1.5 text-xs sm:text-[13px] font-medium text-[#D1D5DB] truncate drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">
            {subtitle}
          </p>
        </div>

        <span
          className="text-[11px] font-semibold tracking-wide shrink-0 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]"
          style={{ color: accentColor }}
        >
          Drive / La Odisea / {folderName}
        </span>
      </div>
    </div>
  );
};
