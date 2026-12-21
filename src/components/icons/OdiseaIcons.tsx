import React from 'react';
import { Bike, Dumbbell, Flame, Footprints, Medal, Swords, Trophy, Zap } from 'lucide-react';
import type { ActivityType } from '../../types/odisea';

interface IconProps {
  className?: string;
}

/** Corona de laurel clásica minimalista (1° puesto y ganadores mensuales) */
export const LaurelIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M8.5 19.5C5.2 17.6 3.5 14.3 3.5 10.6C3.5 7.4 5 4.8 7.5 3.3" />
    <path d="M15.5 19.5C18.8 17.6 20.5 14.3 20.5 10.6C20.5 7.4 19 4.8 16.5 3.3" />
    <path d="M5.4 6.7C7 6.7 8 7.6 8.2 9" />
    <path d="M4 10.8C5.7 10.6 7 11.4 7.5 12.8" />
    <path d="M5.2 15.2C6.8 14.6 8.2 15.2 9 16.5" />
    <path d="M18.6 6.7C17 6.7 16 7.6 15.8 9" />
    <path d="M20 10.8C18.3 10.6 17 11.4 16.5 12.8" />
    <path d="M18.8 15.2C17.2 14.6 15.8 15.2 15 16.5" />
    <path d="M9.5 20.5L12 19L14.5 20.5" />
  </svg>
);

/** Emblema oficial de marca LA ODISEA (casco espartano obsidiana y oro) */
export const OdiseaEmblem: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <img
    src={`${import.meta.env.BASE_URL}icons/icon-192.png`}
    alt="LA ODISEA"
    className={`${className} rounded-xl object-cover border border-[#C9A45C]/45 bg-[#0E1014]`}
  />
);

export const ActivityTypeIcon: React.FC<{ type: ActivityType; className?: string }> = ({
  type,
  className = 'w-4 h-4',
}) => {
  switch (type) {
    case 'gym':
      return <Dumbbell className={className} />;
    case 'entreno':
      return <Zap className={className} />;
    case 'correr':
      return <Footprints className={className} />;
    case 'bici':
      return <Bike className={className} />;
    case 'desafio':
      return <Swords className={className} />;
  }
};

export const TrophyBadgeIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <Trophy className={className} />
);

export const MedalBadgeIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <Medal className={className} />
);

export const GrillFireIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <Flame className={className} />
);
