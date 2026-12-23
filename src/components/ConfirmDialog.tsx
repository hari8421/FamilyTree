import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import type { ConfirmState } from '../types';

interface ConfirmDialogProps {
  confirm: ConfirmState;
  onCancel: () => void;
}

export function ConfirmDialog({ confirm, onCancel }: ConfirmDialogProps) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onCancel]);

  const danger = confirm.tone === 'danger';

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onCancel}
    >
      <motion.div
        className="confirm-card"
        role="alertdialog"
        aria-modal="true"
        aria-label={confirm.title}
        initial={{ opacity: 0, y: 18, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 330, damping: 26 }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={`confirm-icon ${danger ? 'danger' : ''}`}>
          <AlertTriangle size={22} aria-hidden="true" />
        </div>
        <h3>{confirm.title}</h3>
        <p>{confirm.message}</p>
        <div className="confirm-actions">
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Keep it
          </button>
          <button
            type="button"
            className={`btn-primary ${danger ? 'btn-danger' : ''}`}
            onClick={() => {
              confirm.onConfirm();
              onCancel();
            }}
          >
            {confirm.confirmLabel}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
