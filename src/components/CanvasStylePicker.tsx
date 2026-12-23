import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Palette, Sparkles, X } from 'lucide-react';
import { CANVAS_THEMES, TreeBackground, type CanvasThemeId } from '../canvasThemes';

interface CanvasStylePickerProps {
  theme: CanvasThemeId;
  onThemeChange: (theme: CanvasThemeId) => void;
}

export function CanvasStylePicker({ theme, onThemeChange }: CanvasStylePickerProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (wrapRef.current && !wrapRef.current.contains(target)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const activeTheme = CANVAS_THEMES.find((item) => item.id === theme) ?? CANVAS_THEMES[0];

  return (
    <div className="style-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`icon-btn style-trigger ${open ? 'is-active' : ''}`}
        onClick={() => setOpen((value) => !value)}
        aria-label={`Canvas style: ${activeTheme.name}. Change canvas style.`}
        aria-expanded={open}
        title="Canvas style"
      >
        <Palette size={18} />
        <span className="style-dot" style={{ background: activeTheme.swatches[1] }} aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="style-panel"
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <div className="style-panel-head">
              <div className="style-head-copy">
                <span className="style-eyebrow">Canvas style</span>
                <strong>Choose a scene</strong>
                <p>Pick the world behind your family.</p>
              </div>
              <button type="button" className="icon-btn style-close" onClick={() => setOpen(false)} aria-label="Close canvas styles">
                <X size={16} />
              </button>
            </div>

            <div className="style-grid" role="radiogroup" aria-label="Canvas style">
              {CANVAS_THEMES.map((item) => {
                const active = item.id === theme;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`style-option ${active ? 'is-active' : ''}`}
                    onClick={() => onThemeChange(item.id)}
                  >
                    <span className="style-thumb">
                      <TreeBackground theme={item.id} />
                      {active && (
                        <span className="style-check" aria-hidden="true">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      )}
                    </span>
                    <span className="style-copy">
                      <strong>{item.name}</strong>
                      <span>{item.blurb}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="style-foot">
              <Sparkles size={13} aria-hidden="true" />
              <span>Tap a scene to preview it live. Your choice is saved on this device.</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
