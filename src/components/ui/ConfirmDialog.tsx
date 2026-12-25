import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = false,
}) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium border border-sand dark:border-[#2d3b33] hover:bg-linen dark:hover:bg-white/10 text-bark dark:text-cream"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={
              danger
                ? 'px-4 py-2 rounded-lg text-sm font-medium bg-clay-red text-white hover:opacity-90'
                : 'px-4 py-2 rounded-lg text-sm font-medium bg-terracotta text-white hover:bg-terracotta-dark'
            }
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div
          className={
            danger
              ? 'p-2 rounded-full bg-clay-red-soft text-clay-red shrink-0'
              : 'p-2 rounded-full bg-ochre-soft text-ochre shrink-0'
          }
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className="text-sm text-bark-muted dark:text-cream/80 leading-relaxed">
          {description}
        </p>
      </div>
    </Modal>
  );
};
