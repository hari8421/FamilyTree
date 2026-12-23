import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ToastState } from '../types';

interface ToastProps {
  toast: ToastState;
}

export function Toast({ toast }: ToastProps) {
  const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? AlertCircle : Info;

  return (
    <motion.div
      className={`toast toast-${toast.tone}`}
      role="status"
      initial={{ opacity: 0, y: -14, x: '-50%', scale: 0.96 }}
      animate={{ opacity: 1, y: 0, x: '-50%', scale: 1 }}
      exit={{ opacity: 0, y: -10, x: '-50%', scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 330, damping: 26 }}
    >
      <Icon size={17} aria-hidden="true" />
      <span>{toast.message}</span>
      {toast.action && (
        <button type="button" onClick={toast.action.onClick}>
          {toast.action.label}
        </button>
      )}
    </motion.div>
  );
}
