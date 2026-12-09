import React from 'react';

interface UserAvatarProps {
  src?: string;
  name?: string;
  className?: string;
}

export default function UserAvatar({ src, name = 'User', className = 'w-10 h-10' }: UserAvatarProps) {
  if (src && src.trim().length > 0) {
    return (
      <img
        src={src}
        alt={name}
        className={`${className} rounded-full object-cover border border-emerald-500/20 shrink-0`}
      />
    );
  }

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'U';

  return (
    <div
      className={`${className} rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-black text-xs shrink-0`}
    >
      {initials}
    </div>
  );
}
