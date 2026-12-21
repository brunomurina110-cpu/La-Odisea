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

/** Emblema de marca LA ODISEA (corona de laurel + tridente/lanza minimalista) */
export const OdiseaEmblem: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect
      x="1.5"
      y="1.5"
      width="37"
      height="37"
      rx="10"
      fill="#171A21"
      stroke="#C9A45C"
      strokeOpacity="0.45"
      strokeWidth="1.2"
    />
    <path
      d="M14.2 29.8C9.8 27.2 7.5 22.8 7.5 18C7.5 13.7 9.6 10.3 13 8.2"
      stroke="#D4AF37"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M25.8 29.8C30.2 27.2 32.5 22.8 32.5 18C32.5 13.7 30.4 10.3 27 8.2"
      stroke="#D4AF37"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path d="M10.2 12.6C12.2 12.6 13.4 13.8 13.8 15.6" stroke="#C9A45C" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M8.4 18.2C10.6 18 12.2 19.1 12.9 21" stroke="#C9A45C" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M10.1 24C12.1 23.2 13.8 24 14.9 25.8" stroke="#C9A45C" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M29.8 12.6C27.8 12.6 26.6 13.8 26.2 15.6" stroke="#C9A45C" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M31.6 18.2C29.4 18 27.8 19.1 27.1 21" stroke="#C9A45C" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M29.9 24C27.9 23.2 26.2 24 25.1 25.8" stroke="#C9A45C" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="20" cy="18.5" r="4.2" stroke="#F4F4F2" strokeWidth="1.7" />
    <path d="M16 30.8L20 28.4L24 30.8" stroke="#D4AF37" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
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
