import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Download,
  Eraser,
  GitMerge,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { CanvasStylePicker } from './CanvasStylePicker';
import { accentFor } from '../data';
import type { CanvasThemeId } from '../canvasThemes';

export interface SearchResult {
  key: string;
  nodeId: string;
  name: string;
  subtitle: string;
  photo: string;
}

interface HeaderProps {
  stats: { members: number; generations: number; branches: number };
  theme: CanvasThemeId;
  onThemeChange: (theme: CanvasThemeId) => void;
  query: string;
  onQueryChange: (value: string) => void;
  searchResults: SearchResult[];
  onPickResult: (nodeId: string) => void;
  onAdd: () => void;
  onOpenExport: () => void;
  onImport: () => void;
  onOpenCombine: () => void;
  onResetSample: () => void;
  onClearAll: () => void;
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="stat">
      <motion.strong
        key={value}
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
      >
        {value}
      </motion.strong>
      <span>{label}</span>
    </div>
  );
}

export function Header({
  stats,
  theme,
  onThemeChange,
  query,
  onQueryChange,
  searchResults,
  onPickResult,
  onAdd,
  onOpenExport,
  onImport,
  onOpenCombine,
  onResetSample,
  onClearAll,
}: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handlePointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (moreRef.current && !moreRef.current.contains(target)) setMenuOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  const toggleSearch = () => {
    if (searchOpen) {
      onQueryChange('');
      setSearchOpen(false);
    } else {
      setSearchOpen(true);
    }
  };

  const pick = (nodeId: string) => {
    onPickResult(nodeId);
    setSearchOpen(false);
  };

  const hasQuery = query.trim().length > 0;

  return (
    <header className="app-header">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 21V9M12 13c-4.2 0-6.5-2.3-6.5-6 3.8 0 6.5 2.3 6.5 6Zm0-2.5c3.8 0 6.2-2.3 6.2-5.8-3.8 0-6.2 2.3-6.2 5.8Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="20" r="1.6" fill="#e8a15d" />
          </svg>
        </div>
        <div className="brand-text">
          <span className="brand-name">Branches</span>
          <span className="brand-tag">A living family atlas</span>
        </div>
      </div>

      <div className="header-stats" aria-label="Family summary">
        <Stat value={stats.members} label="People" />
        <span className="stat-dot" aria-hidden="true" />
        <Stat value={stats.generations} label="Generations" />
        <span className="stat-dot" aria-hidden="true" />
        <Stat value={stats.branches} label="Branches" />
      </div>

      <div className="header-actions">
        <div className={`search-box ${searchOpen ? 'is-open' : ''}`} ref={searchRef}>
          <Search size={16} aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Find a family member…"
            aria-label="Search family members"
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onQueryChange('')}
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
          <AnimatePresence>
            {hasQuery && (
              <motion.div
                className="search-results"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.16 }}
              >
                {searchResults.length > 0 ? (
                  searchResults.map((result) => (
                    <button
                      type="button"
                      key={result.key}
                      className="search-result"
                      onClick={() => pick(result.nodeId)}
                    >
                      <Avatar
                        photo={result.photo}
                        name={result.name}
                        size="xs"
                        accent={accentFor(result.nodeId)}
                      />
                      <span className="result-copy">
                        <strong>{result.name}</strong>
                        <small>{result.subtitle}</small>
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="search-empty">No one by that name — yet.</div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          className="icon-btn mobile-search-btn"
          onClick={toggleSearch}
          aria-label={searchOpen ? 'Close search' : 'Search family members'}
        >
          {searchOpen ? <X size={18} /> : <Search size={18} />}
        </button>

        <CanvasStylePicker theme={theme} onThemeChange={onThemeChange} />

        <button
          type="button"
          className="btn-secondary header-export"
          onClick={onOpenExport}
          aria-label="Export your family tree"
          title="Export"
        >
          <Download size={16} aria-hidden="true" />
          <span>Export</span>
        </button>

        <button type="button" className="btn-primary header-add" onClick={onAdd} aria-label="Add a family member">
          <Plus size={17} strokeWidth={2.4} />
          <span>Add member</span>
        </button>

        <div className="more-wrap" ref={moreRef}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="More options"
            aria-expanded={menuOpen}
          >
            <MoreHorizontal size={20} />
          </button>
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                className="more-menu"
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.16 }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onImport();
                  }}
                >
                  <Upload size={15} /> Import backup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenCombine();
                  }}
                >
                  <GitMerge size={15} /> Combine another tree
                </button>
                <div className="menu-sep" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onResetSample();
                  }}
                >
                  <RotateCcw size={15} /> Restore sample family
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    setMenuOpen(false);
                    onClearAll();
                  }}
                >
                  <Eraser size={15} /> Clear canvas
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
