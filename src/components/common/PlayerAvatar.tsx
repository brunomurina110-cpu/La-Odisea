import React from 'react';
import type { Player } from '../../types/odisea';

interface PlayerAvatarProps {
  player: Pick<Player, 'initials' | 'avatar_url' | 'nickname'>;
  accentColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  borderWidth?: '1' | '2';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlayerAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-9 h-9 text-[11px]',
  md: 'w-10 h-10 text-xs',
  lg: 'w-11 h-11 text-sm',
  xl: 'w-14 h-14 text-base',
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  player,
  accentColor = '#C9A45C',
  size = 'md',
  borderWidth = '1',
  className = '',
}) => {
  const sizeCls = SIZE_CLASSES[size];
  const borderCls = borderWidth === '2' ? 'border-2' : 'border';

  if (player.avatar_url) {
    return (
      <img
        src={player.avatar_url}
        alt={player.nickname}
        className={`${sizeCls} ${borderCls} rounded-full object-cover shrink-0 bg-[#0E1014] ${className}`}
        style={{ borderColor: borderWidth === '2' ? accentColor : `${accentColor}88` }}
      />
    );
  }

  return (
    <span
      className={`${sizeCls} ${borderCls} rounded-full flex items-center justify-center font-bold tracking-wider text-[#F4F4F2] shrink-0 ${className}`}
      style={{
        backgroundColor: `${accentColor}20`,
        borderColor: borderWidth === '2' ? accentColor : `${accentColor}66`,
      }}
    >
      {player.initials}
    </span>
  );
};
