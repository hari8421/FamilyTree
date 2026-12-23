import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileJson, ImageDown, Loader2, X } from 'lucide-react';

interface ExportDialogProps {
  exporting: boolean;
  people: number;
  themeName: string;
  onClose: () => void;
  onDownloadImage: () => void;
  onDownloadBackup: () => void;
}

export function ExportDialog({
  exporting,
  people,
  themeName,
  onClose,
  onDownloadImage,
  onDownloadBackup,
}: ExportDialogProps) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
    >
      <motion.div
        className="export-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="icon-btn export-close" onClick={onClose} aria-label="Close export options">
          <X size={16} />
        </button>

        <div className="export-head">
          <span className="export-eyebrow">Export</span>
          <h3 id="export-title">Take your tree with you</h3>
          <p>Save a picture to share, or keep a backup file.</p>
        </div>

        <div className="export-options">
          <div className="export-option">
            <div className="export-option-top">
              <span className="export-icon export-icon-image" aria-hidden="true">
                <ImageDown size={21} />
              </span>
              <div>
                <strong>Share as image</strong>
                <span className="export-meta">PNG · whole tree · {themeName} scene</span>
              </div>
            </div>
            <p>
              A high-resolution picture of every branch, even the folded ones, painted in your current canvas
              style.
            </p>
            <button
              type="button"
              className="btn-primary export-go"
              onClick={onDownloadImage}
              disabled={exporting || people === 0}
            >
              {exporting ? (
                <Loader2 size={17} className="spin" aria-hidden="true" />
              ) : (
                <ImageDown size={17} aria-hidden="true" />
              )}
              {exporting ? 'Painting your tree…' : 'Download PNG'}
            </button>
            {people === 0 && <span className="export-note">Add someone to the canvas first.</span>}
          </div>

          <div className="export-option">
            <div className="export-option-top">
              <span className="export-icon export-icon-backup" aria-hidden="true">
                <FileJson size={21} />
              </span>
              <div>
                <strong>Keep a backup</strong>
                <span className="export-meta">JSON · people · stories · photos</span>
              </div>
            </div>
            <p>
              A complete file of your family data. Import it later on any device to pick up where you left off.
            </p>
            <button type="button" className="btn-secondary export-go" onClick={onDownloadBackup} disabled={exporting}>
              <FileJson size={17} aria-hidden="true" />
              Download JSON
            </button>
          </div>
        </div>

        <p className="export-foot">Your files are made on this device. Nothing is sent to a server.</p>
      </motion.div>
    </motion.div>
  );
}
