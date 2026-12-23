import type { CSSProperties } from 'react';

export type CanvasThemeId = 'oak' | 'grove' | 'meadow' | 'dusk' | 'midnight' | 'blueprint';

export interface CanvasThemeMeta {
  id: CanvasThemeId;
  name: string;
  blurb: string;
  swatches: [string, string, string];
  mode: 'light' | 'dark';
}

export const THEME_STORAGE_KEY = 'branches.canvas.v1';
export const DEFAULT_CANVAS_THEME: CanvasThemeId = 'oak';

export const CANVAS_THEMES: CanvasThemeMeta[] = [
  {
    id: 'oak',
    name: 'Old Oak',
    blurb: 'A broad family oak in warm afternoon light.',
    swatches: ['#f2e7d0', '#6f9275', '#7a614c'],
    mode: 'light',
  },
  {
    id: 'grove',
    name: 'Sunlit Grove',
    blurb: 'Soft hills, tall trees, and a golden haze.',
    swatches: ['#eef0d8', '#7f9b62', '#e3b45f'],
    mode: 'light',
  },
  {
    id: 'meadow',
    name: 'Wildflower Meadow',
    blurb: 'Open hills with flowers and drifting butterflies.',
    swatches: ['#e4efe2', '#9bbf7a', '#e79a86'],
    mode: 'light',
  },
  {
    id: 'dusk',
    name: 'Twilight Orchard',
    blurb: 'A lavender and apricot sky behind quiet trees.',
    swatches: ['#8d6f9e', '#e8a07e', '#3d3358'],
    mode: 'light',
  },
  {
    id: 'midnight',
    name: 'Moonlit Night',
    blurb: 'A dark oak silhouette under stars and fireflies.',
    swatches: ['#0f2439', '#244764', '#f4d58d'],
    mode: 'dark',
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    blurb: 'A drafting-table plan with a fine line-drawn tree.',
    swatches: ['#16324d', '#2f5573', '#dbe8f3'],
    mode: 'dark',
  },
];

export function isCanvasThemeId(value: unknown): value is CanvasThemeId {
  return typeof value === 'string' && CANVAS_THEMES.some((theme) => theme.id === value);
}

export function loadCanvasTheme(): CanvasThemeId {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (isCanvasThemeId(stored)) return stored;
  } catch {
    // A missing or blocked store falls back to the default scene.
  }
  return DEFAULT_CANVAS_THEME;
}

/* ------------------------------------------------------------------ */
/* Shared drawing helpers                                              */
/* ------------------------------------------------------------------ */

/** Small deterministic generator so every scene renders identically. */
function prand(seed: number): number {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
}

interface Branch {
  d: string;
  w: number;
}

const OAK_TRUNK: Branch[] = [
  { d: 'M 800 1030 C 786 900 814 800 800 690', w: 96 },
  { d: 'M 800 770 C 800 672 792 600 798 520', w: 58 },
];

const OAK_ROOTS: Branch[] = [
  { d: 'M 800 1000 C 742 1004 678 1020 604 1034', w: 42 },
  { d: 'M 800 1000 C 858 1004 922 1020 996 1034', w: 42 },
  { d: 'M 690 1012 C 640 1000 596 1006 548 1022', w: 20 },
  { d: 'M 910 1012 C 960 1000 1004 1006 1052 1022', w: 20 },
];

const OAK_LIMBS: Branch[] = [
  { d: 'M 790 730 C 720 655 610 612 480 562', w: 46 },
  { d: 'M 806 724 C 880 648 1000 604 1120 552', w: 46 },
  { d: 'M 795 635 C 730 566 650 514 560 472', w: 42 },
  { d: 'M 805 632 C 882 548 980 486 1070 424', w: 44 },
  { d: 'M 798 560 C 800 440 790 360 808 270', w: 44 },
];

const OAK_TWIGS: Branch[] = [
  { d: 'M 612 614 C 562 562 520 520 470 460', w: 22 },
  { d: 'M 522 584 C 442 580 392 560 332 520', w: 17 },
  { d: 'M 480 562 C 452 502 432 442 420 382', w: 14 },
  { d: 'M 650 514 C 622 442 602 382 580 302', w: 22 },
  { d: 'M 600 492 C 542 442 502 392 460 352', w: 14 },
  { d: 'M 702 546 C 702 462 692 392 672 322', w: 18 },
  { d: 'M 798 470 C 760 402 730 342 700 262', w: 20 },
  { d: 'M 806 430 C 850 352 880 290 900 212', w: 24 },
  { d: 'M 800 530 C 860 462 930 412 1000 372', w: 20 },
  { d: 'M 808 300 C 800 242 790 192 780 142', w: 18 },
  { d: 'M 808 332 C 860 252 900 192 950 142', w: 16 },
  { d: 'M 978 610 C 1038 552 1088 502 1140 432', w: 22 },
  { d: 'M 1060 574 C 1140 562 1210 522 1280 472', w: 16 },
  { d: 'M 1120 552 C 1170 492 1200 442 1220 382', w: 14 },
  { d: 'M 950 494 C 970 422 990 352 1010 282', w: 22 },
  { d: 'M 1010 464 C 1070 412 1120 362 1170 312', w: 14 },
  { d: 'M 882 544 C 872 464 882 392 902 312', w: 18 },
  { d: 'M 1070 424 C 1150 420 1220 380 1280 320', w: 18 },
  { d: 'M 1180 396 C 1210 350 1240 310 1250 260', w: 10 },
  { d: 'M 1280 320 C 1310 300 1330 270 1340 240', w: 9 },
];

const OAK_CLUSTERS = [
  { x: 330, y: 430, count: 14, spread: 105, seed: 3 },
  { x: 450, y: 350, count: 16, spread: 110, seed: 11 },
  { x: 590, y: 290, count: 18, spread: 125, seed: 19 },
  { x: 730, y: 150, count: 16, spread: 120, seed: 27 },
  { x: 880, y: 140, count: 18, spread: 130, seed: 35 },
  { x: 1000, y: 270, count: 16, spread: 120, seed: 43 },
  { x: 1150, y: 330, count: 16, spread: 120, seed: 51 },
  { x: 1280, y: 400, count: 14, spread: 110, seed: 59 },
  { x: 780, y: 250, count: 10, spread: 90, seed: 67 },
  { x: 650, y: 420, count: 10, spread: 80, seed: 75 },
  { x: 980, y: 400, count: 10, spread: 90, seed: 83 },
];

const LEAF_COLORS = ['#4d7a5f', '#6a9272', '#8aa97c', '#a9bd8b', '#5b8669', '#c7aa5f'];
const LEAF_PATH = 'M0 0C9 -13 26 -15 38 -3C27 10 9 12 0 0Z';

function LeafCloud({
  clusters,
  opacity = 1,
  fallbackColors = LEAF_COLORS,
  fade = false,
}: {
  clusters: typeof OAK_CLUSTERS;
  opacity?: number;
  fallbackColors?: string[];
  fade?: boolean;
}) {
  return (
    <g opacity={opacity}>
      {clusters.flatMap((cluster) =>
        Array.from({ length: cluster.count }, (_, index) => {
          const seed = cluster.seed * 31 + index * 17;
          const angle = prand(seed) * Math.PI * 2;
          const distance = Math.pow(prand(seed + 5), 0.62) * cluster.spread;
          const x = cluster.x + Math.cos(angle) * distance;
          const y = cluster.y + Math.sin(angle) * distance * 0.72;
          const rotate = prand(seed + 9) * 360;
          const size = 0.55 + prand(seed + 13) * 0.8;
          const color = fallbackColors[Math.floor(prand(seed + 21) * fallbackColors.length)];
          const leafOpacity = fade ? 0.4 + prand(seed + 29) * 0.35 : 0.36 + prand(seed + 29) * 0.34;
          const style: CSSProperties = {
            animationDelay: `${(-prand(seed + 33) * 8).toFixed(2)}s`,
            animationDuration: `${(6 + prand(seed + 37) * 4).toFixed(2)}s`,
          };
          return (
            <path
              key={`${cluster.seed}-${index}`}
              className="scene-leaf"
              d={LEAF_PATH}
              fill={color}
              opacity={leafOpacity}
              transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rotate.toFixed(1)}) scale(${size.toFixed(2)})`}
              style={style}
            />
          );
        }),
      )}
    </g>
  );
}

function StarField({ count = 70 }: { count?: number }) {
  return (
    <g>
      {Array.from({ length: count }, (_, index) => {
        const seed = index * 23 + 7;
        const x = prand(seed) * 1600;
        const y = prand(seed + 3) * 640;
        const radius = 0.7 + prand(seed + 9) * 2;
        const opacity = 0.25 + prand(seed + 11) * 0.65;
        const bright = radius > 2.2;
        return (
          <circle
            key={index}
            className={bright ? 'scene-twinkle' : undefined}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r={radius.toFixed(2)}
            fill={bright ? '#fff2c9' : '#e6f0ff'}
            opacity={opacity}
            style={
              bright
                ? {
                    animationDelay: `${(-prand(seed + 17) * 5).toFixed(2)}s`,
                    animationDuration: `${(2.8 + prand(seed + 19) * 3).toFixed(2)}s`,
                  }
                : undefined
            }
          />
        );
      })}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 1 — Old Oak                                                   */
/* ------------------------------------------------------------------ */

function OakScene() {
  return (
    <svg className="scene-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="oak-sun-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f8d892" stopOpacity="0.95" />
          <stop offset="42%" stopColor="#f2c878" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#f2c878" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oak-bark" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#6c5846" />
          <stop offset="48%" stopColor="#8d7259" />
          <stop offset="100%" stopColor="#5f4e3f" />
        </linearGradient>
        <linearGradient id="oak-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d8c9a5" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#cbb991" stopOpacity="0.8" />
        </linearGradient>
      </defs>

      <circle cx="1250" cy="170" r="270" fill="url(#oak-sun-glow)" />
      <circle cx="1250" cy="170" r="76" fill="#f3cc80" opacity="0.55" />

      <g className="scene-cloud" fill="#fff8ea" opacity="0.55">
        <ellipse cx="330" cy="170" rx="150" ry="34" />
        <ellipse cx="420" cy="146" rx="90" ry="28" />
        <ellipse cx="250" cy="152" rx="70" ry="22" />
        <ellipse cx="1070" cy="90" rx="120" ry="24" opacity="0.7" />
        <ellipse cx="1160" cy="72" rx="70" ry="18" opacity="0.7" />
      </g>

      {/* Soft far foliage gives the crown depth behind the branches. */}
      <g fill="#6d9175" opacity="0.17">
        <ellipse cx="380" cy="410" rx="185" ry="150" />
        <ellipse cx="590" cy="260" rx="210" ry="165" />
        <ellipse cx="810" cy="200" rx="235" ry="175" />
        <ellipse cx="1030" cy="250" rx="215" ry="160" />
        <ellipse cx="1230" cy="380" rx="190" ry="150" />
        <ellipse cx="760" cy="360" rx="250" ry="140" />
      </g>

      <path d="M 0 900 C 280 862 520 884 800 902 C 1080 920 1340 872 1600 892 L 1600 1000 L 0 1000 Z" fill="url(#oak-ground)" />

      <g fill="none" stroke="url(#oak-bark)" strokeLinecap="round" strokeLinejoin="round" opacity="0.86">
        {OAK_TRUNK.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={branch.w} />
        ))}
        {OAK_ROOTS.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={branch.w} />
        ))}
        {OAK_LIMBS.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={branch.w} />
        ))}
        {OAK_TWIGS.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={branch.w} />
        ))}
      </g>

      {/* Bark light and knot detail. */}
      <g fill="none" stroke="#d8b992" strokeLinecap="round" opacity="0.26">
        <path d="M 778 1000 C 770 900 786 820 780 742" strokeWidth="9" />
        <path d="M 824 980 C 818 890 834 810 822 736" strokeWidth="5" />
        <path d="M 796 700 C 794 650 786 606 790 570" strokeWidth="4" />
        <path d="M 742 912 C 756 902 772 900 786 906" strokeWidth="4" />
        <path d="M 810 852 C 828 842 844 846 856 854" strokeWidth="3.5" />
      </g>
      <ellipse cx="800" cy="806" rx="15" ry="21" fill="#554435" opacity="0.45" />
      <ellipse cx="800" cy="806" rx="8" ry="12" fill="#6f5a47" opacity="0.5" />

      <LeafCloud clusters={OAK_CLUSTERS} opacity={0.95} />

      {/* A few leaves drift loose from the crown. */}
      <g>
        {[
          { x: 278, y: 566, r: 42, s: 0.8, c: '#8aa97c', d: 0 },
          { x: 1356, y: 548, r: 118, s: 0.72, c: '#c7aa5f', d: 1.8 },
          { x: 404, y: 640, r: 74, s: 0.62, c: '#6a9272', d: 3.1 },
          { x: 1204, y: 632, r: 164, s: 0.68, c: '#8aa97c', d: 2.4 },
          { x: 1492, y: 668, r: 28, s: 0.7, c: '#c7aa5f', d: 4.2 },
        ].map((leaf, index) => (
          <path
            key={index}
            className="scene-fall"
            d={LEAF_PATH}
            fill={leaf.c}
            opacity="0.5"
            transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.r}) scale(${leaf.s})`}
            style={{ animationDelay: `${leaf.d}s` }}
          />
        ))}
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 2 — Sunlit Grove                                              */
/* ------------------------------------------------------------------ */

function RoundTree({
  x,
  y,
  scale = 1,
  trunk,
  leafA,
  leafB,
  leafC,
  opacity = 1,
  sway = false,
}: {
  x: number;
  y: number;
  scale?: number;
  trunk: string;
  leafA: string;
  leafB: string;
  leafC: string;
  opacity?: number;
  sway?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      <path d="M -24 440 C -12 340 -14 250 -8 160 L 10 160 C 14 270 16 344 30 440 Z" fill={trunk} />
      <path d="M 0 236 C -48 194 -76 156 -98 112" fill="none" stroke={trunk} strokeWidth="15" strokeLinecap="round" />
      <path d="M 2 214 C 48 176 80 136 104 92" fill="none" stroke={trunk} strokeWidth="14" strokeLinecap="round" />
      <g className={sway ? 'scene-sway' : undefined}>
        <circle cx="-88" cy="84" r="106" fill={leafA} />
        <circle cx="88" cy="64" r="112" fill={leafA} />
        <circle cx="4" cy="-2" r="128" fill={leafB} />
        <circle cx="-150" cy="16" r="64" fill={leafC} />
        <circle cx="160" cy="6" r="68" fill={leafC} />
        <circle cx="-24" cy="-74" r="74" fill={leafB} />
        <circle cx="60" cy="-110" r="56" fill={leafC} opacity="0.8" />
        <circle cx="-112" cy="-38" r="48" fill={leafC} opacity="0.7" />
      </g>
      <path d="M -16 420 C -6 330 -8 250 -4 180" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="6" strokeLinecap="round" />
    </g>
  );
}

function GroveScene() {
  return (
    <svg className="scene-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="grove-sun-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff2bd" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#f4d58d" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#f4d58d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="grove-hill-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c6d3a6" />
          <stop offset="100%" stopColor="#b4c692" />
        </linearGradient>
        <linearGradient id="grove-hill-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a8bf87" />
          <stop offset="100%" stopColor="#8eab72" />
        </linearGradient>
      </defs>

      <g className="scene-ray">
        <polygon points="300,170 0,820 330,1000" fill="#fff4cf" opacity="0.2" />
        <polygon points="300,170 560,1000 780,1000" fill="#fff4cf" opacity="0.14" />
        <polygon points="300,170 1600,520 1600,790" fill="#fff4cf" opacity="0.1" />
      </g>
      <circle cx="300" cy="180" r="270" fill="url(#grove-sun-glow)" />
      <circle cx="300" cy="180" r="64" fill="#f8df9a" opacity="0.75" />

      <g fill="#e9e3cf" opacity="0.45">
        <ellipse cx="560" cy="620" rx="360" ry="42" />
        <ellipse cx="1120" cy="680" rx="420" ry="48" />
      </g>

      <path d="M 0 720 C 260 660 480 682 760 720 C 1040 758 1320 668 1600 700 L 1600 1000 L 0 1000 Z" fill="url(#grove-hill-a)" />
      <path d="M 0 830 C 300 780 560 800 860 842 C 1140 880 1380 806 1600 822 L 1600 1000 L 0 1000 Z" fill="url(#grove-hill-b)" />

      {/* Distant tree line. */}
      <g opacity="0.42">
        <RoundTree x={420} y={610} scale={0.28} trunk="#7d8f70" leafA="#89a47f" leafB="#9ab489" leafC="#a9c195" />
        <RoundTree x={610} y={642} scale={0.22} trunk="#7d8f70" leafA="#8ea985" leafB="#a0b98e" leafC="#b0c69b" />
        <RoundTree x={1010} y={652} scale={0.24} trunk="#7d8f70" leafA="#89a47f" leafB="#9ab489" leafC="#a9c195" />
        <RoundTree x={1204} y={616} scale={0.3} trunk="#7d8f70" leafA="#89a47f" leafB="#9ab489" leafC="#a9c195" />
      </g>

      <RoundTree x={128} y={230} scale={1.18} trunk="#6c5a45" leafA="#5e8765" leafB="#7fa172" leafC="#9dba86" sway />
      <RoundTree x={1502} y={272} scale={1.04} trunk="#6c5a45" leafA="#5e8765" leafB="#7fa172" leafC="#9dba86" sway />
      <RoundTree x={286} y={560} scale={0.56} trunk="#75624c" leafA="#6a9370" leafB="#8aab7a" leafC="#a5c18d" />
      <RoundTree x={1372} y={604} scale={0.52} trunk="#75624c" leafA="#6a9370" leafB="#8aab7a" leafC="#a5c18d" />

      <LeafCloud
        clusters={[
          { x: 170, y: 150, count: 11, spread: 130, seed: 101 },
          { x: 1460, y: 180, count: 11, spread: 130, seed: 113 },
          { x: 420, y: 90, count: 6, spread: 80, seed: 127 },
          { x: 1180, y: 110, count: 6, spread: 80, seed: 139 },
        ]}
        opacity={0.7}
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 3 — Wildflower Meadow                                         */
/* ------------------------------------------------------------------ */

function Flower({
  x,
  y,
  scale,
  height,
  color,
  center,
  delay,
}: {
  x: number;
  y: number;
  scale: number;
  height: number;
  color: string;
  center: string;
  delay: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="scene-sway" style={{ animationDelay: `${delay}s` }}>
        <path d={`M 0 0 C -4 ${-height * 0.4} 4 ${-height * 0.7} 0 ${-height}`} fill="none" stroke="#5f8a5c" strokeWidth="4" strokeLinecap="round" />
        <path d={`M -2 ${-height * 0.38} C -16 ${-height * 0.48} -22 ${-height * 0.54} -26 ${-height * 0.62}`} fill="none" stroke="#6b9564" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="-12" cy={-height * 0.44} rx="11" ry="6" fill="#7aa36f" transform={`rotate(-32 -12 ${-height * 0.44})`} />
        <g transform={`translate(0 ${-height})`}>
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <ellipse key={angle} cx="0" cy="-11" rx="7.5" ry="13" fill={color} transform={`rotate(${angle})`} opacity="0.9" />
          ))}
          <circle r="6.5" fill={center} />
        </g>
      </g>
    </g>
  );
}

function Butterfly({ x, y, scale, color, delay }: { x: number; y: number; scale: number; color: string; delay: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="scene-butterfly" style={{ animationDelay: `${delay}s` }}>
        <path d="M 0 0 C -26 -30 -48 -18 -40 4 C -34 20 -14 16 0 4 Z" fill={color} opacity="0.8" />
        <path d="M 0 0 C 26 -30 48 -18 40 4 C 34 20 14 16 0 4 Z" fill={color} opacity="0.65" />
        <path d="M 0 2 C -18 14 -26 30 -14 32 C -4 34 0 18 0 6 Z" fill={color} opacity="0.6" />
        <path d="M 0 2 C 18 14 26 30 14 32 C 4 34 0 18 0 6 Z" fill={color} opacity="0.5" />
        <line x1="0" y1="-8" x2="0" y2="12" stroke="#4d4a3c" strokeWidth="3" strokeLinecap="round" />
      </g>
    </g>
  );
}

function MeadowScene() {
  const flowers = [
    { x: 80, y: 1000, s: 1.35, h: 190, c: '#f3b7a8', m: '#f0c15d', d: 0 },
    { x: 210, y: 1010, s: 1.1, h: 150, c: '#fff6e8', m: '#e8b451', d: 0.7 },
    { x: 330, y: 1010, s: 0.95, h: 118, c: '#f6d27a', m: '#b9793f', d: 1.4 },
    { x: 1280, y: 1010, s: 1.0, h: 132, c: '#fff6e8', m: '#e8b451', d: 0.4 },
    { x: 1420, y: 1010, s: 1.3, h: 182, c: '#f3b7a8', m: '#f0c15d', d: 1.1 },
    { x: 1530, y: 1010, s: 1.05, h: 144, c: '#f6d27a', m: '#b9793f', d: 1.8 },
    { x: 470, y: 1010, s: 0.72, h: 88, c: '#fff6e8', m: '#e8b451', d: 2.1 },
    { x: 1140, y: 1010, s: 0.72, h: 84, c: '#f3b7a8', m: '#f0c15d', d: 2.5 },
  ];
  const daisies = [
    [40, 760], [140, 690], [250, 790], [1350, 770], [1470, 690], [1556, 800], [58, 880], [1530, 900],
  ];
  return (
    <svg className="scene-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="meadow-sun-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff6c9" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#ffe8a0" stopOpacity="0.36" />
          <stop offset="100%" stopColor="#ffe8a0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="meadow-hill-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#cfe3bd" />
          <stop offset="100%" stopColor="#b6d4a0" />
        </linearGradient>
        <linearGradient id="meadow-hill-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a9cd93" />
          <stop offset="100%" stopColor="#8cba7d" />
        </linearGradient>
        <linearGradient id="meadow-hill-c" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86b27a" />
          <stop offset="100%" stopColor="#6c9c69" />
        </linearGradient>
      </defs>

      <circle cx="1230" cy="180" r="260" fill="url(#meadow-sun-glow)" />
      <circle cx="1230" cy="180" r="68" fill="#fbe6a4" opacity="0.8" />

      <g className="scene-cloud" fill="#ffffff" opacity="0.72">
        <ellipse cx="360" cy="160" rx="140" ry="34" />
        <ellipse cx="452" cy="136" rx="88" ry="28" />
        <ellipse cx="284" cy="142" rx="66" ry="22" />
        <ellipse cx="880" cy="100" rx="110" ry="24" opacity="0.75" />
        <ellipse cx="962" cy="84" rx="64" ry="18" opacity="0.75" />
      </g>

      <path d="M 0 690 C 260 600 520 630 820 690 C 1080 742 1320 640 1600 676 L 1600 1000 L 0 1000 Z" fill="url(#meadow-hill-a)" />
      <RoundTree x={220} y={560} scale={0.34} trunk="#7b8a66" leafA="#86ad7f" leafB="#9cbd8c" leafC="#b4cf9f" opacity={0.72} />
      <RoundTree x={1400} y={572} scale={0.36} trunk="#7b8a66" leafA="#86ad7f" leafB="#9cbd8c" leafC="#b4cf9f" opacity={0.72} />
      <RoundTree x={520} y={640} scale={0.22} trunk="#7b8a66" leafA="#96b68a" leafB="#a9c597" leafC="#bdd4a9" opacity={0.55} />
      <RoundTree x={1100} y={652} scale={0.22} trunk="#7b8a66" leafA="#96b68a" leafB="#a9c597" leafC="#bdd4a9" opacity={0.55} />

      <path d="M 0 820 C 300 748 620 792 940 834 C 1220 870 1420 780 1600 806 L 1600 1000 L 0 1000 Z" fill="url(#meadow-hill-b)" />
      <path d="M 0 912 C 260 862 540 884 840 920 C 1120 954 1380 884 1600 900 L 1600 1000 L 0 1000 Z" fill="url(#meadow-hill-c)" />

      <g opacity="0.6">
        {daisies.map(([x, y], index) => (
          <g key={index} transform={`translate(${x} ${y})`}>
            {[0, 72, 144, 216, 288].map((angle) => (
              <ellipse key={angle} cx="0" cy="-7" rx="4.2" ry="7.5" fill="#fff9ef" transform={`rotate(${angle})`} />
            ))}
            <circle r="3.4" fill="#e9b552" />
          </g>
        ))}
      </g>

      <g fill="none" stroke="#57855a" strokeLinecap="round" opacity="0.55">
        {Array.from({ length: 34 }, (_, index) => {
          const x = 20 + index * 48 + prand(index + 3) * 26;
          if (x > 380 && x < 1220) return null;
          const h = 30 + prand(index + 11) * 46;
          return <path key={index} d={`M ${x} 1010 C ${x - 4} ${1000 - h * 0.5} ${x + 8} ${1000 - h * 0.8} ${x + 3} ${1000 - h}`} strokeWidth="2.6" />;
        })}
      </g>

      {flowers.map((flower, index) => (
        <Flower key={index} x={flower.x} y={flower.y} scale={flower.s} height={flower.h} color={flower.c} center={flower.m} delay={flower.d} />
      ))}

      <Butterfly x={360} y={280} scale={0.95} color="#f0b675" delay={0} />
      <Butterfly x={1270} y={360} scale={0.8} color="#e9a3a0" delay={1.3} />
      <Butterfly x={180} y={520} scale={0.62} color="#f3d17a" delay={2.4} />
      <Butterfly x={1440} y={540} scale={0.66} color="#d6b0e0" delay={0.7} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 4 — Twilight Orchard                                          */
/* ------------------------------------------------------------------ */

function DuskScene() {
  return (
    <svg className="scene-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="dusk-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe2ad" />
          <stop offset="100%" stopColor="#f08f74" />
        </linearGradient>
        <radialGradient id="dusk-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd29e" stopOpacity="0.75" />
          <stop offset="55%" stopColor="#f19a7c" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#f19a7c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dusk-hill-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#986f8d" />
          <stop offset="100%" stopColor="#805d82" />
        </linearGradient>
        <linearGradient id="dusk-hill-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5d4670" />
          <stop offset="100%" stopColor="#4c3a63" />
        </linearGradient>
        <linearGradient id="dusk-hill-c" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#352c52" />
          <stop offset="100%" stopColor="#2a2445" />
        </linearGradient>
      </defs>

      <g opacity="0.5">
        <StarField count={26} />
      </g>
      <g fill="#f6c6a9" opacity="0.32">
        <ellipse cx="380" cy="250" rx="190" ry="26" />
        <ellipse cx="470" cy="228" rx="100" ry="20" />
        <ellipse cx="1180" cy="310" rx="170" ry="22" />
      </g>

      <circle cx="1180" cy="520" r="260" fill="url(#dusk-glow)" />
      <circle cx="1180" cy="520" r="118" fill="url(#dusk-sun)" opacity="0.94" />

      <g fill="none" stroke="#3a2f52" strokeWidth="4" strokeLinecap="round" opacity="0.72">
        <path d="M 440 250 C 458 232 474 232 490 248 C 506 232 522 232 540 248" />
        <path d="M 560 300 C 574 286 586 286 600 298 C 614 286 626 286 640 298" />
        <path d="M 360 340 C 370 330 380 330 390 338 C 400 330 410 330 420 338" />
      </g>

      <path d="M 0 670 C 240 600 460 618 720 660 C 1000 706 1260 604 1600 640 L 1600 1000 L 0 1000 Z" fill="url(#dusk-hill-a)" />
      <path d="M 0 782 C 260 716 540 748 840 790 C 1140 832 1380 730 1600 762 L 1600 1000 L 0 1000 Z" fill="url(#dusk-hill-b)" />

      <g>
        <RoundTree x={250} y={470} scale={0.72} trunk="#2f2749" leafA="#3a3057" leafB="#463864" leafC="#513f6e" />
        <RoundTree x={435} y={540} scale={0.44} trunk="#2f2749" leafA="#3a3057" leafB="#463864" leafC="#513f6e" />
        <RoundTree x={1350} y={490} scale={0.66} trunk="#2f2749" leafA="#3a3057" leafB="#463864" leafC="#513f6e" />
        <RoundTree x={1210} y={562} scale={0.38} trunk="#2f2749" leafA="#3a3057" leafB="#463864" leafC="#513f6e" />
        <RoundTree x={700} y={604} scale={0.3} trunk="#2f2749" leafA="#3a3057" leafB="#463864" leafC="#513f6e" opacity={0.8} />
      </g>

      <path d="M 0 884 C 300 820 600 850 900 900 C 1180 946 1400 860 1600 880 L 1600 1000 L 0 1000 Z" fill="url(#dusk-hill-c)" />

      <g>
        <RoundTree x={150} y={650} scale={0.86} trunk="#1f1a36" leafA="#282142" leafB="#2d254a" leafC="#352b53" />
        <RoundTree x={1470} y={664} scale={0.82} trunk="#1f1a36" leafA="#282142" leafB="#2d254a" leafC="#352b53" />
        <RoundTree x={330} y={760} scale={0.4} trunk="#1f1a36" leafA="#282142" leafB="#2d254a" leafC="#352b53" />
      </g>

      <g fill="#ffd9a0">
        {[
          [520, 760, 2.4], [600, 700, 1.8], [1080, 740, 2.2], [1140, 800, 1.7], [880, 860, 2], [1280, 700, 2.4], [420, 880, 1.8],
        ].map(([x, y, r], index) => (
          <circle
            key={index}
            className="scene-firefly"
            cx={x}
            cy={y}
            r={r}
            opacity="0.85"
            style={{ animationDelay: `${(index * 0.7).toFixed(1)}s` }}
          />
        ))}
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 5 — Moonlit Night                                             */
/* ------------------------------------------------------------------ */

function MidnightScene() {
  return (
    <svg className="scene-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="night-moon-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff1c6" stopOpacity="0.65" />
          <stop offset="42%" stopColor="#cfe2f5" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#cfe2f5" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="night-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0c2134" />
          <stop offset="100%" stopColor="#071523" />
        </linearGradient>
      </defs>

      <StarField count={84} />

      <circle cx="1260" cy="170" r="220" fill="url(#night-moon-glow)" />
      <circle cx="1260" cy="170" r="62" fill="#f5e8c6" />
      <circle cx="1286" cy="154" r="54" fill="#0f2439" />

      <g fill="#8fb4d0" opacity="0.2" className="scene-cloud">
        <ellipse cx="380" cy="250" rx="210" ry="24" />
        <ellipse cx="520" cy="228" rx="120" ry="18" />
        <ellipse cx="980" cy="350" rx="170" ry="18" />
      </g>

      <path d="M 0 790 C 240 720 480 740 760 790 C 1040 840 1320 730 1600 760 L 1600 1000 L 0 1000 Z" fill="url(#night-hill)" />

      {/* The oak as a quiet silhouette in front of the stars. */}
      <g fill="#0a1928" opacity="0.82">
        <ellipse cx="360" cy="420" rx="190" ry="150" />
        <ellipse cx="590" cy="280" rx="210" ry="170" />
        <ellipse cx="830" cy="220" rx="245" ry="180" />
        <ellipse cx="1050" cy="280" rx="210" ry="160" />
        <ellipse cx="1230" cy="420" rx="170" ry="140" />
      </g>
      <g fill="none" stroke="#07141f" strokeLinecap="round" strokeLinejoin="round" opacity="0.94">
        {OAK_TRUNK.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={branch.w} />
        ))}
        {OAK_ROOTS.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={branch.w} />
        ))}
        {OAK_LIMBS.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={branch.w} />
        ))}
        {OAK_TWIGS.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={branch.w} />
        ))}
      </g>
      <g fill="none" stroke="#4f7d92" strokeLinecap="round" opacity="0.22">
        <path d="M 782 990 C 774 900 790 820 784 742" strokeWidth="8" />
        <path d="M 822 970 C 816 890 832 810 820 740" strokeWidth="4" />
      </g>

      <g>
        {[
          [260, 610, 3], [360, 690, 2.2], [470, 600, 2.6], [560, 720, 1.8], [1240, 640, 2.8], [1330, 720, 2.2],
          [1420, 610, 3], [1120, 720, 1.9], [690, 760, 2], [940, 760, 2.2], [1500, 760, 1.8], [180, 770, 2.2],
          [820, 660, 1.7], [1010, 610, 2.2],
        ].map(([x, y, r], index) => (
          <circle
            key={index}
            className="scene-firefly"
            cx={x}
            cy={y}
            r={r}
            fill="#ffd98a"
            style={{ animationDelay: `${(index * 0.55).toFixed(2)}s`, animationDuration: `${(4 + (index % 5) * 0.7).toFixed(1)}s` }}
          />
        ))}
      </g>
      <g fill="#f4d58d" opacity="0.35">
        {Array.from({ length: 22 }, (_, index) => {
          const x = index % 2 === 0 ? 30 + prand(index + 5) * 330 : 1240 + prand(index + 5) * 330;
          const y = 900 + prand(index + 13) * 90;
          return <circle key={index} cx={x} cy={y} r={1.3 + prand(index + 21) * 1.6} />;
        })}
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 6 — Blueprint                                                */
/* ------------------------------------------------------------------ */

const BLUEPRINT_CLUSTERS = [
  { x: 330, y: 430, count: 6, spread: 96, seed: 211 },
  { x: 450, y: 350, count: 7, spread: 100, seed: 223 },
  { x: 590, y: 290, count: 8, spread: 112, seed: 227 },
  { x: 730, y: 150, count: 7, spread: 106, seed: 229 },
  { x: 880, y: 140, count: 8, spread: 114, seed: 233 },
  { x: 1000, y: 270, count: 7, spread: 106, seed: 239 },
  { x: 1150, y: 330, count: 7, spread: 108, seed: 241 },
  { x: 1280, y: 400, count: 6, spread: 98, seed: 251 },
];

function BlueprintScene() {
  return (
    <svg className="scene-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern id="bp-grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#bcd4e8" strokeOpacity="0.1" strokeWidth="1" />
        </pattern>
        <pattern id="bp-grid-major" width="160" height="160" patternUnits="userSpaceOnUse">
          <path d="M 160 0 L 0 0 0 160" fill="none" stroke="#c6dbee" strokeOpacity="0.16" strokeWidth="1.2" />
        </pattern>
        <radialGradient id="bp-light" cx="50%" cy="38%" r="62%">
          <stop offset="0%" stopColor="#3d6c8f" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#16324d" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1600" height="1000" fill="url(#bp-grid)" />
      <rect width="1600" height="1000" fill="url(#bp-grid-major)" />
      <rect width="1600" height="1000" fill="url(#bp-light)" />

      <g fill="none" stroke="#dbe8f3" strokeOpacity="0.28" strokeWidth="1.4">
        <rect x="38" y="38" width="1524" height="924" rx="10" />
        <rect x="52" y="52" width="1496" height="896" rx="6" strokeDasharray="4 8" />
        <circle cx="800" cy="430" r="390" strokeDasharray="3 10" />
        <circle cx="800" cy="430" r="300" strokeDasharray="3 10" />
        <path d="M 800 60 L 800 940 M 120 430 L 1480 430" strokeDasharray="10 10 2 10" strokeOpacity="0.16" />
        <path d="M 70 960 L 70 880 M 60 960 L 80 960 M 1530 960 L 1530 880 M 1520 960 L 1540 960" />
      </g>

      <g fill="#dbe8f3" fontFamily="'DM Sans Variable', 'DM Sans', sans-serif" fontWeight="700" letterSpacing="3">
        <text x="86" y="112" fontSize="17" opacity="0.72">FIG. 01 — FAMILY TREE</text>
        <text x="86" y="140" fontSize="12" opacity="0.44" letterSpacing="2.2">ROOT SYSTEM · GENERATIONS · BRANCHES</text>
        <text x="1290" y="112" fontSize="12" opacity="0.5" letterSpacing="2.2">SCALE 1 : 1</text>
        <text x="1290" y="134" fontSize="12" opacity="0.36" letterSpacing="2.2">REV. A</text>
      </g>

      <g fill="none" stroke="#d8b06a" strokeOpacity="0.55" strokeWidth="1.4">
        <path d="M 1320 190 L 1460 190 M 1320 182 L 1320 198 M 1460 182 L 1460 198" />
        <path d="M 1390 176 L 1390 162 L 1350 162 M 1390 162 L 1430 162" />
        <circle cx="1390" cy="162" r="5" fill="#d8b06a" fillOpacity="0.7" stroke="none" />
        <circle cx="1390" cy="190" r="3" fill="#d8b06a" stroke="none" />
      </g>
      <text x="1390" y="218" textAnchor="middle" fill="#e7c485" fontFamily="'DM Sans Variable', 'DM Sans', sans-serif" fontSize="11" letterSpacing="2.4" opacity="0.7">
        NORTH · GEN I
      </text>

      <g fill="none" stroke="#e4eef7" strokeLinecap="round" strokeLinejoin="round" opacity="0.66">
        {OAK_TRUNK.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={Math.max(3, branch.w * 0.16)} />
        ))}
        {OAK_ROOTS.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={Math.max(2.4, branch.w * 0.16)} />
        ))}
        {OAK_LIMBS.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={Math.max(2.4, branch.w * 0.18)} />
        ))}
        {OAK_TWIGS.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={Math.max(1.4, branch.w * 0.17)} />
        ))}
      </g>
      <g fill="none" stroke="#9cc0dd" strokeOpacity="0.36" strokeWidth="1.2">
        <path d="M 800 1030 L 800 1048 M 604 1034 L 604 1056 M 996 1034 L 996 1056" />
        {OAK_ROOTS.map((branch) => (
          <path key={branch.d} d={branch.d} strokeWidth={Math.max(1, branch.w * 0.08)} />
        ))}
      </g>

      <g fill="none" stroke="#cfe1f1" strokeOpacity="0.48" strokeWidth="1.6">
        {BLUEPRINT_CLUSTERS.flatMap((cluster) =>
          Array.from({ length: cluster.count }, (_, index) => {
            const seed = cluster.seed + index * 13;
            const angle = prand(seed) * Math.PI * 2;
            const distance = Math.pow(prand(seed + 5), 0.62) * cluster.spread;
            const x = cluster.x + Math.cos(angle) * distance;
            const y = cluster.y + Math.sin(angle) * distance * 0.72;
            const rotate = prand(seed + 9) * 360;
            const size = 0.6 + prand(seed + 13) * 0.65;
            return (
              <path
                key={`${cluster.seed}-${index}`}
                d={LEAF_PATH}
                transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rotate.toFixed(1)}) scale(${size.toFixed(2)})`}
              />
            );
          }),
        )}
      </g>

      <g fill="none" stroke="#e7c485" strokeOpacity="0.6" strokeWidth="1.4">
        <circle cx="330" cy="430" r="5" />
        <circle cx="1280" cy="400" r="5" />
        <circle cx="880" cy="140" r="5" />
        <path d="M 330 430 L 220 430 L 180 470 M 1280 400 L 1390 400 L 1430 440" strokeOpacity="0.34" strokeDasharray="4 5" />
      </g>
      <g fill="#f0cf96" fontFamily="'DM Sans Variable', 'DM Sans', sans-serif" fontSize="11" letterSpacing="2.2" opacity="0.62">
        <text x="84" y="472">A · EARLIEST BRANCH</text>
        <text x="1302" y="444">B · NEWEST BRANCH</text>
        <text x="900" y="126">C · CROWN</text>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Scene switcher                                                      */
/* ------------------------------------------------------------------ */

export function TreeBackground({ theme }: { theme: CanvasThemeId }) {
  return (
    <div className={`tree-scene scene-${theme}`} data-scene={theme} aria-hidden="true">
      {theme === 'oak' && <OakScene />}
      {theme === 'grove' && <GroveScene />}
      {theme === 'meadow' && <MeadowScene />}
      {theme === 'dusk' && <DuskScene />}
      {theme === 'midnight' && <MidnightScene />}
      {theme === 'blueprint' && <BlueprintScene />}
    </div>
  );
}
