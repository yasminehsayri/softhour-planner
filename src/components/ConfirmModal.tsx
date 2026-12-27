import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  message: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  message,
  onConfirm,
  onCancel,
}) => {
  if (!message) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="soft-card animate-modal-pop w-full max-w-sm p-6 space-y-4"
        style={{ boxShadow: 'var(--shadow-float)' }}
      >
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-rose-soft)', color: 'var(--accent-rose)' }}
          >
            <AlertTriangle size={18} />
          </div>
          <div>
            <h3 className="font-serif-display text-[24px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              Confirm delete
            </h3>
            <p className="text-[12.5px] mt-1 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              {message}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-full text-[12px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-full text-[12px] font-semibold text-white cursor-pointer active:scale-95 transition-transform"
            style={{ backgroundColor: '#C84B5B' }}
          >
            Yes, delete
          </button>
        </div>
      </div>
    </div>
  );
};
