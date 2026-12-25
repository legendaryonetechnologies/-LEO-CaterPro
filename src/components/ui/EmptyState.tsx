import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 border border-dashed border-sand dark:border-[#2d3b33] rounded-2xl bg-cream/40 dark:bg-black/10">
      <div className="p-3 rounded-2xl bg-linen dark:bg-white/10 text-bark-muted dark:text-cream/70 mb-3">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-display text-lg font-semibold text-bark dark:text-cream">{title}</h3>
      <p className="text-sm text-bark-muted dark:text-cream/65 max-w-md mt-1 mb-4">
        {description}
      </p>
      {action}
    </div>
  );
};
