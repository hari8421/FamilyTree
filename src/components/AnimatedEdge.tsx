import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface AnimatedEdgeProps {
  px: number;
  py: number;
  cx: number;
  cy: number;
  active: boolean;
}

interface Coords {
  px: number;
  py: number;
  cx: number;
  cy: number;
}

function buildPath(coords: Coords): string {
  const bend = (coords.cy - coords.py) * 0.55;
  return `M ${coords.px} ${coords.py} C ${coords.px} ${coords.py + bend}, ${coords.cx} ${coords.cy - bend}, ${coords.cx} ${coords.cy}`;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function AnimatedEdge({ px, py, cx, cy, active }: AnimatedEdgeProps) {
  const current = useRef<Coords>({ px, py, cx, cy });
  const [d, setD] = useState(() => buildPath(current.current));

  useEffect(() => {
    const from: Coords = { ...current.current };
    const to: Coords = { px, py, cx, cy };
    if (from.px === to.px && from.py === to.py && from.cx === to.cx && from.cy === to.cy) return;

    let frame = 0;
    const start = performance.now();
    const duration = 500;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = easeOutCubic(progress);
      const next: Coords = {
        px: from.px + (to.px - from.px) * eased,
        py: from.py + (to.py - from.py) * eased,
        cx: from.cx + (to.cx - from.cx) * eased,
        cy: from.cy + (to.cy - from.cy) * eased,
      };
      current.current = next;
      setD(buildPath(next));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [px, py, cx, cy]);

  return (
    <motion.path
      className={`edge ${active ? 'is-active' : ''}`}
      d={d}
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      transition={{
        pathLength: { duration: 0.65, ease: 'easeOut' },
        opacity: { duration: 0.25 },
      }}
    />
  );
}
