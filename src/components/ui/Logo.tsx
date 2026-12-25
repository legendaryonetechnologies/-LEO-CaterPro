import React, { useState } from 'react';
import { cn } from '@/utils/format';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  darkBg?: boolean;
}

const SIZE_MAP = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
};

export const Logo: React.FC<LogoProps> = ({
  className,
  size = 'md',
  showText = false,
  darkBg = false,
}) => {
  const [srcIdx, setSrcIdx] = useState(0);
  const sources = ['/logo.png', 'https://www.legendaryone.in/logo.png'];
  const failed = srcIdx >= sources.length;

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      {!failed ? (
        <img
          src={sources[srcIdx]}
          alt="Legendary One logo"
          onError={() => setSrcIdx((i) => i + 1)}
          className={cn(
            SIZE_MAP[size],
            'rounded-lg object-contain shrink-0 bg-white/95 p-0.5 shadow-sm'
          )}
        />
      ) : (
        <div
          aria-label="LEO CaterPro"
          className={cn(
            SIZE_MAP[size],
            'rounded-lg bg-terracotta text-white font-display font-bold flex items-center justify-center shrink-0 text-sm'
          )}
        >
          LC
        </div>
      )}
      {showText && (
        <div className="leading-tight min-w-0">
          <div
            className={cn(
              'font-display font-semibold tracking-tight truncate',
              size === 'lg' ? 'text-xl' : 'text-base',
              darkBg ? 'text-cream' : 'text-bark dark:text-cream'
            )}
          >
            LEO CaterPro
          </div>
          <div
            className={cn(
              'text-[10px] uppercase tracking-wider truncate',
              darkBg ? 'text-cream/65' : 'text-bark-muted dark:text-cream/60'
            )}
          >
            By Legendary One
          </div>
        </div>
      )}
    </div>
  );
};
