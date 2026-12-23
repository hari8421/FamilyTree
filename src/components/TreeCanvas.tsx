import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  Maximize2,
  Minus,
  MousePointer2,
  Plus,
  Sprout,
} from 'lucide-react';
import { PersonCard } from './PersonCard';
import { AnimatedEdge } from './AnimatedEdge';
import { TreeBackground, type CanvasThemeId } from '../canvasThemes';
import { CARD_H, CARD_W, type LayoutResult } from '../treeLayout';
import type { FamilyState, FocusRequest } from '../types';

const MIN_SCALE = 0.22;
const MAX_SCALE = 1.8;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

interface View {
  x: number;
  y: number;
  scale: number;
}

interface TreeCanvasProps {
  layout: LayoutResult;
  canvasTheme: CanvasThemeId;
  family: FamilyState;
  selectedId: string | null;
  recentId: string | null;
  matchedIds: Set<string>;
  isSearching: boolean;
  focusRequest: FocusRequest | null;
  fitRequest: number;
  panelOpen: boolean;
  isMobile: boolean;
  onSelect: (id: string | null) => void;
  onAddChild: (id: string) => void;
  onToggleCollapse: (id: string) => void;
  onCollapseAll: () => void;
  onExpandAll: () => void;
  onAddFirst: () => void;
}

export function TreeCanvas({
  layout,
  canvasTheme,
  family,
  selectedId,
  recentId,
  matchedIds,
  isSearching,
  focusRequest,
  fitRequest,
  panelOpen,
  isMobile,
  onSelect,
  onAddChild,
  onToggleCollapse,
  onCollapseAll,
  onExpandAll,
  onAddFirst,
}: TreeCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ x: 0, y: 0, scale: 1 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const [dragging, setDragging] = useState(false);

  const fittedRef = useRef(false);
  const lastFitRef = useRef(fitRequest);
  const lastFocusRef = useRef(0);

  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const panRef = useRef<{ x: number; y: number; view: View } | null>(null);
  const pinchRef = useRef<{ dist: number; cx: number; cy: number; view: View } | null>(null);

  const hasNodes = layout.order.length > 0;

  const visibleWidth = () => {
    if (panelOpen && !isMobile && size.w >= 1024) return Math.max(320, size.w - 392);
    return size.w;
  };

  const visibleHeight = () => {
    if (panelOpen && isMobile) {
      const sheetHeight = Math.min(window.innerHeight * 0.78, 680);
      return Math.max(110, size.h - sheetHeight);
    }
    return size.h;
  };

  const fitView = useCallback(() => {
    if (layout.width <= 0 || layout.height <= 0 || size.w <= 0 || size.h <= 0) return;
    const padX = isMobile ? 24 : 48;
    const padTop = isMobile ? 52 : 56;
    const padBottom = isMobile ? 86 : 88;
    const availW = Math.max(180, visibleWidth() - padX * 2);
    const availH = Math.max(140, size.h - padTop - padBottom);
    const scale = clamp(Math.min(availW / layout.width, availH / layout.height), MIN_SCALE, 1);
    const x = padX + (visibleWidth() - layout.width * scale) / 2;
    const y = padTop + (availH - layout.height * scale) / 2;
    setView({ x, y, scale });
    // visibleWidth/visibleHeight read the latest size, panel and breakpoint values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout.width, layout.height, size.w, size.h, panelOpen, isMobile]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const update = () => setSize({ w: element.clientWidth, h: element.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!fittedRef.current && size.w > 0 && hasNodes) {
      fitView();
      fittedRef.current = true;
    }
  }, [size.w, size.h, hasNodes, fitView]);

  useEffect(() => {
    if (fitRequest !== lastFitRef.current) {
      lastFitRef.current = fitRequest;
      if (hasNodes) fitView();
    }
  }, [fitRequest, hasNodes, fitView]);

  useEffect(() => {
    if (!focusRequest || focusRequest.nonce === lastFocusRef.current) return;
    lastFocusRef.current = focusRequest.nonce;
    const pos = layout.nodes[focusRequest.id];
    if (!pos) return;
    const targetScale = clamp(Math.max(viewRef.current.scale, isMobile ? 0.68 : 0.82), 0.5, 1.05);
    const vw = visibleWidth();
    const vh = visibleHeight();
    setView({
      scale: targetScale,
      x: vw / 2 - (pos.x + CARD_W / 2) * targetScale,
      y: vh / 2 - (pos.y + CARD_H / 2) * targetScale,
    });
    // Only a new focus request should move the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest, layout.nodes, panelOpen, isMobile, size.w, size.h]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      setView((previous) => {
        const factor = Math.exp(-delta * 0.0014);
        const nextScale = clamp(previous.scale * factor, MIN_SCALE, MAX_SCALE);
        const contentX = (localX - previous.x) / previous.scale;
        const contentY = (localY - previous.y) / previous.scale;
        return {
          scale: nextScale,
          x: localX - contentX * nextScale,
          y: localY - contentY * nextScale,
        };
      });
    };
    element.addEventListener('wheel', handleWheel, { passive: false });
    return () => element.removeEventListener('wheel', handleWheel);
  }, []);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('[data-card], button, a, input, textarea, select, [data-no-pan]')) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const element = viewportRef.current;
    if (!element) return;

    element.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.current.size === 1) {
      panRef.current = { x: event.clientX, y: event.clientY, view: viewRef.current };
      pinchRef.current = null;
      setDragging(true);
    } else if (pointers.current.size === 2) {
      const [first, second] = [...pointers.current.values()];
      pinchRef.current = {
        dist: Math.hypot(first.x - second.x, first.y - second.y),
        cx: (first.x + second.x) / 2,
        cy: (first.y + second.y) / 2,
        view: viewRef.current,
      };
      panRef.current = null;
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.current.size === 1 && panRef.current) {
      const dx = event.clientX - panRef.current.x;
      const dy = event.clientY - panRef.current.y;
      setView({ ...panRef.current.view, x: panRef.current.view.x + dx, y: panRef.current.view.y + dy });
      return;
    }

    if (pointers.current.size === 2 && pinchRef.current) {
      const element = viewportRef.current;
      if (!element) return;
      const [first, second] = [...pointers.current.values()];
      const dist = Math.hypot(first.x - second.x, first.y - second.y);
      const rect = element.getBoundingClientRect();
      const localX = pinchRef.current.cx - rect.left;
      const localY = pinchRef.current.cy - rect.top;
      const previous = pinchRef.current.view;
      const nextScale = clamp(previous.scale * (dist / Math.max(pinchRef.current.dist, 1)), MIN_SCALE, MAX_SCALE);
      const contentX = (localX - previous.x) / previous.scale;
      const contentY = (localY - previous.y) / previous.scale;
      setView({
        scale: nextScale,
        x: localX - contentX * nextScale,
        y: localY - contentY * nextScale,
      });
    }
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) {
      panRef.current = null;
      pinchRef.current = null;
      setDragging(false);
    } else if (pointers.current.size === 1) {
      const remaining = [...pointers.current.values()][0];
      panRef.current = { x: remaining.x, y: remaining.y, view: viewRef.current };
      pinchRef.current = null;
    }
  };

  const handleBackgroundClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onSelect(null);
  };

  const zoomAtCenter = (factor: number) => {
    setView((previous) => {
      const cx = visibleWidth() / 2;
      const cy = visibleHeight() / 2;
      const nextScale = clamp(previous.scale * factor, MIN_SCALE, MAX_SCALE);
      const contentX = (cx - previous.x) / previous.scale;
      const contentY = (cy - previous.y) / previous.scale;
      return {
        scale: nextScale,
        x: cx - contentX * nextScale,
        y: cy - contentY * nextScale,
      };
    });
  };

  const joints = new Map<string, { x: number; y: number; active: boolean }>();
  for (const edge of layout.edges) {
    const parent = layout.nodes[edge.parentId];
    if (!parent) continue;
    const existing = joints.get(edge.parentId);
    const active = selectedId === edge.parentId || selectedId === edge.childId;
    if (existing) {
      existing.active = existing.active || active;
    } else {
      joints.set(edge.parentId, {
        x: parent.x + CARD_W / 2,
        y: parent.y + CARD_H,
        active,
      });
    }
  }

  return (
    <div
      ref={viewportRef}
      data-theme={canvasTheme}
      className={`tree-viewport ${dragging ? 'is-dragging' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={handleBackgroundClick}
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={canvasTheme}
          className="tree-scene-layer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <TreeBackground theme={canvasTheme} />
        </motion.div>
      </AnimatePresence>

      {hasNodes && (
        <motion.div
          className="tree-plane"
          initial={false}
          animate={{ x: view.x, y: view.y, scale: view.scale }}
          transition={
            dragging
              ? { duration: 0 }
              : { type: 'spring', stiffness: 190, damping: 26, mass: 0.9 }
          }
          style={{ width: layout.width, height: layout.height }}
        >
          <svg
            className="connections"
            width={layout.width}
            height={layout.height}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            aria-hidden="true"
          >
            <AnimatePresence>
              {layout.edges.map(({ parentId, childId }) => {
                const parent = layout.nodes[parentId];
                const child = layout.nodes[childId];
                if (!parent || !child) return null;
                const active = selectedId === parentId || selectedId === childId;
                return (
                  <AnimatedEdge
                    key={`${parentId}-${childId}`}
                    px={parent.x + CARD_W / 2}
                    py={parent.y + CARD_H}
                    cx={child.x + CARD_W / 2}
                    cy={child.y}
                    active={active}
                  />
                );
              })}
            </AnimatePresence>
            <AnimatePresence>
              {[...joints.entries()].map(([parentId, joint]) => (
                <motion.circle
                  key={parentId}
                  className={`joint ${joint.active ? 'is-active' : ''}`}
                  cx={joint.x}
                  cy={joint.y}
                  r={4}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                />
              ))}
            </AnimatePresence>
          </svg>

          <AnimatePresence>
            {layout.order.map((id, index) => {
              const node = family.nodes[id];
              const pos = layout.nodes[id];
              if (!node || !pos) return null;
              return (
                <PersonCard
                  key={id}
                  node={node}
                  pos={pos}
                  index={index}
                  selected={selectedId === id}
                  recent={recentId === id}
                  dimmed={isSearching && !matchedIds.has(id)}
                  onSelect={onSelect}
                  onAddChild={onAddChild}
                  onToggleCollapse={onToggleCollapse}
                />
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {hasNodes && !panelOpen && (
        <div className="canvas-hint">
          <MousePointer2 size={13} aria-hidden="true" />
          <span>{isMobile ? 'Tap a card to open · Pinch to zoom' : 'Drag to wander · Scroll to zoom'}</span>
        </div>
      )}

      {hasNodes && (
        <div className="canvas-toolbar" data-no-pan>
          <button type="button" className="tool-btn" onClick={() => zoomAtCenter(1 / 1.2)} aria-label="Zoom out" title="Zoom out">
            <Minus size={17} />
          </button>
          <span className="zoom-readout" aria-live="polite">
            {Math.round(view.scale * 100)}%
          </span>
          <button type="button" className="tool-btn" onClick={() => zoomAtCenter(1.2)} aria-label="Zoom in" title="Zoom in">
            <Plus size={17} />
          </button>
          <span className="tool-sep" aria-hidden="true" />
          <button type="button" className="tool-btn" onClick={fitView} aria-label="Fit tree to screen" title="Fit tree to screen">
            <Maximize2 size={16} />
          </button>
          <span className="tool-sep" aria-hidden="true" />
          <button
            type="button"
            className="tool-btn"
            onClick={onCollapseAll}
            aria-label="Collapse all branches"
            title="Collapse all branches"
          >
            <ChevronsDownUp size={16} />
          </button>
          <button
            type="button"
            className="tool-btn"
            onClick={onExpandAll}
            aria-label="Expand all branches"
            title="Expand all branches"
          >
            <ChevronsUpDown size={16} />
          </button>
        </div>
      )}

      {!hasNodes && (
        <div className="empty-state">
          <div className="empty-art">
            <Sprout size={48} strokeWidth={1.4} aria-hidden="true" />
          </div>
          <h2>Every family starts with one name.</h2>
          <p>
            Plant the first person here, then add partners, children, parents, and as many branches as your
            story needs.
          </p>
          <button type="button" className="btn-primary" onClick={onAddFirst}>
            <Plus size={17} aria-hidden="true" /> Plant the first person
          </button>
        </div>
      )}
    </div>
  );
}
