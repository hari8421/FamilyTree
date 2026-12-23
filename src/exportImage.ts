import { accentFor, countPeople, familyStats, initialsOf, lifeSpan } from './data';
import { CANVAS_THEMES, type CanvasThemeId } from './canvasThemes';
import { CARD_H, CARD_W, type LayoutResult } from './treeLayout';
import type { FamilyState, PersonInfo } from './types';

const MARGIN = 72;
const HEADER = 162;
const FOOTER_SPACE = 86;
const MAX_SIDE = 9000;
const MAX_AREA = 36_000_000;

const FONT_DISPLAY = "'Fraunces Variable', 'Fraunces', Georgia, serif";
const FONT_SANS = "'DM Sans Variable', 'DM Sans', system-ui, sans-serif";

type Ctx = CanvasRenderingContext2D;

interface Palette {
  title: string;
  sub: string;
  wash: [string, string];
  rule: string;
  edge: string;
  joint: string;
  accent: string;
  cardText: string;
  cardSoft: string;
  mode: 'light' | 'dark';
}

const PALETTES: Record<CanvasThemeId, Palette> = {
  oak: {
    title: '#1f3d2f',
    sub: '#5d655b',
    wash: ['rgba(250,246,238,0.94)', 'rgba(250,246,238,0)'],
    rule: 'rgba(31,61,47,0.16)',
    edge: '#ab9575',
    joint: '#ab9575',
    accent: '#c2673f',
    cardText: '#1f2a22',
    cardSoft: '#62685e',
    mode: 'light',
  },
  grove: {
    title: '#243f2c',
    sub: '#586455',
    wash: ['rgba(247,247,234,0.94)', 'rgba(247,247,234,0)'],
    rule: 'rgba(31,61,47,0.16)',
    edge: '#8f9c74',
    joint: '#8f9c74',
    accent: '#c2673f',
    cardText: '#1f2a22',
    cardSoft: '#62685e',
    mode: 'light',
  },
  meadow: {
    title: '#1f4030',
    sub: '#566556',
    wash: ['rgba(247,250,241,0.94)', 'rgba(247,250,241,0)'],
    rule: 'rgba(31,61,47,0.16)',
    edge: '#86a17e',
    joint: '#86a17e',
    accent: '#c2673f',
    cardText: '#1f2a22',
    cardSoft: '#62685e',
    mode: 'light',
  },
  dusk: {
    title: '#fff3e2',
    sub: '#e8cfc8',
    wash: ['rgba(48,38,74,0.9)', 'rgba(48,38,74,0)'],
    rule: 'rgba(255,236,214,0.26)',
    edge: '#5b4363',
    joint: '#5b4363',
    accent: '#d97954',
    cardText: '#1f2a22',
    cardSoft: '#62685e',
    mode: 'dark',
  },
  midnight: {
    title: '#f7eedb',
    sub: '#b7c9d8',
    wash: ['rgba(6,19,31,0.9)', 'rgba(6,19,31,0)'],
    rule: 'rgba(219,232,243,0.22)',
    edge: '#8fb0c8',
    joint: '#8fb0c8',
    accent: '#e0a65e',
    cardText: '#1f2a22',
    cardSoft: '#62685e',
    mode: 'dark',
  },
  blueprint: {
    title: '#f1f6fb',
    sub: '#b5cde0',
    wash: ['rgba(10,29,46,0.9)', 'rgba(10,29,46,0)'],
    rule: 'rgba(219,232,243,0.26)',
    edge: '#b6d2e8',
    joint: '#b6d2e8',
    accent: '#e2b56f',
    cardText: '#1f2a22',
    cardSoft: '#62685e',
    mode: 'dark',
  },
};

/* ------------------------------------------------------------------ */
/* Small utilities                                                     */
/* ------------------------------------------------------------------ */

function prand(seed: number): number {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((char) => char + char).join('') : clean;
  const value = parseInt(full, 16);
  if (Number.isNaN(value)) return [47, 93, 70];
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mixHex(hex: string, hexBase: string, amount: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(hexBase);
  const channel = (index: number) => Math.round(a[index] + (b[index] - a[index]) * amount);
  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`;
}

function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function setFont(ctx: Ctx, weight: number, size: number, family: string, spacing = 0) {
  ctx.font = `${weight} ${size}px ${family}`;
  const spaced = ctx as Ctx & { letterSpacing?: string };
  if ('letterSpacing' in ctx) spaced.letterSpacing = `${spacing}px`;
}

function resetSpacing(ctx: Ctx) {
  const spaced = ctx as Ctx & { letterSpacing?: string };
  if ('letterSpacing' in ctx) spaced.letterSpacing = '0px';
}

function fitText(ctx: Ctx, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed.trimEnd()}…`;
}

function wrapText(ctx: Ctx, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = fitText(ctx, `${kept[maxLines - 1]} …`, maxWidth);
    return kept;
  }
  return lines.map((item) => fitText(ctx, item, maxWidth));
}

function drawHeart(ctx: Ctx, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -2, -7, -9, -2.5, -8);
  ctx.bezierCurveTo(-0.8, -7.6, 0, -6.2, 0, -5);
  ctx.bezierCurveTo(0, -6.2, 0.8, -7.6, 2.5, -8);
  ctx.bezierCurveTo(7, -9, 9, -2, 0, 5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawLeafShape(ctx: Ctx, x: number, y: number, rotate: number, scale: number, color: string, alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotate * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(9, -13, 26, -15, 38, -3);
  ctx.bezierCurveTo(27, 10, 9, 12, 0, 0);
  ctx.closePath();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Export scene illustrations                                          */
/* ------------------------------------------------------------------ */

function fillSky(ctx: Ctx, w: number, h: number, stops: Array<[number, string]>) {
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

function fillGlow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, withAlpha(color, alpha));
  gradient.addColorStop(0.45, withAlpha(color, alpha * 0.4));
  gradient.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function sceneSpace(ctx: Ctx, w: number, h: number, draw: () => void) {
  const scale = Math.max(w / 1600, h / 1000);
  ctx.save();
  ctx.translate((w - 1600 * scale) / 2, (h - 1000 * scale) / 2);
  ctx.scale(scale, scale);
  draw();
  ctx.restore();
}

function strokeBranches(ctx: Ctx, branches: Array<{ d: string; w: number }>, color: string, widthFactor: number, alpha: number) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = alpha;
  for (const branch of branches) {
    const path = new Path2D(branch.d);
    const width = Math.max(0.7, branch.w * widthFactor);
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
  ctx.restore();
}

const EXPORT_TRUNK = [
  { d: 'M 800 1030 C 786 900 814 800 800 690', w: 96 },
  { d: 'M 800 770 C 800 672 792 600 798 520', w: 58 },
];
const EXPORT_ROOTS = [
  { d: 'M 800 1000 C 742 1004 678 1020 604 1034', w: 42 },
  { d: 'M 800 1000 C 858 1004 922 1020 996 1034', w: 42 },
  { d: 'M 690 1012 C 640 1000 596 1006 548 1022', w: 20 },
  { d: 'M 910 1012 C 960 1000 1004 1006 1052 1022', w: 20 },
];
const EXPORT_LIMBS = [
  { d: 'M 790 730 C 720 655 610 612 480 562', w: 46 },
  { d: 'M 806 724 C 880 648 1000 604 1120 552', w: 46 },
  { d: 'M 795 635 C 730 566 650 514 560 472', w: 42 },
  { d: 'M 805 632 C 882 548 980 486 1070 424', w: 44 },
  { d: 'M 798 560 C 800 440 790 360 808 270', w: 44 },
];
const EXPORT_TWIGS = [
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
const EXPORT_ALL_BRANCHES = [...EXPORT_TRUNK, ...EXPORT_ROOTS, ...EXPORT_LIMBS, ...EXPORT_TWIGS];

const EXPORT_CLUSTERS = [
  { x: 330, y: 430, count: 12, spread: 105, seed: 3 },
  { x: 450, y: 350, count: 14, spread: 110, seed: 11 },
  { x: 590, y: 290, count: 15, spread: 125, seed: 19 },
  { x: 730, y: 150, count: 14, spread: 120, seed: 27 },
  { x: 880, y: 140, count: 15, spread: 130, seed: 35 },
  { x: 1000, y: 270, count: 14, spread: 120, seed: 43 },
  { x: 1150, y: 330, count: 14, spread: 120, seed: 51 },
  { x: 1280, y: 400, count: 12, spread: 110, seed: 59 },
  { x: 780, y: 250, count: 8, spread: 90, seed: 67 },
  { x: 650, y: 420, count: 8, spread: 80, seed: 75 },
  { x: 980, y: 400, count: 8, spread: 90, seed: 83 },
];

const EXPORT_LEAF_COLORS = ['#4d7a5f', '#6a9272', '#8aa97c', '#a9bd8b', '#5b8669', '#c7aa5f'];

function drawLeafCloud(ctx: Ctx, clusters: typeof EXPORT_CLUSTERS, alpha = 0.5, outline = false) {
  for (const cluster of clusters) {
    for (let index = 0; index < cluster.count; index += 1) {
      const seed = cluster.seed * 31 + index * 17;
      const angle = prand(seed) * Math.PI * 2;
      const distance = Math.pow(prand(seed + 5), 0.62) * cluster.spread;
      const x = cluster.x + Math.cos(angle) * distance;
      const y = cluster.y + Math.sin(angle) * distance * 0.72;
      const rotate = prand(seed + 9) * 360;
      const size = 0.6 + prand(seed + 13) * 0.8;
      const color = EXPORT_LEAF_COLORS[Math.floor(prand(seed + 21) * EXPORT_LEAF_COLORS.length)];
      const strength = alpha * (0.72 + prand(seed + 29) * 0.56);
      if (outline) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((rotate * Math.PI) / 180);
        ctx.scale(size, size);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(9, -13, 26, -15, 38, -3);
        ctx.bezierCurveTo(27, 10, 9, 12, 0, 0);
        ctx.closePath();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#cfe1f1';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      } else {
        drawLeafShape(ctx, x, y, rotate, size, color, strength);
      }
    }
  }
}

function drawRoundTree(
  ctx: Ctx,
  x: number,
  y: number,
  scale: number,
  trunk: string,
  leafA: string,
  leafB: string,
  leafC: string,
  alpha = 1,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = trunk;
  ctx.beginPath();
  ctx.moveTo(-24, 440);
  ctx.bezierCurveTo(-12, 340, -14, 250, -8, 160);
  ctx.lineTo(10, 160);
  ctx.bezierCurveTo(14, 270, 16, 344, 30, 440);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = trunk;
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 236);
  ctx.bezierCurveTo(-48, 194, -76, 156, -98, 112);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, 214);
  ctx.bezierCurveTo(48, 176, 80, 136, 104, 92);
  ctx.stroke();

  const blob = (cx: number, cy: number, r: number, color: string, opacity = 1) => {
    ctx.globalAlpha = alpha * opacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  blob(-88, 84, 106, leafA);
  blob(88, 64, 112, leafA);
  blob(4, -2, 128, leafB);
  blob(-150, 16, 64, leafC);
  blob(160, 6, 68, leafC);
  blob(-24, -74, 74, leafB);
  blob(60, -110, 56, leafC, 0.8);
  blob(-112, -38, 48, leafC, 0.7);
  ctx.restore();
}

function drawOak(ctx: Ctx, w: number, h: number) {
  fillSky(ctx, w, h, [
    [0, '#f8f1e3'],
    [0.55, '#f0e7d2'],
    [1, '#e6dbc2'],
  ]);
  sceneSpace(ctx, w, h, () => {
    fillGlow(ctx, 1250, 170, 270, '#f2c878', 0.95);
    ctx.fillStyle = 'rgba(243,204,128,0.55)';
    ctx.beginPath();
    ctx.arc(1250, 170, 76, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,248,234,0.55)';
    const clouds: Array<[number, number, number, number]> = [
      [330, 170, 150, 34], [420, 146, 90, 28], [250, 152, 70, 22], [1070, 90, 120, 24], [1160, 72, 70, 18],
    ];
    for (const [cx, cy, rx, ry] of clouds) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Distant foliage and ground follow the project's aspect, not the cover crop.
  ctx.save();
  ctx.fillStyle = 'rgba(109,145,117,0.15)';
  const farBlobs: Array<[number, number, number, number]> = [
    [0.24, 0.41, 0.15, 0.19], [0.37, 0.27, 0.17, 0.21], [0.51, 0.21, 0.19, 0.22], [0.64, 0.26, 0.17, 0.2],
    [0.77, 0.39, 0.15, 0.19], [0.48, 0.36, 0.2, 0.16],
  ];
  for (const [cx, cy, rx, ry] of farBlobs) {
    ctx.beginPath();
    ctx.ellipse(w * cx, h * cy, w * rx, h * ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const ground = ctx.createLinearGradient(0, h * 0.86, 0, h);
  ground.addColorStop(0, 'rgba(216,201,165,0.5)');
  ground.addColorStop(1, 'rgba(203,185,145,0.8)');
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.9);
  ctx.bezierCurveTo(w * 0.18, h * 0.86, w * 0.33, h * 0.885, w * 0.5, h * 0.902);
  ctx.bezierCurveTo(w * 0.68, h * 0.92, w * 0.84, h * 0.872, w, h * 0.892);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  sceneSpace(ctx, w, h, () => {
    strokeBranches(ctx, EXPORT_ALL_BRANCHES, '#7c6550', 1, 0.82);
    ctx.save();
    ctx.strokeStyle = 'rgba(216,185,146,0.3)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(778, 1000);
    ctx.bezierCurveTo(770, 900, 786, 820, 780, 742);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(824, 980);
    ctx.bezierCurveTo(818, 890, 834, 810, 822, 736);
    ctx.stroke();
    ctx.restore();
    drawLeafCloud(ctx, EXPORT_CLUSTERS, 0.5);
    const falling: Array<[number, number, number, number, string]> = [
      [278, 566, 42, 0.8, '#8aa97c'], [1356, 548, 118, 0.72, '#c7aa5f'], [404, 640, 74, 0.62, '#6a9272'],
      [1204, 632, 164, 0.68, '#8aa97c'], [1492, 668, 28, 0.7, '#c7aa5f'],
    ];
    for (const [x, y, rotate, size, color] of falling) drawLeafShape(ctx, x, y, rotate, size, color, 0.46);
  });
}

function drawGrove(ctx: Ctx, w: number, h: number) {
  fillSky(ctx, w, h, [
    [0, '#edf1d9'],
    [0.55, '#e2e8c9'],
    [1, '#c9d6af'],
  ]);
  sceneSpace(ctx, w, h, () => {
    fillGlow(ctx, 300, 180, 280, '#f5d58d', 0.9);
    fillGlow(ctx, 300, 180, 80, '#f8df9a', 0.8);
    ctx.fillStyle = 'rgba(255,244,207,0.2)';
    ctx.beginPath();
    ctx.moveTo(300, 170);
    ctx.lineTo(0, 820);
    ctx.lineTo(330, 1000);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,244,207,0.13)';
    ctx.beginPath();
    ctx.moveTo(300, 170);
    ctx.lineTo(560, 1000);
    ctx.lineTo(780, 1000);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(233,227,207,0.48)';
    ctx.beginPath();
    ctx.ellipse(560, 620, 360, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1120, 680, 420, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c6d3a6';
    ctx.beginPath();
    ctx.moveTo(0, 720);
    ctx.bezierCurveTo(260, 660, 480, 682, 760, 720);
    ctx.bezierCurveTo(1040, 758, 1320, 668, 1600, 700);
    ctx.lineTo(1600, 1000);
    ctx.lineTo(0, 1000);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#9ab182';
    ctx.beginPath();
    ctx.moveTo(0, 830);
    ctx.bezierCurveTo(300, 780, 560, 800, 860, 842);
    ctx.bezierCurveTo(1140, 880, 1380, 806, 1600, 822);
    ctx.lineTo(1600, 1000);
    ctx.lineTo(0, 1000);
    ctx.closePath();
    ctx.fill();

    drawRoundTree(ctx, 420, 610, 0.28, '#7d8f70', '#89a47f', '#9ab489', '#a9c195', 0.42);
    drawRoundTree(ctx, 610, 642, 0.22, '#7d8f70', '#8ea985', '#a0b98e', '#b0c69b', 0.42);
    drawRoundTree(ctx, 1010, 652, 0.24, '#7d8f70', '#89a47f', '#9ab489', '#a9c195', 0.42);
    drawRoundTree(ctx, 1204, 616, 0.3, '#7d8f70', '#89a47f', '#9ab489', '#a9c195', 0.42);

    drawRoundTree(ctx, 128, 230, 1.18, '#6c5a45', '#5e8765', '#7fa172', '#9dba86');
    drawRoundTree(ctx, 1502, 272, 1.04, '#6c5a45', '#5e8765', '#7fa172', '#9dba86');
    drawRoundTree(ctx, 286, 560, 0.56, '#75624c', '#6a9370', '#8aab7a', '#a5c18d');
    drawRoundTree(ctx, 1372, 604, 0.52, '#75624c', '#6a9370', '#8aab7a', '#a5c18d');
  });
}

function drawFlower(ctx: Ctx, x: number, y: number, scale: number, height: number, color: string, center: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#5f8a5c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-4, -height * 0.4, 4, -height * 0.7, 0, -height);
  ctx.stroke();
  ctx.fillStyle = '#7aa36f';
  ctx.beginPath();
  ctx.ellipse(-12, -height * 0.44, 11, 6, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(0, -height);
  ctx.fillStyle = color;
  for (let index = 0; index < 6; index += 1) {
    ctx.save();
    ctx.rotate((index * Math.PI) / 3);
    ctx.beginPath();
    ctx.ellipse(0, -11, 7.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawButterfly(ctx: Ctx, x: number, y: number, scale: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-26, -30, -48, -18, -40, 4);
  ctx.bezierCurveTo(-34, 20, -14, 16, 0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(26, -30, 48, -18, 40, 4);
  ctx.bezierCurveTo(34, 20, 14, 16, 0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.ellipse(-12, 20, 9, 15, 0.5, 0, Math.PI * 2);
  ctx.ellipse(12, 20, 9, 15, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#4d4a3c';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, 12);
  ctx.stroke();
  ctx.restore();
}

function drawMeadow(ctx: Ctx, w: number, h: number) {
  fillSky(ctx, w, h, [
    [0, '#e6f0e7'],
    [0.5, '#eff3e2'],
    [1, '#dfe9c9'],
  ]);
  sceneSpace(ctx, w, h, () => {
    fillGlow(ctx, 1230, 180, 270, '#ffe8a0', 0.9);
    fillGlow(ctx, 1230, 180, 78, '#fbe6a4', 0.82);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    const clouds: Array<[number, number, number, number]> = [
      [360, 160, 140, 34], [452, 136, 88, 28], [284, 142, 66, 22], [880, 100, 110, 24], [962, 84, 64, 18],
    ];
    for (const [cx, cy, rx, ry] of clouds) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#cfe3bd';
    ctx.beginPath();
    ctx.moveTo(0, 690);
    ctx.bezierCurveTo(260, 600, 520, 630, 820, 690);
    ctx.bezierCurveTo(1080, 742, 1320, 640, 1600, 676);
    ctx.lineTo(1600, 1000);
    ctx.lineTo(0, 1000);
    ctx.closePath();
    ctx.fill();
    drawRoundTree(ctx, 220, 560, 0.34, '#7b8a66', '#86ad7f', '#9cbd8c', '#b4cf9f', 0.72);
    drawRoundTree(ctx, 1400, 572, 0.36, '#7b8a66', '#86ad7f', '#9cbd8c', '#b4cf9f', 0.72);
    drawRoundTree(ctx, 520, 640, 0.22, '#7b8a66', '#96b68a', '#a9c597', '#bdd4a9', 0.55);
    drawRoundTree(ctx, 1100, 652, 0.22, '#7b8a66', '#96b68a', '#a9c597', '#bdd4a9', 0.55);

    ctx.fillStyle = '#a9cd93';
    ctx.beginPath();
    ctx.moveTo(0, 820);
    ctx.bezierCurveTo(300, 748, 620, 792, 940, 834);
    ctx.bezierCurveTo(1220, 870, 1420, 780, 1600, 806);
    ctx.lineTo(1600, 1000);
    ctx.lineTo(0, 1000);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#7ba872';
    ctx.beginPath();
    ctx.moveTo(0, 912);
    ctx.bezierCurveTo(260, 862, 540, 884, 840, 920);
    ctx.bezierCurveTo(1120, 954, 1380, 884, 1600, 900);
    ctx.lineTo(1600, 1000);
    ctx.lineTo(0, 1000);
    ctx.closePath();
    ctx.fill();

    const daisies: Array<[number, number]> = [
      [40, 760], [140, 690], [250, 790], [1350, 770], [1470, 690], [1556, 800], [58, 880], [1530, 900],
    ];
    for (const [x, y] of daisies) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(255,249,239,0.72)';
      for (let index = 0; index < 5; index += 1) {
        ctx.save();
        ctx.rotate((index * Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -7, 4.2, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#e9b552';
      ctx.beginPath();
      ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = 'rgba(87,133,90,0.58)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (let index = 0; index < 34; index += 1) {
      const x = 20 + index * 48 + prand(index + 3) * 26;
      if (x > 380 && x < 1220) continue;
      const tall = 30 + prand(index + 11) * 46;
      ctx.beginPath();
      ctx.moveTo(x, 1010);
      ctx.bezierCurveTo(x - 4, 1000 - tall * 0.5, x + 8, 1000 - tall * 0.8, x + 3, 1000 - tall);
      ctx.stroke();
    }

    const flowers: Array<[number, number, number, number, string, string]> = [
      [80, 1010, 1.35, 190, '#f3b7a8', '#f0c15d'], [210, 1010, 1.1, 150, '#fff6e8', '#e8b451'],
      [330, 1010, 0.95, 118, '#f6d27a', '#b9793f'], [470, 1010, 0.72, 88, '#fff6e8', '#e8b451'],
      [1140, 1010, 0.72, 84, '#f3b7a8', '#f0c15d'], [1280, 1010, 1.0, 132, '#fff6e8', '#e8b451'],
      [1420, 1010, 1.3, 182, '#f3b7a8', '#f0c15d'], [1530, 1010, 1.05, 144, '#f6d27a', '#b9793f'],
    ];
    for (const [x, y, scale, height, color, center] of flowers) drawFlower(ctx, x, y, scale, height, color, center);
    drawButterfly(ctx, 360, 280, 0.95, '#f0b675');
    drawButterfly(ctx, 1270, 360, 0.8, '#e9a3a0');
    drawButterfly(ctx, 180, 520, 0.62, '#f3d17a');
    drawButterfly(ctx, 1440, 540, 0.66, '#d6b0e0');
  });
}

function drawDusk(ctx: Ctx, w: number, h: number) {
  fillSky(ctx, w, h, [
    [0, '#6f6396'],
    [0.34, '#b47d8f'],
    [0.66, '#e7a27f'],
    [1, '#f6d2a2'],
  ]);
  sceneSpace(ctx, w, h, () => {
    for (let index = 0; index < 22; index += 1) {
      const seed = index * 23 + 7;
      ctx.fillStyle = `rgba(255,242,214,${(0.25 + prand(seed + 11) * 0.5).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(prand(seed) * 1600, prand(seed + 3) * 300, 0.8 + prand(seed + 9) * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    fillGlow(ctx, 1180, 520, 270, '#ffd29e', 0.75);
    const sunGradient = ctx.createLinearGradient(0, 400, 0, 640);
    sunGradient.addColorStop(0, '#ffe2ad');
    sunGradient.addColorStop(1, '#f08f74');
    ctx.fillStyle = sunGradient;
    ctx.beginPath();
    ctx.arc(1180, 520, 118, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(58,47,82,0.7)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const birds: number[][] = [[440, 250, 458, 232, 490, 248], [560, 300, 574, 286, 600, 298], [360, 340, 370, 330, 390, 338]];
    for (const [x1, y1, x2, y2, x3, y3] of birds) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(x2 - 8, y2 - 6, (x1 + x3) / 2, y3);
      ctx.quadraticCurveTo(x2 + 10, y2 - 6, x3, y3);
      ctx.stroke();
    }

    ctx.fillStyle = '#986f8d';
    ctx.beginPath();
    ctx.moveTo(0, 670);
    ctx.bezierCurveTo(240, 600, 460, 618, 720, 660);
    ctx.bezierCurveTo(1000, 706, 1260, 604, 1600, 640);
    ctx.lineTo(1600, 1000);
    ctx.lineTo(0, 1000);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#5d4670';
    ctx.beginPath();
    ctx.moveTo(0, 782);
    ctx.bezierCurveTo(260, 716, 540, 748, 840, 790);
    ctx.bezierCurveTo(1140, 832, 1380, 730, 1600, 762);
    ctx.lineTo(1600, 1000);
    ctx.lineTo(0, 1000);
    ctx.closePath();
    ctx.fill();

    drawRoundTree(ctx, 250, 470, 0.72, '#2f2749', '#3a3057', '#463864', '#513f6e');
    drawRoundTree(ctx, 435, 540, 0.44, '#2f2749', '#3a3057', '#463864', '#513f6e');
    drawRoundTree(ctx, 1350, 490, 0.66, '#2f2749', '#3a3057', '#463864', '#513f6e');
    drawRoundTree(ctx, 1210, 562, 0.38, '#2f2749', '#3a3057', '#463864', '#513f6e');
    drawRoundTree(ctx, 700, 604, 0.3, '#2f2749', '#3a3057', '#463864', '#513f6e', 0.8);

    ctx.fillStyle = '#352c52';
    ctx.beginPath();
    ctx.moveTo(0, 884);
    ctx.bezierCurveTo(300, 820, 600, 850, 900, 900);
    ctx.bezierCurveTo(1180, 946, 1400, 860, 1600, 880);
    ctx.lineTo(1600, 1000);
    ctx.lineTo(0, 1000);
    ctx.closePath();
    ctx.fill();

    drawRoundTree(ctx, 150, 650, 0.86, '#1f1a36', '#282142', '#2d254a', '#352b53');
    drawRoundTree(ctx, 1470, 664, 0.82, '#1f1a36', '#282142', '#2d254a', '#352b53');
    drawRoundTree(ctx, 330, 760, 0.4, '#1f1a36', '#282142', '#2d254a', '#352b53');

    const flies: Array<[number, number, number]> = [
      [520, 760, 2.4], [600, 700, 1.8], [1080, 740, 2.2], [1140, 800, 1.7], [880, 860, 2], [1280, 700, 2.4], [420, 880, 1.8],
    ];
    for (const [x, y, r] of flies) {
      ctx.fillStyle = 'rgba(255,217,160,0.85)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawMidnight(ctx: Ctx, w: number, h: number) {
  fillSky(ctx, w, h, [
    [0, '#071625'],
    [0.55, '#10263c'],
    [1, '#1b3a50'],
  ]);
  sceneSpace(ctx, w, h, () => {
    for (let index = 0; index < 84; index += 1) {
      const seed = index * 23 + 7;
      const radius = 0.7 + prand(seed + 9) * 2;
      ctx.fillStyle = radius > 2.2 ? 'rgba(255,242,201,0.9)' : `rgba(230,240,255,${(0.25 + prand(seed + 11) * 0.6).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(prand(seed) * 1600, prand(seed + 3) * 640, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    fillGlow(ctx, 1260, 170, 220, '#fff1c6', 0.55);
    ctx.fillStyle = '#f5e8c6';
    ctx.beginPath();
    ctx.arc(1260, 170, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f2439';
    ctx.beginPath();
    ctx.arc(1286, 154, 54, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0c2134';
    ctx.beginPath();
    ctx.moveTo(0, 790);
    ctx.bezierCurveTo(240, 720, 480, 740, 760, 790);
    ctx.bezierCurveTo(1040, 840, 1320, 730, 1600, 760);
    ctx.lineTo(1600, 1000);
    ctx.lineTo(0, 1000);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(10,25,40,0.86)';
    const canopy: Array<[number, number, number, number]> = [
      [360, 420, 190, 150], [590, 280, 210, 170], [830, 220, 245, 180], [1050, 280, 210, 160], [1230, 420, 170, 140],
    ];
    for (const [cx, cy, rx, ry] of canopy) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    strokeBranches(ctx, EXPORT_ALL_BRANCHES, '#07141f', 1, 0.95);

    const flies: Array<[number, number, number]> = [
      [260, 610, 3], [360, 690, 2.2], [470, 600, 2.6], [560, 720, 1.8], [1240, 640, 2.8], [1330, 720, 2.2],
      [1420, 610, 3], [1120, 720, 1.9], [690, 760, 2], [940, 760, 2.2], [1500, 760, 1.8], [180, 770, 2.2],
      [820, 660, 1.7], [1010, 610, 2.2],
    ];
    for (const [x, y, r] of flies) {
      fillGlow(ctx, x, y, r * 6, '#ffd98a', 0.35);
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawBlueprint(ctx: Ctx, w: number, h: number) {
  fillSky(ctx, w, h, [
    [0, '#1a3a57'],
    [0.55, '#16324d'],
    [1, '#10273d'],
  ]);
  const glow = ctx.createRadialGradient(w / 2, h * 0.38, 0, w / 2, h * 0.38, Math.max(w, h) * 0.62);
  glow.addColorStop(0, 'rgba(61,108,143,0.5)');
  glow.addColorStop(1, 'rgba(22,50,77,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.strokeStyle = 'rgba(188,212,232,0.1)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(198,219,238,0.16)';
  for (let x = 0; x <= w; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 160) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();

  sceneSpace(ctx, w, h, () => {
    ctx.save();
    ctx.strokeStyle = 'rgba(219,232,243,0.3)';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, 38, 38, 1524, 924, 10);
    ctx.stroke();
    ctx.setLineDash([4, 8]);
    roundRectPath(ctx, 52, 52, 1496, 896, 6);
    ctx.stroke();
    ctx.setLineDash([3, 10]);
    ctx.beginPath();
    ctx.arc(800, 430, 390, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(800, 430, 300, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const axis = ctx.createLinearGradient(120, 0, 1480, 0);
    axis.addColorStop(0, 'rgba(219,232,243,0)');
    axis.addColorStop(0.5, 'rgba(219,232,243,0.2)');
    axis.addColorStop(1, 'rgba(219,232,243,0)');
    ctx.strokeStyle = axis;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([10, 10, 2, 10]);
    ctx.beginPath();
    ctx.moveTo(800, 60);
    ctx.lineTo(800, 940);
    ctx.moveTo(120, 430);
    ctx.lineTo(1480, 430);
    ctx.stroke();
    ctx.setLineDash([]);

    strokeBranches(ctx, EXPORT_TRUNK, '#e4eef7', 0.16, 0.66);
    strokeBranches(ctx, EXPORT_LIMBS, '#e4eef7', 0.18, 0.66);
    strokeBranches(ctx, EXPORT_ROOTS, '#e4eef7', 0.16, 0.66);
    strokeBranches(ctx, EXPORT_TWIGS, '#e4eef7', 0.17, 0.66);
    strokeBranches(ctx, EXPORT_ROOTS, '#9cc0dd', 0.08, 0.36);

    drawLeafCloud(ctx, EXPORT_CLUSTERS, 0.46, true);

    ctx.strokeStyle = 'rgba(231,196,133,0.62)';
    ctx.lineWidth = 1.4;
    for (const [x, y] of [[330, 430], [1280, 400], [880, 140]]) {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
}

function drawScene(ctx: Ctx, w: number, h: number, theme: CanvasThemeId) {
  switch (theme) {
    case 'oak':
      drawOak(ctx, w, h);
      break;
    case 'grove':
      drawGrove(ctx, w, h);
      break;
    case 'meadow':
      drawMeadow(ctx, w, h);
      break;
    case 'dusk':
      drawDusk(ctx, w, h);
      break;
    case 'midnight':
      drawMidnight(ctx, w, h);
      break;
    case 'blueprint':
      drawBlueprint(ctx, w, h);
      break;
  }
}

/* ------------------------------------------------------------------ */
/* Photos and cards                                                    */
/* ------------------------------------------------------------------ */

type PhotoMap = Map<string, HTMLImageElement | null>;

function loadPhoto(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const image = new Image();
    if (/^https?:/i.test(src)) image.crossOrigin = 'anonymous';
    let settled = false;
    const finish = (value: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    window.setTimeout(() => finish(null), 8000);
    image.src = src;
  });
}

async function loadPhotos(sources: string[]): Promise<PhotoMap> {
  const unique = Array.from(new Set(sources.filter(Boolean)));
  const entries = await Promise.all(unique.map(async (src) => [src, await loadPhoto(src)] as const));
  return new Map(entries);
}

function drawImageCover(ctx: Ctx, image: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (image.width - sw) / 2;
  const sy = (image.height - sh) / 2;
  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}

function drawAvatar(ctx: Ctx, x: number, y: number, r: number, person: PersonInfo, accent: string, photos: PhotoMap) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r + 3, 0, Math.PI * 2);
  ctx.fillStyle = '#fffdf8';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r + 4.2, 0, Math.PI * 2);
  ctx.strokeStyle = withAlpha(accent, 0.35);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  const fill = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  fill.addColorStop(0, mixHex(accent, '#f3ead9', 0.8));
  fill.addColorStop(1, '#e9dfcc');
  ctx.fillStyle = fill;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);

  const image = photos.get(person.photo);
  if (image) {
    drawImageCover(ctx, image, x - r, y - r, r * 2, r * 2);
  } else {
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    setFont(ctx, 600, Math.max(8, r * 0.82), FONT_DISPLAY);
    ctx.fillText(initialsOf(person.name), x, y + 1);
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();
}

function drawCard(
  ctx: Ctx,
  x: number,
  y: number,
  node: FamilyState['nodes'][string],
  photos: PhotoMap,
  palette: Palette,
) {
  ctx.save();
  ctx.shadowColor = 'rgba(24, 34, 26, 0.2)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  roundRectPath(ctx, x, y, CARD_W, CARD_H, 24);
  ctx.fillStyle = '#fffdf8';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(31, 61, 47, 0.13)';
  ctx.lineWidth = 1.2;
  roundRectPath(ctx, x + 0.5, y + 0.5, CARD_W - 1, CARD_H - 1, 23.5);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const partner = node.partner;

  if (partner) {
    const people: Array<{ info: PersonInfo; accent: string; centerX: number }> = [
      { info: node, accent: accentFor(node.id), centerX: x + 82 },
      { info: partner, accent: accentFor(partner.id), centerX: x + 222 },
    ];

    for (const { info, accent, centerX } of people) {
      drawAvatar(ctx, centerX, y + 47, 24, info, accent, photos);

      ctx.fillStyle = accent;
      ctx.textAlign = 'center';
      setFont(ctx, 700, 8.6, FONT_SANS, 1.1);
      ctx.fillText(fitText(ctx, (info.role || (info === node ? 'Family' : 'Partner')).toUpperCase(), 118), centerX, y + 88);
      resetSpacing(ctx);

      ctx.fillStyle = palette.cardText;
      setFont(ctx, 600, 14.5, FONT_DISPLAY);
      const nameLines = wrapText(ctx, info.name, 126, 2);
      nameLines.forEach((line, index) => ctx.fillText(line, centerX, y + 104 + index * 15));

      const dates = lifeSpan(info.birth, info.death);
      if (dates) {
        ctx.fillStyle = palette.cardSoft;
        setFont(ctx, 400, 10.5, FONT_SANS);
        ctx.fillText(fitText(ctx, dates, 122), centerX, y + 106 + nameLines.length * 15);
      }
    }

    ctx.beginPath();
    ctx.arc(x + 152, y + 74, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#f6eee0';
    ctx.fill();
    ctx.strokeStyle = 'rgba(194, 103, 63, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawHeart(ctx, x + 152, y + 74.5, 11, '#c2673f');
  } else {
    const accent = accentFor(node.id);
    drawAvatar(ctx, x + 56, y + 76, 34, node, accent, photos);

    const textX = x + 107;
    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    setFont(ctx, 700, 9.2, FONT_SANS, 1.1);
    ctx.fillText(fitText(ctx, (node.role || 'Family member').toUpperCase(), 172), textX, y + 41);
    resetSpacing(ctx);

    ctx.fillStyle = palette.cardText;
    setFont(ctx, 600, 20, FONT_DISPLAY);
    const nameLines = wrapText(ctx, node.name, 176, 2);
    nameLines.forEach((line, index) => ctx.fillText(line, textX, y + 63 + index * 22));
    let cursorY = y + 66 + nameLines.length * 22;

    const dates = lifeSpan(node.birth, node.death);
    if (dates) {
      ctx.fillStyle = palette.cardSoft;
      setFont(ctx, 400, 11.5, FONT_SANS);
      ctx.fillText(fitText(ctx, dates, 176), textX, cursorY);
      cursorY += 20;
    }
    if (node.place) {
      ctx.fillStyle = palette.cardSoft;
      setFont(ctx, 400, 11, FONT_SANS);
      ctx.beginPath();
      ctx.arc(textX + 4, cursorY - 4, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(fitText(ctx, node.place, 164), textX + 12, cursorY);
    }
  }

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Full sheet                                                          */
/* ------------------------------------------------------------------ */

function drawBrandMark(ctx: Ctx, x: number, y: number) {
  ctx.save();
  roundRectPath(ctx, x, y, 46, 46, 14);
  ctx.fillStyle = '#1f3d2f';
  ctx.fill();
  ctx.strokeStyle = '#f4efe4';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 23, y + 34);
  ctx.lineTo(x + 23, y + 11);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 23, y + 22);
  ctx.bezierCurveTo(x + 12, y + 21, x + 9, y + 15, x + 9, y + 11);
  ctx.bezierCurveTo(x + 18, y + 10, x + 22, y + 15, x + 23, y + 22);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 23, y + 18);
  ctx.bezierCurveTo(x + 33, y + 17, x + 37, y + 11, x + 38, y + 7);
  ctx.bezierCurveTo(x + 30, y + 6, x + 25, y + 11, x + 23, y + 18);
  ctx.stroke();
  ctx.fillStyle = '#e8a15d';
  ctx.beginPath();
  ctx.arc(x + 23, y + 35.5, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSheet(
  ctx: Ctx,
  baseW: number,
  baseH: number,
  layout: LayoutResult,
  family: FamilyState,
  photos: PhotoMap,
  theme: CanvasThemeId,
) {
  const palette = PALETTES[theme];
  const meta = CANVAS_THEMES.find((item) => item.id === theme) ?? CANVAS_THEMES[0];
  const stats = familyStats(family);
  const people = countPeople(family.nodes);
  const originX = (baseW - layout.width) / 2;
  const originY = HEADER;

  ctx.save();
  drawScene(ctx, baseW, baseH, theme);

  // A soft wash keeps the title readable over any scene.
  const wash = ctx.createLinearGradient(0, 0, 0, HEADER + 40);
  wash.addColorStop(0, palette.wash[0]);
  wash.addColorStop(0.72, palette.wash[0]);
  wash.addColorStop(1, palette.wash[1]);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, baseW, HEADER + 40);

  // Brand.
  drawBrandMark(ctx, MARGIN, 42);
  ctx.fillStyle = palette.title;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  setFont(ctx, 600, 32, FONT_DISPLAY);
  ctx.fillText('Branches', MARGIN + 58, 74);
  ctx.fillStyle = palette.sub;
  setFont(ctx, 700, 9.5, FONT_SANS, 1.8);
  ctx.fillText('A LIVING FAMILY ATLAS', MARGIN + 59, 93);
  resetSpacing(ctx);

  // Title and stats.
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.title;
  setFont(ctx, 600, 42, FONT_DISPLAY);
  ctx.fillText('Our Family Tree', baseW - MARGIN, 76);
  const dateLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  ctx.fillStyle = palette.sub;
  setFont(ctx, 500, 12.5, FONT_SANS, 0.2);
  ctx.fillText(
    `${stats.members} ${stats.members === 1 ? 'person' : 'people'}  ·  ${stats.generations} ${stats.generations === 1 ? 'generation' : 'generations'}  ·  ${stats.branches} ${stats.branches === 1 ? 'branch' : 'branches'}  ·  ${dateLabel}`,
    baseW - MARGIN,
    101,
  );
  resetSpacing(ctx);

  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN, HEADER - 16);
  ctx.lineTo(baseW - MARGIN, HEADER - 16);
  ctx.stroke();

  // Edges first, so cards sit cleanly above them.
  ctx.save();
  ctx.lineCap = 'round';
  const jointPoints = new Map<string, { x: number; y: number }>();
  for (const edge of layout.edges) {
    const parent = layout.nodes[edge.parentId];
    const child = layout.nodes[edge.childId];
    if (!parent || !child) continue;
    const px = originX + parent.x + CARD_W / 2;
    const py = originY + parent.y + CARD_H;
    const cx = originX + child.x + CARD_W / 2;
    const cy = originY + child.y;
    if (!jointPoints.has(edge.parentId)) jointPoints.set(edge.parentId, { x: px, y: py });
    const bend = (cy - py) * 0.55;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.bezierCurveTo(px, py + bend, cx, cy - bend, cx, cy);
    ctx.strokeStyle = withAlpha(palette.edge, 0.88);
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  for (const point of jointPoints.values()) {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = palette.joint;
    ctx.fill();
  }
  ctx.restore();

  // Cards.
  for (const id of layout.order) {
    const node = family.nodes[id];
    const pos = layout.nodes[id];
    if (!node || !pos) continue;
    drawCard(ctx, originX + pos.x, originY + pos.y, node, photos, palette);
  }

  // Footer.
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.sub;
  setFont(ctx, 500, 11.5, FONT_SANS, 0.2);
  ctx.fillText(`Made with Branches  ·  ${meta.name} scene  ·  ${people} ${people === 1 ? 'person' : 'people'} in this tree`, MARGIN, baseH - 32);
  ctx.textAlign = 'right';
  setFont(ctx, 700, 9.5, FONT_SANS, 1.6);
  ctx.fillText('A LIVING FAMILY ATLAS', baseW - MARGIN, baseH - 32);
  resetSpacing(ctx);
  ctx.restore();
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export interface ExportImageResult {
  width: number;
  height: number;
  filename: string;
}

export async function downloadTreeImage(
  family: FamilyState,
  layout: LayoutResult,
  theme: CanvasThemeId,
): Promise<ExportImageResult> {
  if (layout.order.length === 0) throw new Error('The tree is empty.');

  await document.fonts.ready;

  const baseW = Math.max(960, layout.width + MARGIN * 2);
  const baseH = Math.max(760, HEADER + layout.height + FOOTER_SPACE);
  let factor = 2;
  factor = Math.min(factor, MAX_SIDE / baseW, MAX_SIDE / baseH, Math.sqrt(MAX_AREA / (baseW * baseH)));
  factor = Math.max(0.05, factor);

  const pixelW = Math.max(1, Math.round(baseW * factor));
  const pixelH = Math.max(1, Math.round(baseH * factor));

  const sources: string[] = [];
  for (const id of layout.order) {
    const node = family.nodes[id];
    if (!node) continue;
    if (node.photo) sources.push(node.photo);
    if (node.partner?.photo) sources.push(node.partner.photo);
  }
  const photos = await loadPhotos(sources);

  const canvas = document.createElement('canvas');
  canvas.width = pixelW;
  canvas.height = pixelH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available in this browser.');

  ctx.setTransform(factor, 0, 0, factor, 0, 0);
  drawSheet(ctx, baseW, baseH, layout, family, photos, theme);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The image could not be created.');

  const filename = `branches-family-tree-${new Date().toISOString().slice(0, 10)}.png`;
  downloadBlob(blob, filename);
  return { width: pixelW, height: pixelH, filename };
}
