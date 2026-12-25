import { format, parseISO, isValid } from 'date-fns';
import type { AppSettings } from '@/types';

export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatDisplayDate(
  dateStr: string | undefined,
  dateFormat: AppSettings['dateFormat'] = 'DD MMM YYYY'
): string {
  if (!dateStr) return '—';
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return dateStr;
  switch (dateFormat) {
    case 'DD/MM/YYYY':
      return format(parsed, 'dd/MM/yyyy');
    case 'YYYY-MM-DD':
      return format(parsed, 'yyyy-MM-dd');
    case 'DD MMM YYYY':
    default:
      return format(parsed, 'dd MMM yyyy');
  }
}

export function formatDateTime(dateStr: string | undefined): string {
  if (!dateStr) return '—';
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return dateStr;
  return format(parsed, 'dd MMM yyyy, hh:mm a');
}

export function formatTimeShort(dateTimeStr: string | undefined): string {
  if (!dateTimeStr) return '—';
  const parsed = parseISO(dateTimeStr);
  if (!isValid(parsed)) return dateTimeStr;
  return format(parsed, 'hh:mm a');
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function nextRefId(prefix: string, existingRefs: string[]): string {
  const year = new Date().getFullYear().toString().slice(-2);
  let maxNum = 0;
  for (const ref of existingRefs) {
    const match = ref.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${year}-${String(maxNum + 1).padStart(4, '0')}`;
}
