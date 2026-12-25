import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/utils/format';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  width?: 'md' | 'lg' | 'xl';
}

const WIDTH_CLASSES = {
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  headerActions,
  children,
  width = 'lg',
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'w-full h-full bg-ivory dark:bg-[#1a231e] border-l border-sand dark:border-[#2d3b33] shadow-2xl flex flex-col print-container',
          WIDTH_CLASSES[width]
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-sand dark:border-[#2d3b33] bg-cream/70 dark:bg-black/15 no-print">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold text-bark dark:text-cream truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-bark-muted dark:text-cream/65 mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="p-1.5 rounded-lg text-bark-muted hover:text-bark hover:bg-linen dark:text-cream/70 dark:hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
};
