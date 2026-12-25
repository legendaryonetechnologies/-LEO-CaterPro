import React from 'react';
import { useCaterStore } from '@/store/useCaterStore';
import { Logo } from './Logo';

interface PrintHeaderProps {
  docTitle: string;
  docRef: string;
  metaRight?: string;
}

export const PrintHeader: React.FC<PrintHeaderProps> = ({
  docTitle,
  docRef,
  metaRight,
}) => {
  const settings = useCaterStore((s) => s.settings);
  return (
    <div className="print-only border-b-2 border-forest pb-4 mb-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Logo size="lg" />
          <div>
            <div className="font-display text-xl font-bold text-bark">{settings.businessName}</div>
            <div className="text-xs text-bark-muted">{settings.address}, {settings.city}, {settings.state}</div>
            <div className="text-xs text-bark-muted">{settings.phone} · {settings.email} · GSTIN: {settings.gstinDemo}</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs uppercase tracking-widest text-terracotta font-semibold">{docTitle}</div>
          <div className="font-mono font-bold text-base text-bark">{docRef}</div>
          {metaRight && <div className="text-xs text-bark-muted mt-0.5">{metaRight}</div>}
        </div>
      </div>
      <div className="mt-2 text-[10px] text-bark-muted italic">
        Demo document generated locally in LEO CaterPro — Powered by Legendary One. Not a legal tax invoice or food-safety certificate.
      </div>
    </div>
  );
};
