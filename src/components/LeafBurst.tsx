import type { CSSProperties } from 'react';

const COLORS = ['#2f5d46', '#c2673f', '#d6a13d', '#7c8f6b', '#b5842a', '#3d7a80'];

export function LeafBurst({ burstKey }: { burstKey: number }) {
  if (!burstKey) return null;

  const leaves = Array.from({ length: 22 }, (_, index) => {
    const angle = (index / 22) * Math.PI * 2 + (index % 3) * 0.35;
    const distance = 90 + ((index * 37) % 150);
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance - 30;
    const rotation = 180 + ((index * 73) % 360);
    const delay = (index % 5) * 0.035;
    const size = 8 + (index % 4) * 3;
    return {
      dx,
      dy,
      rotation,
      delay,
      size,
      color: COLORS[index % COLORS.length],
      round: index % 4 === 0,
    };
  });

  return (
    <div className="leaf-burst" key={burstKey} aria-hidden="true">
      {leaves.map((leaf, index) => (
        <span
          key={index}
          className={`burst-leaf ${leaf.round ? 'is-round' : ''}`}
          style={
            {
              '--dx': `${leaf.dx}px`,
              '--dy': `${leaf.dy}px`,
              '--rot': `${leaf.rotation}deg`,
              '--d': `${leaf.delay}s`,
              '--c': leaf.color,
              '--s': `${leaf.size}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
