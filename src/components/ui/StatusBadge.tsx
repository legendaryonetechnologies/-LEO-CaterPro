import React from 'react';
import { cn } from '@/utils/format';

const STATUS_STYLES: Record<string, string> = {
  // Event statuses
  Inquiry: 'bg-ochre-soft text-ochre border-ochre/25 dark:bg-ochre/20 dark:text-amber-200',
  Quoted: 'bg-slate-teal-soft text-slate-teal border-slate-teal/25 dark:bg-slate-teal/25 dark:text-sky-200',
  Confirmed: 'bg-sage-soft text-sage border-sage/25 dark:bg-sage/25 dark:text-emerald-200',
  'In Prep': 'bg-terracotta-soft text-terracotta border-terracotta/25 dark:bg-terracotta/25 dark:text-orange-200',
  Delivered: 'bg-forest-soft text-forest border-forest/20 dark:bg-emerald-900/50 dark:text-emerald-200',
  Completed: 'bg-forest text-cream border-forest dark:bg-emerald-700',
  Cancelled: 'bg-clay-red-soft text-clay-red border-clay-red/25 dark:bg-red-950/50 dark:text-red-200',

  // Dish statuses
  Active: 'bg-sage-soft text-sage border-sage/25 dark:bg-sage/25 dark:text-emerald-200',
  Seasonal: 'bg-ochre-soft text-ochre border-ochre/25 dark:bg-ochre/20 dark:text-amber-200',
  Draft: 'bg-linen text-bark-muted border-sand dark:bg-white/10 dark:text-cream/75',
  Archived: 'bg-linen text-bark-muted border-sand opacity-75 dark:bg-white/10 dark:text-cream/60',

  // Proposal statuses
  Sent: 'bg-slate-teal-soft text-slate-teal border-slate-teal/25 dark:bg-slate-teal/25 dark:text-sky-200',
  'Revision Requested': 'bg-ochre-soft text-ochre border-ochre/25 dark:bg-ochre/20 dark:text-amber-200',
  Approved: 'bg-sage-soft text-sage border-sage/25 dark:bg-sage/25 dark:text-emerald-200',
  Rejected: 'bg-clay-red-soft text-clay-red border-clay-red/25 dark:bg-red-950/50 dark:text-red-200',
  Superseded: 'bg-linen text-bark-muted border-sand dark:bg-white/10 dark:text-cream/60',

  // Ingredient statuses
  'In Stock': 'bg-sage-soft text-sage border-sage/25 dark:bg-sage/25 dark:text-emerald-200',
  'Low Stock': 'bg-ochre-soft text-ochre border-ochre/25 dark:bg-ochre/20 dark:text-amber-200',
  'Expiring Soon': 'bg-terracotta-soft text-terracotta border-terracotta/25 dark:bg-terracotta/25 dark:text-orange-200',
  Expired: 'bg-clay-red-soft text-clay-red border-clay-red/25 dark:bg-red-950/50 dark:text-red-200',
  Ordered: 'bg-slate-teal-soft text-slate-teal border-slate-teal/25 dark:bg-slate-teal/25 dark:text-sky-200',
  'Partially Received': 'bg-ochre-soft text-ochre border-ochre/25 dark:bg-ochre/20 dark:text-amber-200',
  Received: 'bg-sage-soft text-sage border-sage/25 dark:bg-sage/25 dark:text-emerald-200',

  // Kitchen statuses
  Queued: 'bg-linen text-bark-muted border-sand dark:bg-white/10 dark:text-cream/80',
  Prepping: 'bg-ochre-soft text-ochre border-ochre/25 dark:bg-ochre/20 dark:text-amber-200',
  Cooking: 'bg-terracotta-soft text-terracotta border-terracotta/25 dark:bg-terracotta/25 dark:text-orange-200',
  'Quality Checked': 'bg-slate-teal-soft text-slate-teal border-slate-teal/25 dark:bg-slate-teal/25 dark:text-sky-200',
  Packed: 'bg-forest-soft text-forest border-forest/20 dark:bg-emerald-900/50 dark:text-emerald-200',
  Dispatched: 'bg-sage-soft text-sage border-sage/25 dark:bg-sage/25 dark:text-emerald-200',
  Served: 'bg-forest text-cream border-forest dark:bg-emerald-700',

  // Invoice statuses
  Issued: 'bg-slate-teal-soft text-slate-teal border-slate-teal/25 dark:bg-slate-teal/25 dark:text-sky-200',
  'Partially Paid': 'bg-ochre-soft text-ochre border-ochre/25 dark:bg-ochre/20 dark:text-amber-200',
  Paid: 'bg-sage-soft text-sage border-sage/25 dark:bg-sage/25 dark:text-emerald-200',
  Overdue: 'bg-clay-red-soft text-clay-red border-clay-red/25 dark:bg-red-950/50 dark:text-red-200',
  Void: 'bg-linen text-bark-muted border-sand line-through dark:bg-white/10 dark:text-cream/55',

  // Veg types
  Veg: 'bg-sage-soft text-sage border-sage/30 dark:bg-sage/25 dark:text-emerald-200',
  'Non-Veg': 'bg-clay-red-soft text-clay-red border-clay-red/30 dark:bg-red-950/50 dark:text-red-200',
  Egg: 'bg-ochre-soft text-ochre border-ochre/30 dark:bg-ochre/20 dark:text-amber-200',
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const style =
    STATUS_STYLES[status] ??
    'bg-linen text-bark border-sand dark:bg-white/10 dark:text-cream';
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap',
        style,
        className
      )}
    >
      {status}
    </span>
  );
};
