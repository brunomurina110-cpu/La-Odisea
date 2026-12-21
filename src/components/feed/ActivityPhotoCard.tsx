import React from 'react';
import { ACTIVITY_META } from '../../engine/scoring';
import type { ActivityType, ChallengeStatus } from '../../types/odisea';

interface ActivityPhotoCardProps {
  imageUrl: string;
  type: ActivityType;
  distanceKm?: number | null;
  challengeStatus?: ChallengeStatus | null;
  accentColor?: string;
  alt: string;
  className?: string;
}

/**
 * Tarjeta fotográfica insignia de LA ODISEA:
 * Foto real de fondo con el pill superior y la métrica principal limpia por delante.
 */
export const ActivityPhotoCard: React.FC<ActivityPhotoCardProps> = ({
  imageUrl,
  type,
  distanceKm = null,
  challengeStatus = null,
  accentColor = '#C9A45C',
  alt,
  className = '',
}) => {
  const meta = ACTIVITY_META[type];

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

  return (
    <div
      className={`relative w-full aspect-[10/7] bg-[#0A0C10] overflow-hidden select-none ${className}`}
    >
      {/* Foto real de fondo */}
      <img
        src={imageUrl}
        alt={alt}
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Velos oscuros sutiles para garantizar legibilidad sobre cualquier foto */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(14,16,20,0.52) 0%, rgba(14,16,20,0.08) 38%, rgba(14,16,20,0.42) 70%, rgba(14,16,20,0.88) 100%)',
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

      {/* Métrica principal limpia abajo a la izquierda */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-3.5 pt-8">
        <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F4F4F2] tabular-nums leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
          {heroMetric}
        </div>
      </div>
    </div>
  );
};
