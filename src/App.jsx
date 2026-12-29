import React, { useState, useEffect, useRef, useCallback } from 'react';

const PRESETS = [
  { name: 'Dusty Rose', hex: '#c27c85' },
  { name: 'Sage Green', hex: '#869a82' },
  { name: 'Navy Velvet', hex: '#283852' },
  { name: 'Champagne', hex: '#ccb085' },
  { name: 'Burgundy', hex: '#6f2334' },
  { name: 'Ivory', hex: '#e8dfd2' },
  { name: 'Lavender', hex: '#a495be' },
  { name: 'Midnight', hex: '#262527' },
  { name: 'Apricot', hex: '#df9c78' },
  { name: 'Forest', hex: '#3d5a4c' },
];

const RECIPES = [
  {
    name: 'Coquette Ballet',
    silhouette: 'butterfly',
    color: '#d89aa4',
    secondaryColor: '#f5e8ea',
    knotColor: '#d89aa4',
    pipingColor: '#ffffff',
    finish: 'satin',
    pattern: 'solid',
    knotStyle: 'pearl',
    edgeTrim: 'scallopedLace',
  },
  {
    name: 'Royal Velvet',
    silhouette: 'double',
    color: '#6f2334',
    secondaryColor: '#e6c67c',
    knotColor: '#6f2334',
    pipingColor: '#d4af37',
    finish: 'velvet',
    pattern: 'goldTrim',
    knotStyle: 'brooch',
    edgeTrim: 'goldPiping',
  },
  {
    name: 'Picnic Gingham',
    silhouette: 'classic',
    color: '#869a82',
    secondaryColor: '#f6f2ea',
    knotColor: '#869a82',
    pipingColor: '#2b2420',
    finish: 'grosgrain',
    pattern: 'gingham',
    knotStyle: 'rose',
    edgeTrim: 'contrastStitch',
  },
  {
    name: 'Starlight Gala',
    silhouette: 'cheer',
    color: '#283852',
    secondaryColor: '#f0d88b',
    knotColor: '#283852',
    pipingColor: '#f0d88b',
    finish: 'metallic',
    pattern: 'stars',
    knotStyle: 'star',
    edgeTrim: 'glitterEdge',
  },
];

const PUT_ON_CATALOG = [
  { id: 'heart', label: 'Heart', glyph: '♥', color: '#c27c85' },
  { id: 'star', label: 'Star', glyph: '✦', color: '#d4af37' },
  { id: 'cherry', label: 'Cherry', glyph: '🍒', color: '#8f2d3c' },
  { id: 'pearl', label: 'Pearl', glyph: '⚪', color: '#f3eee6' },
  { id: 'butterfly', label: 'Butterfly', glyph: '🦋', color: '#a495be' },
  { id: 'sparkle', label: 'Sparkle', glyph: '✨', color: '#e6c67c' },
  { id: 'pin', label: 'Pin', glyph: '📌', color: '#8c5a4f' },
  { id: 'bow', label: 'Mini Bow', glyph: '🎀', color: '#d89aa4' },
  { id: 'stamp', label: 'Letter', glyph: '💌', color: '#b56d76' },
  { id: 'berry', label: 'Berry', glyph: '🍓', color: '#b83b4a' },
  { id: 'clover', label: 'Clover', glyph: '🍀', color: '#5b8a72' },
  { id: 'moon', label: 'Moon', glyph: '🌙', color: '#d4af37' },
];

const DEFAULT_STATE = {
  silhouette: 'classic',
  color: '#c27c85',
  secondaryColor: '#e3d5c0',
  knotColor: '#c27c85',
  pipingColor: '#d4af37',
  finish: 'satin',
  pattern: 'solid',
  edgeTrim: 'none',
  customPrintUrl: '',
  customPrintName: '',
  printScale: 100,
  printAngle: 0,
  printOpacity: 90,
  seamBlend: 60,
  loopShape: 'teardrop',
  tailStyle: 'swallowtail',
  knotStyle: 'wrapped',
  monogram: 'B',
  ribbonWidth: 40,
  loopSize: 100,
  tailLen: 100,
  puff: 100,
  tension: 100,
  progress: 1,
  putOns: [],
};

const STORAGE_KEY = 'bow_studio_saved_v3';

const GUIDED_STEPS = [
  { x: 220, y: 225, label: 'Cross →', target: 0.28, desc: 'Click or drag the handle right to cross the ribbons.' },
  { x: 300, y: 255, label: 'Pull Through ↑', target: 0.56, desc: 'Click or drag upward through the center loop.' },
  { x: 405, y: 185, label: 'Form Loops ↔', target: 0.84, desc: 'Pull outward to shape both bunny-ear loops.' },
  { x: 300, y: 192, label: 'Cinch Tight!', target: 1.0, desc: 'Click the center ring to cinch your bow tight!' },
];

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function hexToRgb(hex) {
  const clean = (hex || '#c27c85').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16) || 0xc27c85;
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function shadeHex(hex, percent) {
  const { r, g, b } = hexToRgb(hex);
  const f = percent / 100;
  const nr = clamp(Math.round(f > 0 ? r + (255 - r) * f : r * (1 + f)), 0, 255);
  const ng = clamp(Math.round(f > 0 ? g + (255 - g) * f : g * (1 + f)), 0, 255);
  const nb = clamp(Math.round(f > 0 ? b + (255 - b) * f : b * (1 + f)), 0, 255);
  return `rgb(${nr}, ${ng}, ${nb})`;
}

function computeGradStops(color, finish) {
  if (finish === 'velvet') return [shadeHex(color, 5), shadeHex(color, -8), shadeHex(color, -28)];
  if (finish === 'organza') return [shadeHex(color, 22), shadeHex(color, 8), shadeHex(color, -10)];
  if (finish === 'metallic') return [shadeHex(color, 32), color, shadeHex(color, -30)];
  if (finish === 'glitter') return [shadeHex(color, 36), shadeHex(color, 6), shadeHex(color, -26)];
  return [shadeHex(color, 18), color, shadeHex(color, -24)];
}

function readSavedDesigns() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function buildTailPath(side, t, w, tailLen, tailStyle, swayOffset = 0, knotOffsetY = 0) {
  const cx = 300;
  const cy = 198 + knotOffsetY * 0.4;
  const lenScale = tailLen / 100;
  const baseLen = (tailStyle === 'flowing' ? 215 : 165) * lenScale;
  const len = lerp(baseLen + 52, baseLen, t);
  const spreadX = side * lerp(155, tailStyle === 'flowing' ? 112 : 95, t) + swayOffset;
  const startX = cx + side * lerp(22, 10, t);
  const startY = cy + lerp(28, 12, t);
  const halfW = w * 0.52;

  const midX = startX + spreadX * lerp(0.55, 0.44, t);
  const midY = startY + len * 0.52;
  const endX = startX + spreadX;
  const endY = startY + len;

  const outTopX = startX + side * (halfW * 0.45);
  const inTopX = startX - side * (halfW * 0.45);
  const outBotX = endX + side * (halfW * 0.95);
  const inBotX = endX - side * (halfW * 0.95);
  const wave = tailStyle === 'curly' ? side * 26 : tailStyle === 'flowing' ? side * 14 : side * 4;

  let tipPath = '';
  if (tailStyle === 'swallowtail' || tailStyle === 'flowing') {
    const notchX = (outBotX + inBotX) / 2;
    const notchY = endY - Math.min(30, w * 0.72);
    tipPath = `L ${notchX.toFixed(1)},${notchY.toFixed(1)} L ${inBotX.toFixed(1)},${(endY + 4).toFixed(1)}`;
  } else if (tailStyle === 'angled') {
    tipPath = `L ${inBotX.toFixed(1)},${(endY - w * 0.48).toFixed(1)}`;
  } else if (tailStyle === 'scalloped') {
    const mid = (outBotX + inBotX) / 2;
    tipPath = `Q ${mid.toFixed(1)},${(endY + 18).toFixed(1)} ${inBotX.toFixed(1)},${endY.toFixed(1)}`;
  } else {
    tipPath = `L ${inBotX.toFixed(1)},${endY.toFixed(1)}`;
  }

  const c1x = midX + side * halfW + wave;
  const c2x = endX + side * halfW * 1.15 - (tailStyle === 'curly' ? wave * 0.7 : 0);
  const c3x = endX - side * halfW * 0.75 - (tailStyle === 'curly' ? wave * 0.6 : 0);
  const c4x = midX - side * halfW * 0.65 + wave;

  return `
    M ${outTopX.toFixed(1)},${startY.toFixed(1)}
    C ${c1x.toFixed(1)},${(midY - 25).toFixed(1)} ${c2x.toFixed(1)},${(endY - 45).toFixed(1)} ${outBotX.toFixed(1)},${endY.toFixed(1)}
    ${tipPath}
    C ${c3x.toFixed(1)},${(endY - 50).toFixed(1)} ${c4x.toFixed(1)},${(midY - 10).toFixed(1)} ${inTopX.toFixed(1)},${(startY + 4).toFixed(1)}
    Z
  `;
}

function buildLoopPaths(side, t, scale, yOffset, angleOffset, extraDroop, sState, knotOffsetY = 0) {
  const cx = 300;
  const cy = 192 + yOffset + knotOffsetY * 0.4;
  const shape = sState.loopShape;
  const puffF = sState.puff / 100;
  const sil = sState.silhouette;

  let reachX = 162 * scale;
  let topY = -92 * scale * puffF;
  let botY = 66 * scale * puffF;

  if (sil === 'tuxedo') { topY *= 0.62; botY *= 0.68; reachX *= 1.05; }
  else if (sil === 'cheer') { reachX *= 1.18; topY *= 1.18; botY *= 1.08; }
  else if (sil === 'butterfly') { reachX *= 0.94; botY *= 1.38; }
  else if (sil === 'origami') { reachX *= 1.08; topY *= 0.85; botY *= 0.78; }

  if (shape === 'puff') { reachX *= 0.95; topY *= 1.2; botY *= 1.2; }
  else if (shape === 'pointed' || sil === 'origami') { reachX *= 1.08; }
  else if (shape === 'square') { reachX *= 1.04; }

  const sX = lerp(0.18, 1, t);
  const sY = lerp(0.16, 1, t);
  const drop = lerp(34, 0, t) + extraDroop;
  const rx = side * reachX * sX;
  const ty = cy + drop + topY * sY;
  const by = cy + drop + botY * sY;
  const ox = cx + rx;

  const rad = (angleOffset * side * Math.PI) / 180;
  const rot = (x, y) => {
    if (angleOffset === 0) return [x, y];
    const dx = x - cx;
    const dy = y - cy;
    return [cx + dx * Math.cos(rad) - dy * Math.sin(rad), cy + dx * Math.sin(rad) + dy * Math.cos(rad)];
  };

  let outer = '';
  if (shape === 'pointed' || sil === 'origami') {
    const p0 = rot(cx + side * 6, cy + drop - 8 * sY);
    const p1 = rot(ox * 0.65 + cx * 0.35, ty);
    const p2 = rot(ox + side * 14 * sX, cy + drop);
    const p3 = rot(ox * 0.65 + cx * 0.35, by);
    const p4 = rot(cx + side * 6, cy + drop + 14 * sY);
    outer = `M ${p0[0]},${p0[1]} L ${p1[0]},${p1[1]} L ${p2[0]},${p2[1]} L ${p3[0]},${p3[1]} L ${p4[0]},${p4[1]} Z`;
  } else if (shape === 'square' || sil === 'tuxedo') {
    const p0 = rot(cx + side * 8, cy + drop - 10 * sY);
    const p1 = rot(ox, ty + 8 * sY);
    const p2 = rot(ox, by - 8 * sY);
    const p3 = rot(cx + side * 8, cy + drop + 16 * sY);
    outer = `M ${p0[0]},${p0[1]} Q ${rot(ox, ty - 14 * sY)[0]},${rot(ox, ty - 14 * sY)[1]} ${p1[0]},${p1[1]} L ${p2[0]},${p2[1]} Q ${rot(ox, by + 14 * sY)[0]},${rot(ox, by + 14 * sY)[1]} ${p3[0]},${p3[1]} Z`;
  } else {
    const c1y = topY * (shape === 'puff' ? 1.18 : 1.04);
    const c2y = botY * (shape === 'puff' ? 1.24 : 1.14);
    const p0 = rot(cx + side * 6, cy + drop - 10 * sY);
    const p1 = rot(cx + rx * 0.42, cy + drop + c1y * sY);
    const p2 = rot(ox + side * 14 * sX, ty + 18 * sY);
    const p3 = rot(ox, cy + drop + (sil === 'butterfly' ? 22 : 0) * sY);
    const p4 = rot(ox + side * 10 * sX, by - 12 * sY);
    const p5 = rot(cx + rx * 0.45, cy + drop + c2y * sY);
    const p6 = rot(cx + side * 6, cy + drop + 18 * sY);
    outer = `M ${p0[0]},${p0[1]} C ${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]} C ${p4[0]},${p4[1]} ${p5[0]},${p5[1]} ${p6[0]},${p6[1]} Z`;
  }

  const ix = cx + rx * 0.72;
  const ip0 = rot(cx + side * 18, cy + drop + 2 * sY);
  const ip1 = rot(cx + rx * 0.46, cy + drop + topY * 0.42 * sY);
  const ip2 = rot(ix, cy + drop - 2 * sY);
  const ip3 = rot(cx + rx * 0.46, cy + drop + botY * 0.44 * sY);
  const ip4 = rot(cx + side * 18, cy + drop + 14 * sY);
  const inner = `M ${ip0[0]},${ip0[1]} C ${ip1[0]},${ip1[1]} ${ip2[0]},${ip2[1] - 12 * sY} ${ip2[0]},${ip2[1]} C ${ip2[0]},${ip2[1] + 12 * sY} ${ip3[0]},${ip3[1]} ${ip4[0]},${ip4[1]} Z`;

  const creaseLines =
    shape === 'pleated'
      ? `M ${cx + side * 14},${cy + drop - 2} Q ${cx + rx * 0.45},${cy + drop - 18 * sY} ${cx + rx * 0.85},${cy + drop - 12 * sY}
         M ${cx + side * 14},${cy + drop + 4} L ${cx + rx * 0.88},${cy + drop + 4}
         M ${cx + side * 14},${cy + drop + 10} Q ${cx + rx * 0.45},${cy + drop + 26 * sY} ${cx + rx * 0.85},${cy + drop + 18 * sY}`
      : `M ${cx + side * 14},${cy + drop - 2} Q ${cx + rx * 0.3},${cy + drop - 12 * sY} ${cx + rx * 0.62},${cy + drop + topY * 0.28 * sY}
         M ${cx + side * 14},${cy + drop + 10} Q ${cx + rx * 0.3},${cy + drop + 12 * sY} ${cx + rx * 0.58},${cy + drop + botY * 0.26 * sY}`;

  return { outer, inner, creases: creaseLines };
}

const STUDIO_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Inter:wght@400;500;600;700&display=swap');

  :root {
    --bg-studio: #faf7f2;
    --bg-panel: #ffffff;
    --bg-subtle: #f3ede4;
    --text-primary: #2b2420;
    --text-secondary: #75685f;
    --border-soft: #e6ddd2;
    --accent: #8c5a4f;
    --accent-hover: #73463c;
    --accent-gold: #c9a24b;
    --shadow-sm: 0 2px 8px rgba(43, 36, 32, 0.05);
    --shadow-md: 0 12px 34px rgba(43, 36, 32, 0.09);
    --radius-lg: 18px;
    --radius-md: 12px;
    --radius-sm: 8px;
  }

  .bow-studio-root * { box-sizing: border-box; margin: 0; padding: 0; }

  .bow-studio-root {
    min-height: 100vh;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    background-color: var(--bg-studio);
    color: var(--text-primary);
    -webkit-font-smoothing: antialiased;
  }

  .bow-studio-root .app-shell {
    display: grid;
    grid-template-columns: 1fr 415px;
    min-height: 100vh;
    max-width: 1680px;
    margin: 0 auto;
  }

  .bow-studio-root .stage-column {
    display: flex;
    flex-direction: column;
    padding: 18px 22px 22px;
    gap: 14px;
    min-width: 0;
  }

  .bow-studio-root .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
  }

  .bow-studio-root .brand {
    display: flex;
    align-items: baseline;
    gap: 10px;
  }

  .bow-studio-root .brand h1 {
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-size: 2rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1;
  }

  .bow-studio-root .brand span {
    font-size: 0.74rem;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: var(--text-secondary);
    font-weight: 500;
  }

  .bow-studio-root .top-actions {
    display: flex;
    align-items: center;
    gap: 7px;
    flex-wrap: wrap;
  }

  .bow-studio-root .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 8px 12px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-soft);
    background: var(--bg-panel);
    color: var(--text-primary);
    font-family: inherit;
    font-size: 0.8rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.16s ease;
    box-shadow: var(--shadow-sm);
    user-select: none;
  }

  .bow-studio-root .btn:hover:not(:disabled) {
    background: var(--bg-subtle);
    border-color: #d7cab9;
    transform: translateY(-1px);
  }

  .bow-studio-root .btn:disabled { opacity: 0.45; cursor: not-allowed; }

  .bow-studio-root .btn-primary {
    background: var(--accent);
    color: #fff;
    border-color: var(--accent);
  }

  .bow-studio-root .btn-primary:hover:not(:disabled) {
    background: var(--accent-hover);
    border-color: var(--accent-hover);
  }

  .bow-studio-root .btn-sm { padding: 6px 10px; font-size: 0.74rem; }

  .bow-studio-root .mode-switcher {
    display: inline-flex;
    background: rgba(255, 255, 255, 0.92);
    border: 1px solid var(--border-soft);
    border-radius: 999px;
    padding: 3px;
    box-shadow: var(--shadow-sm);
  }

  .bow-studio-root .mode-btn {
    border: none;
    background: transparent;
    color: var(--text-secondary);
    padding: 6px 13px;
    border-radius: 999px;
    font-family: inherit;
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.18s ease;
  }

  .bow-studio-root .mode-btn.active { background: var(--text-primary); color: #fff; }

  .bow-studio-root .canvas-card {
    position: relative;
    flex: 1;
    min-height: 460px;
    border-radius: var(--radius-lg);
    border: 1px solid var(--border-soft);
    box-shadow: var(--shadow-md);
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #fcfaf6;
    background-image:
      linear-gradient(rgba(140, 120, 100, 0.055) 1px, transparent 1px),
      linear-gradient(90deg, rgba(140, 120, 100, 0.055) 1px, transparent 1px),
      radial-gradient(rgba(140, 120, 100, 0.04) 1px, transparent 1px);
    background-size: 32px 32px, 32px 32px, 8px 8px;
    touch-action: none;
    perspective: 1100px;
  }

  .bow-studio-root .hud-top-left {
    position: absolute;
    top: 14px;
    left: 14px;
    display: flex;
    align-items: center;
    gap: 8px;
    z-index: 10;
  }

  .bow-studio-root .hud-top-right {
    position: absolute;
    top: 14px;
    right: 14px;
    display: flex;
    align-items: center;
    gap: 6px;
    z-index: 10;
  }

  .bow-studio-root .stage-badge {
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(8px);
    border: 1px solid var(--border-soft);
    padding: 6px 12px;
    border-radius: 999px;
    font-size: 0.76rem;
    font-weight: 500;
    color: var(--text-secondary);
    display: inline-flex;
    align-items: center;
    gap: 7px;
    box-shadow: var(--shadow-sm);
  }

  .bow-studio-root .stage-dot { width: 7px; height: 7px; border-radius: 50%; transition: background 0.2s ease; }

  .bow-studio-root .hud-icon-btn {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 1px solid var(--border-soft);
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(8px);
    color: var(--text-primary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: var(--shadow-sm);
    transition: all 0.16s ease;
  }

  .bow-studio-root .hud-icon-btn:hover { background: var(--bg-subtle); transform: translateY(-1px); }
  .bow-studio-root .hud-icon-btn.active { background: var(--text-primary); color: #fff; border-color: var(--text-primary); }

  .bow-studio-root .guided-banner {
    position: absolute;
    bottom: 14px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    border: 1px solid var(--border-soft);
    border-radius: 16px;
    padding: 10px 18px;
    display: flex;
    align-items: center;
    gap: 14px;
    box-shadow: var(--shadow-md);
    z-index: 12;
    max-width: 94%;
  }

  .bow-studio-root .guided-steps-dots { display: flex; gap: 6px; align-items: center; }
  .bow-studio-root .g-dot { width: 10px; height: 10px; border-radius: 50%; background: #e2d8cb; transition: all 0.25s ease; }
  .bow-studio-root .g-dot.done { background: #5b8a72; }
  .bow-studio-root .g-dot.active { background: var(--accent); transform: scale(1.25); box-shadow: 0 0 0 4px rgba(140, 90, 79, 0.18); }
  .bow-studio-root .guided-text { font-size: 0.82rem; color: var(--text-primary); font-weight: 500; }
  .bow-studio-root .guided-text strong { color: var(--accent); }

  .bow-studio-root .drag-hint {
    position: absolute;
    bottom: 14px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(255, 255, 255, 0.9);
    backdrop-filter: blur(6px);
    border: 1px solid var(--border-soft);
    padding: 6px 14px;
    border-radius: 999px;
    font-size: 0.74rem;
    color: var(--text-secondary);
    pointer-events: none;
    white-space: nowrap;
    box-shadow: var(--shadow-sm);
  }

  .bow-studio-root .bow-svg-wrap {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.18s ease-out;
    transform-style: preserve-3d;
  }

  .bow-studio-root .bow-svg {
    width: 100%;
    height: 100%;
    max-width: 760px;
    max-height: 540px;
    display: block;
    user-select: none;
    -webkit-user-drag: none;
    overflow: visible;
  }

  .bow-studio-root .particle-canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 8;
  }

  .bow-studio-root .draggable-tail,
  .bow-studio-root .draggable-loop,
  .bow-studio-root .draggable-knot,
  .bow-studio-root .draggable-puton {
    cursor: grab;
    transition: filter 0.15s ease;
  }

  .bow-studio-root .draggable-tail:hover,
  .bow-studio-root .draggable-loop:hover,
  .bow-studio-root .draggable-knot:hover,
  .bow-studio-root .draggable-puton:hover {
    filter: brightness(1.06);
  }

  .bow-studio-root .is-dragging { cursor: grabbing !important; }

  @keyframes bowPulseRing {
    0% { transform: scale(1); opacity: 0.85; }
    70% { transform: scale(1.65); opacity: 0; }
    100% { transform: scale(1.65); opacity: 0; }
  }

  .bow-studio-root .guide-handle-ring {
    transform-box: fill-box;
    transform-origin: center;
    animation: bowPulseRing 1.6s ease-out infinite;
    pointer-events: none;
  }

  .bow-studio-root .guide-handle { cursor: grab; }

  .bow-studio-root .tie-bar {
    background: var(--bg-panel);
    border: 1px solid var(--border-soft);
    border-radius: var(--radius-lg);
    padding: 14px 18px;
    box-shadow: var(--shadow-sm);
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
  }

  .bow-studio-root .tie-toggle-btn {
    min-width: 144px;
    padding: 10px 18px;
    font-size: 0.88rem;
    font-weight: 600;
    border-radius: 999px;
  }

  .bow-studio-root .slider-wrap { flex: 1; min-width: 190px; display: flex; flex-direction: column; gap: 6px; }
  .bow-studio-root .slider-labels { display: flex; justify-content: space-between; align-items: center; font-size: 0.76rem; color: var(--text-secondary); font-weight: 500; }
  .bow-studio-root .progress-readout { font-variant-numeric: tabular-nums; color: var(--text-primary); font-weight: 600; background: var(--bg-subtle); padding: 2px 8px; border-radius: 999px; }

  .bow-studio-root input[type="range"].studio-slider {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 7px;
    border-radius: 999px;
    background: linear-gradient(to right, var(--accent) 0%, var(--accent) var(--pct, 100%), #e6ddd2 var(--pct, 100%), #e6ddd2 100%);
    outline: none;
    cursor: pointer;
  }

  .bow-studio-root input[type="range"].studio-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #fff;
    border: 2.5px solid var(--accent);
    box-shadow: 0 2px 6px rgba(43, 36, 32, 0.2);
    cursor: grab;
  }

  .bow-studio-root .sidebar {
    background: var(--bg-panel);
    border-left: 1px solid var(--border-soft);
    display: flex;
    flex-direction: column;
    max-height: 100vh;
    overflow: hidden;
  }

  .bow-studio-root .sidebar-header {
    padding: 18px 20px 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .bow-studio-root .sidebar-header h2 {
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-size: 1.45rem;
    font-weight: 700;
  }

  .bow-studio-root .tab-bar {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 3px;
    padding: 0 12px 12px;
    border-bottom: 1px solid var(--border-soft);
  }

  .bow-studio-root .tab-btn {
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-secondary);
    font-family: inherit;
    font-size: 0.69rem;
    font-weight: 600;
    padding: 7px 2px;
    border-radius: var(--radius-sm);
    cursor: pointer;
    transition: all 0.15s ease;
    text-align: center;
  }

  .bow-studio-root .tab-btn:hover { background: var(--bg-subtle); color: var(--text-primary); }
  .bow-studio-root .tab-btn.active { background: var(--text-primary); color: #fff; }

  .bow-studio-root .tab-content-scroll { flex: 1; overflow-y: auto; padding: 18px 20px 28px; }
  .bow-studio-root .tab-panel { display: flex; flex-direction: column; gap: 18px; }
  .bow-studio-root .control-group { display: flex; flex-direction: column; gap: 9px; }

  .bow-studio-root .control-label {
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    font-weight: 600;
    color: var(--text-secondary);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .bow-studio-root .chip-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 7px; }
  .bow-studio-root .chip-grid.cols-3 { grid-template-columns: repeat(3, 1fr); }

  .bow-studio-root .chip {
    padding: 8px 9px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-soft);
    background: #fcfaf7;
    color: var(--text-primary);
    font-family: inherit;
    font-size: 0.76rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.14s ease;
    text-align: center;
  }

  .bow-studio-root .chip:hover { background: var(--bg-subtle); border-color: #d5c7b6; }
  .bow-studio-root .chip.active { background: var(--text-primary); color: #fff; border-color: var(--text-primary); }

  .bow-studio-root .color-row { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
  .bow-studio-root .swatch {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 2px solid #fff;
    box-shadow: 0 0 0 1px rgba(43, 36, 32, 0.18);
    cursor: pointer;
    transition: transform 0.14s ease;
  }
  .bow-studio-root .swatch:hover { transform: scale(1.12); }
  .bow-studio-root .swatch.active { box-shadow: 0 0 0 2px var(--text-primary); transform: scale(1.08); }

  .bow-studio-root .color-picker-wrap {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px 4px 6px;
    border-radius: 999px;
    border: 1px solid var(--border-soft);
    background: #fcfaf7;
    cursor: pointer;
    font-size: 0.74rem;
    font-weight: 500;
    color: var(--text-secondary);
  }
  .bow-studio-root .color-picker-wrap input[type="color"] {
    width: 19px;
    height: 19px;
    border: none;
    background: none;
    padding: 0;
    cursor: pointer;
  }

  .bow-studio-root .upload-dropzone {
    border: 1.5px dashed #cbbba7;
    border-radius: var(--radius-md);
    background: #fcfaf7;
    padding: 14px;
    text-align: center;
    cursor: pointer;
    transition: all 0.15s ease;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .bow-studio-root .upload-dropzone:hover { border-color: var(--accent); background: var(--bg-subtle); }

  .bow-studio-root .upload-preview-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-soft);
    background: #fff;
  }
  .bow-studio-root .upload-preview-row img {
    width: 44px;
    height: 44px;
    object-fit: cover;
    border-radius: 6px;
    border: 1px solid var(--border-soft);
  }

  .bow-studio-root .puton-list-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 7px 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-soft);
    background: #fcfaf7;
    font-size: 0.78rem;
  }

  .bow-studio-root .text-input {
    width: 100%;
    padding: 9px 12px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-soft);
    background: #fcfaf7;
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-size: 1.05rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    color: var(--text-primary);
    text-transform: uppercase;
    outline: none;
  }

  .bow-studio-root .saved-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .bow-studio-root .saved-card {
    border: 1px solid var(--border-soft);
    border-radius: var(--radius-md);
    background: #fcfaf7;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    box-shadow: var(--shadow-sm);
  }
  .bow-studio-root .saved-thumb {
    width: 100%;
    aspect-ratio: 4/3;
    background: #faf7f2;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 6px;
    cursor: pointer;
  }
  .bow-studio-root .saved-thumb svg { width: 100%; height: 100%; }
  .bow-studio-root .saved-meta {
    padding: 7px 8px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid var(--border-soft);
    background: #fff;
    font-size: 0.72rem;
    color: var(--text-secondary);
  }
  .bow-studio-root .saved-del { border: none; background: transparent; color: #a94f4f; font-size: 0.72rem; font-weight: 600; cursor: pointer; }

  .bow-studio-root .empty-state {
    text-align: center;
    padding: 20px 12px;
    color: var(--text-secondary);
    font-size: 0.78rem;
    background: #fcfaf7;
    border: 1px dashed var(--border-soft);
    border-radius: var(--radius-md);
  }

  .bow-studio-root .toast {
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: var(--text-primary);
    color: #fff;
    padding: 10px 18px;
    border-radius: 999px;
    font-size: 0.82rem;
    font-weight: 500;
    box-shadow: var(--shadow-md);
    opacity: 0;
    transform: translateY(10px);
    pointer-events: none;
    transition: all 0.25s ease;
    z-index: 50;
  }
  .bow-studio-root .toast.show { opacity: 1; transform: translateY(0); }

  @media (max-width: 980px) {
    .bow-studio-root .app-shell { grid-template-columns: 1fr; }
    .bow-studio-root .sidebar { border-left: none; border-top: 1px solid var(--border-soft); max-height: none; }
    .bow-studio-root .canvas-card { min-height: 380px; }
  }
`;

export default function App() {
  const [state, setState] = useState(DEFAULT_STATE);
  const [activeTab, setActiveTab] = useState('style');
  const [mode, setMode] = useState('free'); // 'free' | 'guided'
  const [guidedStep, setGuidedStep] = useState(0);
  const [breezeEnabled, setBreezeEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const [savedList, setSavedList] = useState(() => readSavedDesigns());
  const [selectedPutOnId, setSelectedPutOnId] = useState(null);

  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);

  const stateRef = useRef(state);
  stateRef.current = state;

  const modeRef = useRef(mode);
  modeRef.current = mode;

  const guidedStepRef = useRef(guidedStep);
  guidedStepRef.current = guidedStep;

  const breezeRef = useRef(breezeEnabled);
  breezeRef.current = breezeEnabled;

  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  const svgRef = useRef(null);
  const canvasCardRef = useRef(null);
  const particleCanvasRef = useRef(null);
  const animFrameRef = useRef(null);
  const audioCtxRef = useRef(null);
  const lastRustleRef = useRef(0);
  const particlesRef = useRef([]);
  const dragRef = useRef(null);
  const toastTimerRef = useRef(null);

  const poseRef = useRef({
    tailSwayL: 0,
    tailVelL: 0,
    tailSwayR: 0,
    tailVelR: 0,
    loopScaleL: 1,
    loopDroopL: 0,
    loopScaleR: 1,
    loopDroopR: 0,
    knotOffsetY: 0,
  });

  const [renderTick, setRenderTick] = useState(0);
  const forceRender = useCallback(() => setRenderTick((n) => (n + 1) % 1000000), []);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setToastVisible(true);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastVisible(false), 2200);
  }, []);

  const commitState = useCallback((updater, recordHistory = true) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (recordHistory) {
        setHistory((h) => [...h.slice(-24), prev]);
        setFuture([]);
      }
      return next;
    });
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const previous = h[h.length - 1];
      setFuture((f) => [stateRef.current, ...f]);
      setState(previous);
      showToast('Undid last change');
      return h.slice(0, -1);
    });
  }, [showToast]);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      const next = f[0];
      setHistory((h) => [...h, stateRef.current]);
      setState(next);
      showToast('Redid change');
      return f.slice(1);
    });
  }, [showToast]);

  const ensureAudio = useCallback(() => {
    if (!soundRef.current) return null;
    if (!audioCtxRef.current) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtxRef.current = new AC();
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const playRustle = useCallback((intensity = 0.04) => {
    const now = performance.now();
    if (now - lastRustleRef.current < 90) return;
    lastRustleRef.current = now;
    const ctx = ensureAudio();
    if (!ctx) return;
    const bufSize = Math.floor(ctx.sampleRate * 0.08);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800 + Math.random() * 600;
    filter.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.value = Math.min(0.08, intensity);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start();
  }, [ensureAudio]);

  const playChime = useCallback(() => {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.001, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.07, now + idx * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.48);
    });
  }, [ensureAudio]);

  const burstSparkles = useCallback((count = 28, confetti = false) => {
    const card = canvasCardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height * 0.42;
    const s = stateRef.current;
    const palette = [s.color, s.secondaryColor, '#f2d37a', '#ffffff', '#e8a2ad'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = confetti ? 2.2 + Math.random() * 5.2 : 1.2 + Math.random() * 3.2;
      particlesRef.current.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (confetti ? 2.8 : 1),
        size: confetti ? 4 + Math.random() * 4 : 2 + Math.random() * 2.8,
        life: 1,
        decay: confetti ? 0.012 + Math.random() * 0.012 : 0.022 + Math.random() * 0.018,
        color: palette[Math.floor(Math.random() * palette.length)],
        confetti,
        rot: Math.random() * Math.PI,
      });
    }
  }, []);

  const animateProgress = useCallback((target, onDone) => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    const start = stateRef.current.progress;
    const delta = target - start;
    const duration = Math.max(280, Math.abs(delta) * 850);
    const startTime = performance.now();
    const step = (now) => {
      const p = clamp((now - startTime) / duration, 0, 1);
      const nextP = start + delta * easeInOutCubic(p);
      setState((prev) => ({ ...prev, progress: nextP }));
      if (p < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        animFrameRef.current = null;
        if (onDone) onDone();
      }
    };
    animFrameRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    const resize = () => {
      const card = canvasCardRef.current;
      const pCanvas = particleCanvasRef.current;
      if (!card || !pCanvas) return;
      const rect = card.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      pCanvas.width = rect.width * dpr;
      pCanvas.height = rect.height * dpr;
      const ctx = pCanvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let lastFrame = performance.now();
    let rafId;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;

      const pose = poseRef.current;
      const breeze = breezeRef.current ? Math.sin(now * 0.0016) * 8 : 0;
      const breeze2 = breezeRef.current ? Math.cos(now * 0.0013) * 6 : 0;

      let moved = false;
      if (!dragRef.current || dragRef.current.type !== 'tail-left') {
        const k = 18;
        const damp = 0.86;
        pose.tailVelL = (pose.tailVelL + (breeze - pose.tailSwayL) * k * dt) * damp;
        pose.tailSwayL += pose.tailVelL;
        if (Math.abs(pose.tailVelL) > 0.05) moved = true;
      }
      if (!dragRef.current || dragRef.current.type !== 'tail-right') {
        const k = 18;
        const damp = 0.86;
        pose.tailVelR = (pose.tailVelR + (breeze2 - pose.tailSwayR) * k * dt) * damp;
        pose.tailSwayR += pose.tailVelR;
        if (Math.abs(pose.tailVelR) > 0.05) moved = true;
      }
      if (breezeRef.current || moved) forceRender();

      const pCanvas = particleCanvasRef.current;
      const card = canvasCardRef.current;
      if (pCanvas && card) {
        const ctx = pCanvas.getContext('2d');
        const rect = card.getBoundingClientRect();
        ctx.clearRect(0, 0, rect.width, rect.height);
        const list = particlesRef.current;
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.x += p.vx;
          p.y += p.vy;
          if (p.confetti) {
            p.vy += 0.12;
            p.vx *= 0.99;
            p.rot += 0.12;
          } else {
            p.vx *= 0.95;
            p.vy *= 0.95;
          }
          p.life -= p.decay;
          if (p.life <= 0) {
            list.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          if (p.confetti) ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
          else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(rafId);
    };
  }, [forceRender]);

  const clientToSvg = (clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return { x: 300, y: 230 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 600,
      y: ((clientY - rect.top) / rect.height) * 460,
    };
  };

  const handleSvgPointerDown = (e) => {
    const guideEl = e.target.closest('.guide-handle');
    if (guideEl && modeRef.current === 'guided') {
      const idx = guidedStepRef.current;
      const stepCfg = GUIDED_STEPS[idx];
      if (!stepCfg) return;
      playRustle(0.06);
      animateProgress(stepCfg.target, () => {
        const nextIdx = idx + 1;
        setGuidedStep(nextIdx);
        if (nextIdx >= GUIDED_STEPS.length) {
          playChime();
          burstSparkles(42, true);
          showToast('Bow tied beautifully!');
        } else {
          burstSparkles(12, false);
        }
      });
      return;
    }

    const putOnEl = e.target.closest('.draggable-puton');
    if (putOnEl) {
      e.preventDefault();
      const id = putOnEl.dataset.putonId;
      setSelectedPutOnId(id);
      const item = stateRef.current.putOns.find((p) => p.id === id);
      if (!item) return;
      svgRef.current?.setPointerCapture(e.pointerId);
      dragRef.current = { type: 'puton', id, startX: item.x, startY: item.y, pointerStart: clientToSvg(e.clientX, e.clientY) };
      return;
    }

    const tailEl = e.target.closest('.draggable-tail');
    const loopEl = e.target.closest('.draggable-loop');
    const knotEl = e.target.closest('.draggable-knot');
    if (!tailEl && !loopEl && !knotEl) {
      setSelectedPutOnId(null);
      return;
    }
    e.preventDefault();
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    svgRef.current?.setPointerCapture(e.pointerId);
    const pose = poseRef.current;

    if (tailEl) {
      const role = tailEl.dataset.role;
      dragRef.current = {
        type: role,
        startX: e.clientX,
        startY: e.clientY,
        startProgress: stateRef.current.progress,
        startSway: role === 'tail-left' ? pose.tailSwayL : pose.tailSwayR,
      };
    } else if (loopEl) {
      const role = loopEl.dataset.role;
      dragRef.current = {
        type: role,
        side: role === 'loop-left' ? -1 : 1,
        startX: e.clientX,
        startY: e.clientY,
        startScale: role === 'loop-left' ? pose.loopScaleL : pose.loopScaleR,
        startDroop: role === 'loop-left' ? pose.loopDroopL : pose.loopDroopR,
      };
    } else if (knotEl) {
      dragRef.current = {
        type: 'knot',
        startY: e.clientY,
        startOffset: pose.knotOffsetY,
        startTension: stateRef.current.tension,
      };
    }
  };

  const handleSvgPointerMove = (e) => {
    const card = canvasCardRef.current;
    if (card) {
      const rect = card.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      setTilt({ rx: -ny * 5, ry: nx * 6 });
    }

    const d = dragRef.current;
    if (!d) return;
    playRustle(0.035);
    const pose = poseRef.current;

    if (d.type === 'puton') {
      const pt = clientToSvg(e.clientX, e.clientY);
      const nx = clamp(d.startX + (pt.x - d.pointerStart.x), 60, 540);
      const ny = clamp(d.startY + (pt.y - d.pointerStart.y), 60, 410);
      setState((prev) => ({
        ...prev,
        putOns: prev.putOns.map((p) => (p.id === d.id ? { ...p, x: nx, y: ny } : p)),
      }));
    } else if (d.type === 'tail-left' || d.type === 'tail-right') {
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (d.type === 'tail-left') pose.tailSwayL = clamp(d.startSway + dx * 0.65, -75, 75);
      else pose.tailSwayR = clamp(d.startSway + dx * 0.65, -75, 75);
      if (Math.abs(dy) > 12) {
        const nextP = clamp(d.startProgress - dy / 190, 0, 1);
        setState((prev) => ({ ...prev, progress: nextP }));
      }
      forceRender();
    } else if (d.type === 'loop-left' || d.type === 'loop-right') {
      const dx = (e.clientX - d.startX) * d.side;
      const dy = e.clientY - d.startY;
      const ns = clamp(d.startScale + dx / 180, 0.72, 1.35);
      const nd = clamp(d.startDroop + dy * 0.45, -32, 42);
      if (d.type === 'loop-left') { pose.loopScaleL = ns; pose.loopDroopL = nd; }
      else { pose.loopScaleR = ns; pose.loopDroopR = nd; }
      forceRender();
    } else if (d.type === 'knot') {
      const dy = e.clientY - d.startY;
      pose.knotOffsetY = clamp(d.startOffset + dy * 0.35, -24, 24);
      const nt = Math.round(clamp(d.startTension - dy * 0.25, 65, 130));
      setState((prev) => ({ ...prev, tension: nt }));
    }
  };

  const handleSvgDoubleClick = (e) => {
    if (e.target.closest('.draggable-knot')) {
      commitState((prev) => {
        const nextTension = prev.tension > 105 ? 80 : 120;
        showToast(nextTension > 105 ? 'Knot cinched tight!' : 'Knot loosened');
        return { ...prev, tension: nextTension };
      });
      playChime();
      burstSparkles(18, false);
    }
  };

  const handlePrintUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
      showToast('Please choose an image under 2.5 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      commitState((prev) => ({
        ...prev,
        customPrintUrl: dataUrl,
        customPrintName: file.name,
        pattern: 'custom',
      }));
      showToast(`Uploaded print: ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const addPutOn = (catalogItem) => {
    const newItem = {
      id: `puton-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: catalogItem.id,
      glyph: catalogItem.glyph,
      label: catalogItem.label,
      x: 300 + (Math.random() - 0.5) * 140,
      y: 190 + (Math.random() - 0.5) * 90,
      scale: 1,
      rotation: Math.round((Math.random() - 0.5) * 28),
    };
    commitState((prev) => ({ ...prev, putOns: [...prev.putOns, newItem] }));
    setSelectedPutOnId(newItem.id);
    playRustle(0.04);
    showToast(`Added ${catalogItem.label}`);
  };

  const updateSelectedPutOn = (patch) => {
    if (!selectedPutOnId) return;
    setState((prev) => ({
      ...prev,
      putOns: prev.putOns.map((p) => (p.id === selectedPutOnId ? { ...p, ...patch } : p)),
    }));
  };

  const removePutOn = (id) => {
    commitState((prev) => ({ ...prev, putOns: prev.putOns.filter((p) => p.id !== id) }));
    if (selectedPutOnId === id) setSelectedPutOnId(null);
  };

  const exportSVGString = () => {
    const svg = svgRef.current;
    if (!svg) return '';
    const clone = svg.cloneNode(true);
    clone.querySelector('#guide-layer')?.remove();
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    return new XMLSerializer().serializeToString(clone);
  };

  const exportPNG = () => {
    const str = exportSVGString();
    if (!str) return;
    const blob = new Blob([str], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 1200;
      c.height = 920;
      c.getContext('2d').drawImage(img, 0, 0, 1200, 920);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.download = `bow-studio-${Date.now()}.png`;
      a.href = c.toDataURL('image/png');
      a.click();
      showToast('Downloaded PNG!');
    };
    img.src = url;
  };

  const exportSVG = () => {
    const str = exportSVGString();
    if (!str) return;
    const blob = new Blob([str], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.download = `bow-studio-${Date.now()}.svg`;
    a.href = url;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded SVG!');
  };

  const saveDesign = () => {
    const svgSnapshot = exportSVGString();
    const { customPrintUrl, ...persistableState } = state;
    const entry = {
      label: state.silhouette[0].toUpperCase() + state.silhouette.slice(1),
      state: persistableState,
      svg: svgSnapshot,
    };
    const next = [entry, ...savedList].slice(0, 12);
    setSavedList(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      showToast(customPrintUrl ? 'Saved (custom print stays in session)' : 'Saved to gallery!');
    } catch {
      showToast('Gallery full — removed oldest item');
    }
  };

  const [gb0, gb1, gb2] = computeGradStops(state.color, state.finish);
  const [gs0, gs1, gs2] = computeGradStops(state.secondaryColor, state.finish);
  const [gk0, gk1, gk2] = computeGradStops(state.knotColor, state.finish);

  const rawT = clamp(state.progress, 0, 1);
  const t = easeInOutCubic(rawT);
  const w = state.ribbonWidth;
  const sizeScale = state.loopSize / 100;
  const tensionScale = state.tension / 100;
  const pose = poseRef.current;
  const cx = 300;
  const cy = 192 + pose.knotOffsetY * 0.4;

  const patternUrl =
    state.pattern === 'custom' && state.customPrintUrl
      ? 'url(#pat-custom)'
      : {
          dots: 'url(#pat-dots)',
          stripes: 'url(#pat-stripes)',
          gingham: 'url(#pat-gingham)',
          floral: 'url(#pat-floral)',
          hearts: 'url(#pat-hearts)',
          stars: 'url(#pat-stars)',
        }[state.pattern] || null;

  const finishOverlay =
    state.finish === 'grosgrain'
      ? 'url(#pat-grosgrain)'
      : state.finish === 'metallic'
      ? 'url(#pat-metallic)'
      : state.finish === 'glitter'
      ? 'url(#pat-glitter)'
      : state.finish === 'lace'
      ? 'url(#pat-lace)'
      : null;

  const renderRibbonPath = (d, opts = {}) => {
    const {
      fill = state.pattern === 'ombre' ? 'url(#grad-ombre)' : 'url(#grad-base)',
      isInner = false,
      opacity = state.finish === 'organza' ? 0.66 : 1,
      className = '',
      dataRole,
      key,
    } = opts;

    const strokeAttr =
      state.edgeTrim === 'goldPiping' || state.pattern === 'goldTrim'
        ? { stroke: 'url(#grad-gold)', strokeWidth: 2.8, strokeLinejoin: 'round' }
        : state.edgeTrim === 'contrastStitch'
        ? { stroke: state.pipingColor, strokeWidth: 1.5, strokeDasharray: '5 4' }
        : state.edgeTrim === 'scallopedLace' || state.finish === 'lace'
        ? { stroke: 'rgba(255,255,255,0.75)', strokeWidth: 2, strokeDasharray: '4 3' }
        : state.edgeTrim === 'glitterEdge'
        ? { stroke: '#f7e7b4', strokeWidth: 2.2 }
        : { stroke: 'rgba(0,0,0,0.08)', strokeWidth: 0.8 };

    const showPattern = !isInner && patternUrl;
    const printOp = clamp(state.printOpacity / 100, 0.1, 1);

    return (
      <g key={key} className={className} data-role={dataRole} opacity={opacity}>
        <path d={d} fill={fill} {...strokeAttr} />
        {showPattern && (
          <path
            d={d}
            fill={patternUrl}
            opacity={state.pattern === 'custom' ? printOp : 1}
            pointerEvents="none"
          />
        )}
        {!isInner && finishOverlay && <path d={d} fill={finishOverlay} pointerEvents="none" />}
        <path d={d} fill={isInner ? 'url(#grad-inner)' : 'url(#grad-sheen)'} pointerEvents="none" />
      </g>
    );
  };

  // Smooth crossfade morph: untied ribbon pinches inward & fades out (0.0 -> 0.46)
  // while loops blossom smoothly from the center knot (0.14 -> 0.56)
  const ribbonT = clamp(rawT / 0.46, 0, 1);
  const bandOpacity = Math.pow(1 - ribbonT, 1.85);
  const halfH = w * lerp(0.5, 0.34, ribbonT);
  const leftX = lerp(34, 246, easeInOutCubic(ribbonT));
  const rightX = lerp(566, 354, easeInOutCubic(ribbonT));
  const waveAmp = lerp(18, 2, ribbonT);
  const centerPinch = lerp(0, 0.45, ribbonT);
  const topMidY = 206 - waveAmp + halfH * centerPinch;
  const botMidY = 206 + waveAmp - halfH * centerPinch;
  const flatPath = `
    M ${leftX.toFixed(1)},${(206 - halfH + waveAmp * 0.5).toFixed(1)}
    C ${lerp(165, 272, ribbonT).toFixed(1)},${(206 - halfH - waveAmp).toFixed(1)} ${lerp(245, 290, ribbonT).toFixed(1)},${topMidY.toFixed(1)} 300,${topMidY.toFixed(1)}
    C ${lerp(355, 310, ribbonT).toFixed(1)},${topMidY.toFixed(1)} ${lerp(435, 328, ribbonT).toFixed(1)},${(206 - halfH - waveAmp).toFixed(1)} ${rightX.toFixed(1)},${(206 - halfH + waveAmp * 0.5).toFixed(1)}
    L ${rightX.toFixed(1)},${(206 + halfH - waveAmp * 0.5).toFixed(1)}
    C ${lerp(435, 328, ribbonT).toFixed(1)},${(206 + halfH + waveAmp).toFixed(1)} ${lerp(355, 310, ribbonT).toFixed(1)},${botMidY.toFixed(1)} 300,${botMidY.toFixed(1)}
    C ${lerp(245, 290, ribbonT).toFixed(1)},${botMidY.toFixed(1)} ${lerp(165, 272, ribbonT).toFixed(1)},${(206 + halfH + waveAmp).toFixed(1)} ${leftX.toFixed(1)},${(206 + halfH - waveAmp * 0.5).toFixed(1)}
    Z
  `;

  const knotOpacity = easeInOutCubic(clamp((rawT - 0.28) / 0.37, 0, 1));
  const knotScale = lerp(0.55, 1, t) * (1.25 - tensionScale * 0.25);
  const kw = Math.max(34, w * 1.15);
  const kh = Math.max(38, w * 1.24);
  const kRx = 14;
  const kx = -kw / 2;
  const ky = -kh / 2;
  const knotD =
    state.knotStyle === 'twisted'
      ? `M ${kx},${ky + 4} Q 0,${ky - 10} ${kx + kw},${ky + 4} C ${kx + kw + 4},0 ${kx + kw + 4},${kh * 0.45} ${kx + kw},${ky + kh - 4} Q 0,${ky + kh + 10} ${kx},${ky + kh - 4} C ${kx - 4},${kh * 0.45} ${kx - 4},0 ${kx},${ky + 4} Z`
      : `M ${kx + kRx},${ky} L ${kx + kw - kRx},${ky} Q ${kx + kw + 2},${ky} ${kx + kw + 2},${ky + kRx} L ${kx + kw + 2},${ky + kh - kRx} Q ${kx + kw + 2},${ky + kh} ${kx + kw - kRx},${ky + kh} L ${kx + kRx},${ky + kh} Q ${kx - 2},${ky + kh} ${kx - 2},${ky + kh - kRx} L ${kx - 2},${ky + kRx} Q ${kx - 2},${ky} ${kx + kRx},${ky} Z`;

  const pct = Math.round(state.progress * 100);
  const statusLabel =
    state.progress >= 0.85
      ? 'Crisply Tied'
      : state.progress <= 0.15
      ? 'Untied Ribbon'
      : state.progress > 0.5
      ? 'Loosening...'
      : 'Forming Loops...';
  const statusColor = state.progress >= 0.85 ? '#5b8a72' : state.progress <= 0.15 ? '#c07a5a' : '#d4a349';

  const selectedPutOn = state.putOns.find((p) => p.id === selectedPutOnId) || null;
  const customTileSize = Math.round(lerp(130, 38, (state.printScale - 50) / 150));

  return (
    <div className="bow-studio-root">
      <style>{STUDIO_STYLES}</style>
      <div className="app-shell">
        <main className="stage-column">
          <header className="topbar">
            <div className="brand">
              <h1>Bow Studio</h1>
              <span>Ribbon Atelier</span>
            </div>
            <div className="top-actions">
              <div className="mode-switcher" role="tablist">
                <button
                  className={`mode-btn ${mode === 'free' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('free');
                    setGuidedStep(0);
                  }}
                >
                  Free Play
                </button>
                <button
                  className={`mode-btn ${mode === 'guided' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('guided');
                    setGuidedStep(0);
                    animateProgress(0.02);
                  }}
                >
                  Guided Tie
                </button>
              </div>
              <button className="btn btn-sm" onClick={undo} disabled={!history.length} title="Undo">
                Undo
              </button>
              <button className="btn btn-sm" onClick={redo} disabled={!future.length} title="Redo">
                Redo
              </button>
              <button
                className="btn btn-sm"
                onClick={() => {
                  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
                  commitState((prev) => ({
                    ...prev,
                    silhouette: pick(['classic', 'double', 'fluffy', 'butterfly', 'tuxedo', 'cheer', 'origami']),
                    color: pick(PRESETS).hex,
                    secondaryColor: pick(PRESETS).hex,
                    knotColor: pick(PRESETS).hex,
                    finish: pick(['satin', 'velvet', 'organza', 'grosgrain', 'metallic', 'glitter', 'lace']),
                    pattern: pick(['solid', 'dots', 'stripes', 'gingham', 'floral', 'hearts', 'stars', 'ombre', 'goldTrim']),
                    loopShape: pick(['teardrop', 'puff', 'pointed', 'pleated', 'square']),
                    tailStyle: pick(['swallowtail', 'straight', 'angled', 'flowing', 'curly', 'scalloped']),
                    knotStyle: pick(['wrapped', 'twisted', 'pearl', 'heart', 'brooch', 'rose', 'buckle', 'star', 'monogram']),
                    progress: 1,
                  }));
                  burstSparkles(16, false);
                  showToast('Randomized a new bow!');
                }}
              >
                Randomize
              </button>
              <button
                className="btn btn-sm"
                onClick={() => {
                  commitState(DEFAULT_STATE);
                  poseRef.current = { tailSwayL: 0, tailVelL: 0, tailSwayR: 0, tailVelR: 0, loopScaleL: 1, loopDroopL: 0, loopScaleR: 1, loopDroopR: 0, knotOffsetY: 0 };
                  setSelectedPutOnId(null);
                  showToast('Reset to default');
                }}
              >
                Reset
              </button>
            </div>
          </header>

          <section
            className="canvas-card"
            ref={canvasCardRef}
            onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
          >
            <canvas className="particle-canvas" ref={particleCanvasRef} />

            <div className="hud-top-left">
              <div className="stage-badge">
                <span className="stage-dot" style={{ background: statusColor }} />
                <span>{statusLabel}</span>
              </div>
              {state.customPrintUrl && (
                <div className="stage-badge">Custom Print Active</div>
              )}
            </div>

            <div className="hud-top-right">
              <button
                className={`hud-icon-btn ${breezeEnabled ? 'active' : ''}`}
                onClick={() => setBreezeEnabled((v) => !v)}
                title="Toggle Gentle Breeze physics"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
                </svg>
              </button>
              <button
                className={`hud-icon-btn ${soundEnabled ? 'active' : ''}`}
                onClick={() => setSoundEnabled((v) => !v)}
                title="Toggle Sound Effects"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  {soundEnabled ? (
                    <>
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                    </>
                  ) : (
                    <>
                      <line x1="23" y1="9" x2="17" y2="15" />
                      <line x1="17" y1="9" x2="23" y2="15" />
                    </>
                  )}
                </svg>
              </button>
              <button
                className="hud-icon-btn"
                onClick={() => {
                  poseRef.current = { tailSwayL: 0, tailVelL: 0, tailSwayR: 0, tailVelR: 0, loopScaleL: 1, loopDroopL: 0, loopScaleR: 1, loopDroopR: 0, knotOffsetY: 0 };
                  setTilt({ rx: 0, ry: 0 });
                  forceRender();
                  showToast('Pose reset');
                }}
                title="Reset Interactive Pose"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </button>
            </div>

            <div
              className="bow-svg-wrap"
              style={{ transform: `rotateY(${tilt.ry}deg) rotateX(${tilt.rx}deg)` }}
            >
              <svg
                ref={svgRef}
                className="bow-svg"
                viewBox="0 0 600 460"
                onPointerDown={handleSvgPointerDown}
                onPointerMove={handleSvgPointerMove}
                onPointerUp={() => { dragRef.current = null; }}
                onPointerCancel={() => { dragRef.current = null; }}
                onDoubleClick={handleSvgDoubleClick}
              >
                <defs>
                  <filter id="shadow-soft" x="-25%" y="-25%" width="150%" height="160%">
                    <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#2b2420" floodOpacity="0.16" />
                  </filter>
                  <filter id="shadow-knot" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#2b2420" floodOpacity="0.22" />
                  </filter>
                  <filter id="shadow-floor" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="10" />
                  </filter>

                  <linearGradient id="grad-base" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={gb0} />
                    <stop offset="50%" stopColor={gb1} />
                    <stop offset="100%" stopColor={gb2} />
                  </linearGradient>
                  <linearGradient id="grad-secondary" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={gs0} />
                    <stop offset="50%" stopColor={gs1} />
                    <stop offset="100%" stopColor={gs2} />
                  </linearGradient>
                  <linearGradient id="grad-knot" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={gk0} />
                    <stop offset="50%" stopColor={gk1} />
                    <stop offset="100%" stopColor={gk2} />
                  </linearGradient>
                  <linearGradient id="grad-ombre" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={state.color} />
                    <stop offset="100%" stopColor={state.secondaryColor} />
                  </linearGradient>
                  <linearGradient id="grad-sheen" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.38" />
                    <stop offset="35%" stopColor="#ffffff" stopOpacity="0.06" />
                    <stop offset="70%" stopColor="#000000" stopOpacity="0.06" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0.24" />
                  </linearGradient>
                  <linearGradient id="grad-inner" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#000000" stopOpacity="0.36" />
                    <stop offset="55%" stopColor="#000000" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0.30" />
                  </linearGradient>
                  <linearGradient id="grad-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f7e7b4" />
                    <stop offset="45%" stopColor="#d4af37" />
                    <stop offset="100%" stopColor="#9d7a1b" />
                  </linearGradient>
                  <radialGradient id="grad-pearl" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="55%" stopColor="#f3eee6" />
                    <stop offset="100%" stopColor="#cbbda9" />
                  </radialGradient>

                  <pattern id="pat-dots" width="20" height="20" patternUnits="userSpaceOnUse">
                    <circle cx="5" cy="5" r="2.2" fill="rgba(255,255,255,0.55)" />
                    <circle cx="15" cy="15" r="2.2" fill="rgba(255,255,255,0.55)" />
                  </pattern>
                  <pattern id="pat-stripes" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
                    <rect x="0" y="0" width="3" height="12" fill="rgba(255,255,255,0.34)" />
                  </pattern>
                  <pattern id="pat-gingham" width="18" height="18" patternUnits="userSpaceOnUse">
                    <rect x="0" y="0" width="9" height="18" fill="rgba(255,255,255,0.28)" />
                    <rect x="0" y="0" width="18" height="9" fill="rgba(255,255,255,0.28)" />
                  </pattern>
                  <pattern id="pat-grosgrain" width="6" height="4" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="2" x2="6" y2="2" stroke="rgba(0,0,0,0.12)" strokeWidth="1.2" />
                  </pattern>
                  <pattern id="pat-metallic" width="16" height="16" patternUnits="userSpaceOnUse">
                    <circle cx="3" cy="4" r="1.1" fill="rgba(255,255,255,0.75)" />
                    <circle cx="11" cy="2" r="0.8" fill="rgba(255,244,196,0.85)" />
                    <circle cx="8" cy="10" r="1.3" fill="rgba(255,255,255,0.6)" />
                  </pattern>
                  <pattern id="pat-glitter" width="14" height="14" patternUnits="userSpaceOnUse">
                    <circle cx="4" cy="4" r="1.4" fill="rgba(255,255,255,0.9)" />
                    <circle cx="11" cy="9" r="1.1" fill="rgba(255,240,180,0.85)" />
                    <circle cx="7" cy="12" r="0.8" fill="rgba(255,255,255,0.7)" />
                  </pattern>
                  <pattern id="pat-lace" width="16" height="16" patternUnits="userSpaceOnUse">
                    <circle cx="8" cy="8" r="5" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeDasharray="2 2" />
                  </pattern>
                  <pattern id="pat-floral" width="28" height="28" patternUnits="userSpaceOnUse">
                    <circle cx="8" cy="8" r="2.2" fill="rgba(255,255,255,0.55)" />
                    <circle cx="11" cy="11" r="1.8" fill="rgba(255,255,255,0.45)" />
                    <circle cx="5" cy="11" r="1.8" fill="rgba(255,255,255,0.45)" />
                    <circle cx="8" cy="10.5" r="1.4" fill="rgba(255,230,140,0.75)" />
                  </pattern>
                  <pattern id="pat-hearts" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path d="M12 16 C12 16 7 12.5 7 9.5 C7 7.8 8.3 6.5 9.8 6.5 C10.8 6.5 11.6 7.1 12 7.8 C12.4 7.1 13.2 6.5 14.2 6.5 C15.7 6.5 17 7.8 17 9.5 C17 12.5 12 16 12 16 Z" fill="rgba(255,255,255,0.48)" />
                  </pattern>
                  <pattern id="pat-stars" width="24" height="24" patternUnits="userSpaceOnUse">
                    <polygon points="12,5 13.5,9.5 18,9.5 14.3,12.2 15.7,16.7 12,14 8.3,16.7 9.7,12.2 6,9.5 10.5,9.5" fill="rgba(255,255,255,0.5)" />
                  </pattern>
                  {state.customPrintUrl && (
                    <pattern
                      id="pat-custom"
                      width={customTileSize}
                      height={customTileSize}
                      patternUnits="userSpaceOnUse"
                      patternTransform={`rotate(${state.printAngle})`}
                    >
                      <image
                        href={state.customPrintUrl}
                        x="0"
                        y="0"
                        width={customTileSize}
                        height={customTileSize}
                        preserveAspectRatio="xMidYMid slice"
                      />
                    </pattern>
                  )}
                </defs>

                <ellipse
                  cx="300"
                  cy={lerp(255, 290, t)}
                  rx={lerp(195, 165 * sizeScale, t)}
                  ry={lerp(20, 36, t)}
                  fill="rgba(43,36,32,0.08)"
                  opacity={lerp(0.55, 1, t)}
                  filter="url(#shadow-floor)"
                />

                <g id="bow-layer">
                  {bandOpacity > 0.01 && renderRibbonPath(flatPath, { opacity: bandOpacity, key: 'flat-band' })}

                  <g filter="url(#shadow-soft)" opacity={lerp(0.58, 1, clamp(rawT / 0.5, 0, 1))}>
                    {renderRibbonPath(buildTailPath(-1, t, w, state.tailLen, state.tailStyle, pose.tailSwayL, pose.knotOffsetY), {
                      className: 'draggable-tail',
                      dataRole: 'tail-left',
                      key: 'tail-l',
                    })}
                    {renderRibbonPath(buildTailPath(1, t, w, state.tailLen, state.tailStyle, pose.tailSwayR, pose.knotOffsetY), {
                      className: 'draggable-tail',
                      dataRole: 'tail-right',
                      key: 'tail-r',
                    })}
                  </g>

                  {rawT > 0.14 && (() => {
                    const loopBlend = easeInOutCubic(clamp((rawT - 0.14) / 0.42, 0, 1));
                    const baseOp = loopBlend * (state.finish === 'organza' ? 0.66 : 1);
                    const loopGroupScale = lerp(0.45, 1, loopBlend);
                    return (
                      <g
                        filter="url(#shadow-soft)"
                        transform={`translate(${cx}, ${cy}) scale(${loopGroupScale}) translate(${-cx}, ${-cy})`}
                      >
                        {state.silhouette === 'fluffy' &&
                          [-1, 1].map((side) => {
                            const s = side === -1 ? pose.loopScaleL : pose.loopScaleR;
                            return [28, -24].map((ang, idx) => {
                              const l = buildLoopPaths(side, t, sizeScale * 1.12 * s, idx === 0 ? 12 : -8, ang, 0, state, pose.knotOffsetY);
                              return (
                                <g key={`fluffy-${side}-${idx}`}>
                                  {renderRibbonPath(l.inner, { isInner: true, opacity: baseOp * 0.85 })}
                                  {renderRibbonPath(l.outer, { fill: idx === 0 ? 'url(#grad-secondary)' : 'url(#grad-base)', opacity: baseOp })}
                                </g>
                              );
                            });
                          })}

                        {(state.silhouette === 'double' || state.silhouette === 'butterfly') &&
                          [-1, 1].map((side) => {
                            const s = side === -1 ? pose.loopScaleL : pose.loopScaleR;
                            const d = side === -1 ? pose.loopDroopL : pose.loopDroopR;
                            const bl = buildLoopPaths(side, t, sizeScale * 1.14 * s, 14, 16, d * 0.7, state, pose.knotOffsetY);
                            return (
                              <g key={`back-${side}`}>
                                {renderRibbonPath(bl.inner, { isInner: true, opacity: baseOp * 0.85 })}
                                {renderRibbonPath(bl.outer, { fill: 'url(#grad-secondary)', opacity: baseOp })}
                              </g>
                            );
                          })}

                        {[-1, 1].map((side) => {
                          const role = side === -1 ? 'loop-left' : 'loop-right';
                          const s = side === -1 ? pose.loopScaleL : pose.loopScaleR;
                          const d = side === -1 ? pose.loopDroopL : pose.loopDroopR;
                          const ml = buildLoopPaths(side, t, sizeScale * s, 0, 0, d, state, pose.knotOffsetY);
                          return (
                            <g key={role} className="draggable-loop" data-role={role}>
                              {renderRibbonPath(ml.inner, { isInner: true, opacity: baseOp * 0.9 })}
                              {renderRibbonPath(ml.outer, { opacity: baseOp })}
                              <path
                                d={ml.creases}
                                fill="none"
                                stroke="rgba(0,0,0,0.18)"
                                strokeWidth="1.4"
                                strokeLinecap="round"
                                opacity={baseOp * t}
                                pointerEvents="none"
                              />
                            </g>
                          );
                        })}
                      </g>
                    );
                  })()}

                  {knotOpacity > 0.02 && (
                    <g
                      className="draggable-knot"
                      data-role="knot"
                      transform={`translate(${cx}, ${cy + lerp(28, 0, t)}) scale(${knotScale})`}
                      opacity={knotOpacity}
                      filter="url(#shadow-knot)"
                    >
                      {renderRibbonPath(knotD, { fill: 'url(#grad-knot)', opacity: 1 })}
                      {state.knotStyle === 'twisted' ? (
                        <path
                          d={`M ${kx + 2},${ky + kh * 0.25} Q 0,${ky + kh * 0.65} ${kx + kw - 2},${ky + kh * 0.78}`}
                          fill="none"
                          stroke="rgba(0,0,0,0.22)"
                          strokeWidth="2"
                        />
                      ) : (
                        <>
                          <path d={`M ${kx + 4},${ky + kh * 0.32} Q 0,${ky + kh * 0.4} ${kx + kw - 4},${ky + kh * 0.32}`} fill="none" stroke="rgba(0,0,0,0.16)" strokeWidth="1.2" />
                          <path d={`M ${kx + 4},${ky + kh * 0.68} Q 0,${ky + kh * 0.6} ${kx + kw - 4},${ky + kh * 0.68}`} fill="none" stroke="rgba(0,0,0,0.16)" strokeWidth="1.2" />
                        </>
                      )}

                      {state.knotStyle === 'pearl' && (
                        <>
                          <circle cx="0" cy="0" r="18" fill="url(#grad-gold)" opacity="0.92" />
                          <circle cx="0" cy="0" r="14" fill="url(#grad-pearl)" />
                          <circle cx="-11" cy="-9" r="5" fill="url(#grad-pearl)" />
                          <circle cx="11" cy="-9" r="5" fill="url(#grad-pearl)" />
                          <circle cx="-11" cy="9" r="5" fill="url(#grad-pearl)" />
                          <circle cx="11" cy="9" r="5" fill="url(#grad-pearl)" />
                        </>
                      )}
                      {state.knotStyle === 'heart' && (
                        <path
                          transform="translate(0, 2)"
                          d="M 0,14 C -2,12 -18,2 -18,-9 C -18,-17 -10,-21 -3,-16 C -1.5,-15 -0.5,-13.5 0,-12 C 0.5,-13.5 1.5,-15 3,-16 C 10,-21 18,-17 18,-9 C 18,2 2,12 0,14 Z"
                          fill="url(#grad-gold)"
                          stroke="#8c6b15"
                          strokeWidth="1"
                        />
                      )}
                      {state.knotStyle === 'brooch' && (
                        <>
                          <ellipse cx="0" cy="0" rx="19" ry="23" fill="url(#grad-gold)" stroke="#8c6b15" strokeWidth="1.2" />
                          <ellipse cx="0" cy="0" rx="13" ry="17" fill="#fdf8ef" stroke="rgba(0,0,0,0.1)" />
                          <ellipse cx="0" cy="0" rx="8" ry="11" fill="url(#grad-base)" opacity="0.85" />
                        </>
                      )}
                      {state.knotStyle === 'rose' && (
                        <>
                          <circle cx="0" cy="0" r="15" fill={shadeHex(state.color, -18)} />
                          <path d="M -8,0 C -8,-9 8,-9 8,0 C 8,7 -5,7 -5,0 C -5,-4 3,-4 3,0" fill="none" stroke={shadeHex(state.color, 25)} strokeWidth="3" strokeLinecap="round" />
                        </>
                      )}
                      {state.knotStyle === 'buckle' && (
                        <>
                          <rect x="-19" y="-17" width="38" height="34" rx="10" fill="none" stroke="url(#grad-gold)" strokeWidth="6" />
                          <line x1="-18" y1="0" x2="18" y2="0" stroke="url(#grad-gold)" strokeWidth="3.5" />
                        </>
                      )}
                      {state.knotStyle === 'star' && (
                        <polygon points="0,-18 5,-6 18,-5 8,4 11,17 0,10 -11,17 -8,4 -18,-5 -5,-6" fill="url(#grad-gold)" stroke="#8c6b15" strokeWidth="1" />
                      )}
                      {state.knotStyle === 'monogram' && (
                        <>
                          <circle cx="0" cy="0" r="19" fill="#fdf9f2" stroke="url(#grad-gold)" strokeWidth="2.5" />
                          <text x="0" y="6" textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="16" fontWeight="700" fill="#2b2420">
                            {(state.monogram || 'B').slice(0, 3).toUpperCase()}
                          </text>
                        </>
                      )}
                    </g>
                  )}

                  {/* Draggable Cute Put-Ons */}
                  {state.putOns.map((item) => {
                    const isSel = item.id === selectedPutOnId;
                    return (
                      <g
                        key={item.id}
                        className="draggable-puton"
                        data-puton-id={item.id}
                        transform={`translate(${item.x}, ${item.y}) rotate(${item.rotation}) scale(${item.scale})`}
                        filter="url(#shadow-knot)"
                      >
                        {isSel && (
                          <circle r="24" fill="rgba(140,90,79,0.08)" stroke="#8c5a4f" strokeWidth="1.5" strokeDasharray="4 3" />
                        )}
                        <text textAnchor="middle" dominantBaseline="central" fontSize="28">
                          {item.glyph}
                        </text>
                      </g>
                    );
                  })}
                </g>

                <g id="guide-layer">
                  {mode === 'guided' && guidedStep < GUIDED_STEPS.length && (() => {
                    const st = GUIDED_STEPS[guidedStep];
                    return (
                      <g className="guide-handle" transform={`translate(${st.x}, ${st.y})`}>
                        <circle className="guide-handle-ring" r="22" fill="none" stroke="#8c5a4f" strokeWidth="3" />
                        <circle r="16" fill="#8c5a4f" stroke="#ffffff" strokeWidth="2.5" />
                        <text y="34" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="11" fontWeight="600" fill="#2b2420">
                          {st.label}
                        </text>
                      </g>
                    );
                  })()}
                </g>
              </svg>
            </div>

            {mode === 'free' ? (
              <div className="drag-hint">
                Drag <strong>loops</strong> to reshape • Drag <strong>tails</strong> to sway/untie • Drag <strong>put-ons</strong> • Double-click <strong>knot</strong> to cinch
              </div>
            ) : (
              <div className="guided-banner">
                <div className="guided-steps-dots">
                  {GUIDED_STEPS.map((_, idx) => (
                    <span
                      key={idx}
                      className={`g-dot ${idx < guidedStep ? 'done' : idx === guidedStep ? 'active' : ''}`}
                    />
                  ))}
                </div>
                <div className="guided-text">
                  {guidedStep >= GUIDED_STEPS.length ? (
                    <><strong>Beautifully Tied!</strong> Your bow is complete.</>
                  ) : (
                    <><strong>Step {guidedStep + 1} of 4:</strong> {GUIDED_STEPS[guidedStep].desc}</>
                  )}
                </div>
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    setGuidedStep(0);
                    animateProgress(0.02);
                  }}
                >
                  Restart
                </button>
              </div>
            )}
          </section>

          <section className="tie-bar">
            <button
              className="btn btn-primary tie-toggle-btn"
              onClick={() => {
                const target = state.progress > 0.35 ? 0 : 1;
                playRustle(0.05);
                animateProgress(target, () => {
                  if (target === 1) {
                    playChime();
                    burstSparkles(20, false);
                  }
                });
              }}
            >
              {state.progress > 0.35 ? 'Pull to Untie' : 'Tie Bow'}
            </button>

            <div className="slider-wrap">
              <div className="slider-labels">
                <span>Untied Ribbon (0%)</span>
                <span className="progress-readout">{pct}%</span>
                <span>Tied Bow (100%)</span>
              </div>
              <input
                type="range"
                className="studio-slider"
                min="0"
                max="100"
                step="0.5"
                value={state.progress * 100}
                style={{ '--pct': `${pct}%` }}
                onChange={(e) => {
                  if (animFrameRef.current) {
                    cancelAnimationFrame(animFrameRef.current);
                    animFrameRef.current = null;
                  }
                  setState((prev) => ({ ...prev, progress: parseFloat(e.target.value) / 100 }));
                }}
              />
            </div>
          </section>
        </main>

        <aside className="sidebar">
          <div className="sidebar-header">
            <h2>Assemble Bow</h2>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Live Atelier</span>
          </div>

          <nav className="tab-bar" role="tablist">
            {[
              ['style', 'Style'],
              ['fabric', 'Fabric'],
              ['prints', 'Prints'],
              ['shape', 'Shape'],
              ['putons', 'Put-Ons'],
              ['save', 'Save'],
            ].map(([id, label]) => (
              <button
                key={id}
                className={`tab-btn ${activeTab === id ? 'active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="tab-content-scroll">
            {activeTab === 'style' && (
              <div className="tab-panel">
                <div className="control-group">
                  <div className="control-label">Curated Atelier Recipes</div>
                  <div className="chip-grid">
                    {RECIPES.map((r) => (
                      <button
                        key={r.name}
                        className="chip"
                        onClick={() => {
                          commitState((prev) => ({ ...prev, ...r, progress: 1 }));
                          burstSparkles(14, false);
                          showToast(`Applied ${r.name}`);
                        }}
                      >
                        {r.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label">Bow Silhouette</div>
                  <div className="chip-grid">
                    {[
                      ['classic', 'Classic Single'],
                      ['double', 'Double Layer'],
                      ['fluffy', 'Fluffy Multi-Loop'],
                      ['butterfly', 'Butterfly / Coquette'],
                      ['tuxedo', 'Tuxedo Tailored'],
                      ['cheer', 'Cheer Oversized'],
                      ['origami', 'Dior / Origami'],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        className={`chip ${state.silhouette === val ? 'active' : ''}`}
                        onClick={() => commitState((prev) => ({ ...prev, silhouette: val }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label">Quick Color Palette</div>
                  <div className="color-row">
                    {PRESETS.map((p) => (
                      <button
                        key={p.hex}
                        className={`swatch ${state.color.toLowerCase() === p.hex.toLowerCase() ? 'active' : ''}`}
                        style={{ backgroundColor: p.hex }}
                        title={p.name}
                        onClick={() => commitState((prev) => ({ ...prev, color: p.hex, knotColor: p.hex }))}
                      />
                    ))}
                    <label className="color-picker-wrap">
                      <input
                        type="color"
                        value={state.color}
                        onChange={(e) => commitState((prev) => ({ ...prev, color: e.target.value, knotColor: e.target.value }))}
                      />
                      Custom
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'fabric' && (
              <div className="tab-panel">
                <div className="control-group">
                  <div className="control-label">
                    <span>Ribbon Colors</span>
                    <span>{state.color.toUpperCase()}</span>
                  </div>
                  <div className="color-row">
                    <label className="color-picker-wrap">
                      <input type="color" value={state.color} onChange={(e) => commitState((p) => ({ ...p, color: e.target.value }))} />
                      Primary
                    </label>
                    <label className="color-picker-wrap">
                      <input type="color" value={state.secondaryColor} onChange={(e) => commitState((p) => ({ ...p, secondaryColor: e.target.value }))} />
                      Secondary
                    </label>
                    <label className="color-picker-wrap">
                      <input type="color" value={state.knotColor} onChange={(e) => commitState((p) => ({ ...p, knotColor: e.target.value }))} />
                      Knot
                    </label>
                    <label className="color-picker-wrap">
                      <input type="color" value={state.pipingColor} onChange={(e) => commitState((p) => ({ ...p, pipingColor: e.target.value }))} />
                      Trim
                    </label>
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label">Fabric Finish</div>
                  <div className="chip-grid">
                    {[
                      ['satin', 'Satin Sheen'],
                      ['velvet', 'Velvet Matte'],
                      ['organza', 'Sheer Organza'],
                      ['grosgrain', 'Grosgrain Rib'],
                      ['metallic', 'Metallic'],
                      ['glitter', 'Glitter'],
                      ['lace', 'Lace Trim'],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        className={`chip ${state.finish === val ? 'active' : ''}`}
                        onClick={() => commitState((p) => ({ ...p, finish: val }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label">Edge Trim &amp; Piping</div>
                  <div className="chip-grid">
                    {[
                      ['none', 'Clean Edge'],
                      ['goldPiping', 'Gold Piping'],
                      ['contrastStitch', 'Stitch Trim'],
                      ['scallopedLace', 'Lace Edge'],
                      ['glitterEdge', 'Glitter Rim'],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        className={`chip ${state.edgeTrim === val ? 'active' : ''}`}
                        onClick={() => commitState((p) => ({ ...p, edgeTrim: val }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'prints' && (
              <div className="tab-panel">
                <div className="control-group">
                  <div className="control-label">Upload Custom Print</div>
                  <label className="upload-dropzone">
                    <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Click to Upload Print (PNG, JPG, WebP, SVG)</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Tiled seamlessly across loops &amp; tails</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={handlePrintUpload} />
                  </label>

                  {state.customPrintUrl && (
                    <div className="upload-preview-row">
                      <img src={state.customPrintUrl} alt="Uploaded print preview" />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '0.76rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {state.customPrintName || 'Custom Print'}
                        </div>
                        <button
                          className="btn btn-sm"
                          style={{ marginTop: 4 }}
                          onClick={() => commitState((p) => ({ ...p, customPrintUrl: '', customPrintName: '', pattern: 'solid' }))}
                        >
                          Remove Print
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="control-group">
                  <div className="control-label">Built-In Prints &amp; Patterns</div>
                  <div className="chip-grid cols-3">
                    {[
                      ['solid', 'Solid'],
                      ['dots', 'Polka Dot'],
                      ['stripes', 'Pinstripe'],
                      ['gingham', 'Gingham'],
                      ['floral', 'Floral'],
                      ['hearts', 'Hearts'],
                      ['stars', 'Stars'],
                      ['ombre', 'Ombré'],
                      ['goldTrim', 'Gold Trim'],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        className={`chip ${state.pattern === val ? 'active' : ''}`}
                        onClick={() => commitState((p) => ({ ...p, pattern: val }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label"><span>Print Scale</span><span>{state.printScale}%</span></div>
                  <input type="range" className="studio-slider" min="50" max="200" value={state.printScale} style={{ '--pct': `${((state.printScale - 50) / 150) * 100}%` }} onChange={(e) => setState((p) => ({ ...p, printScale: Number(e.target.value) }))} />
                </div>
                <div className="control-group">
                  <div className="control-label"><span>Print Angle</span><span>{state.printAngle}°</span></div>
                  <input type="range" className="studio-slider" min="-180" max="180" value={state.printAngle} style={{ '--pct': `${((state.printAngle + 180) / 360) * 100}%` }} onChange={(e) => setState((p) => ({ ...p, printAngle: Number(e.target.value) }))} />
                </div>
                <div className="control-group">
                  <div className="control-label"><span>Print Opacity</span><span>{state.printOpacity}%</span></div>
                  <input type="range" className="studio-slider" min="15" max="100" value={state.printOpacity} style={{ '--pct': `${((state.printOpacity - 15) / 85) * 100}%` }} onChange={(e) => setState((p) => ({ ...p, printOpacity: Number(e.target.value) }))} />
                </div>
              </div>
            )}

            {activeTab === 'shape' && (
              <div className="tab-panel">
                <div className="control-group">
                  <div className="control-label">Loop Shape</div>
                  <div className="chip-grid">
                    {[
                      ['teardrop', 'Classic Teardrop'],
                      ['puff', 'Rounded Puff'],
                      ['pointed', 'Sharp Pointed'],
                      ['pleated', 'Pleated / Pinched'],
                      ['square', 'Wide Square'],
                    ].map(([val, label]) => (
                      <button key={val} className={`chip ${state.loopShape === val ? 'active' : ''}`} onClick={() => commitState((p) => ({ ...p, loopShape: val }))}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label">Tail Shape</div>
                  <div className="chip-grid">
                    {[
                      ['swallowtail', 'Swallowtail (V)'],
                      ['straight', 'Straight Cut'],
                      ['angled', 'Diagonal Cut'],
                      ['flowing', 'Long Streaming'],
                      ['curly', 'Curly / Wavy'],
                      ['scalloped', 'Scalloped'],
                    ].map(([val, label]) => (
                      <button key={val} className={`chip ${state.tailStyle === val ? 'active' : ''}`} onClick={() => commitState((p) => ({ ...p, tailStyle: val }))}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {[
                  ['ribbonWidth', 'Ribbon Width', 20, 66, 'px'],
                  ['loopSize', 'Loop Size', 65, 135, '%'],
                  ['tailLen', 'Tail Length', 55, 145, '%'],
                  ['puff', 'Puffiness / 3D Depth', 50, 140, '%'],
                  ['tension', 'Knot Tension', 65, 130, '%'],
                ].map(([key, label, min, max, unit]) => (
                  <div className="control-group" key={key}>
                    <div className="control-label"><span>{label}</span><span>{state[key]}{unit}</span></div>
                    <input
                      type="range"
                      className="studio-slider"
                      min={min}
                      max={max}
                      value={state[key]}
                      style={{ '--pct': `${((state[key] - min) / (max - min)) * 100}%` }}
                      onChange={(e) => setState((p) => ({ ...p, [key]: Number(e.target.value) }))}
                    />
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'putons' && (
              <div className="tab-panel">
                <div className="control-group">
                  <div className="control-label">Center Knot &amp; Charm</div>
                  <div className="chip-grid cols-3">
                    {[
                      ['wrapped', 'Wrapped'],
                      ['twisted', 'Twist Knot'],
                      ['pearl', 'Pearl Cluster'],
                      ['heart', 'Heart Gem'],
                      ['brooch', 'Vintage Brooch'],
                      ['rose', 'Tiny Rose'],
                      ['buckle', 'Gold Ring'],
                      ['star', 'Star Charm'],
                      ['monogram', 'Monogram'],
                    ].map(([val, label]) => (
                      <button key={val} className={`chip ${state.knotStyle === val ? 'active' : ''}`} onClick={() => commitState((p) => ({ ...p, knotStyle: val }))}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {state.knotStyle === 'monogram' && (
                  <div className="control-group">
                    <div className="control-label">Monogram Letters (1–3)</div>
                    <input
                      type="text"
                      className="text-input"
                      maxLength={3}
                      value={state.monogram}
                      onChange={(e) => setState((p) => ({ ...p, monogram: e.target.value.toUpperCase().slice(0, 3) }))}
                    />
                  </div>
                )}

                <div className="control-group">
                  <div className="control-label">Cute Put-Ons &amp; Stickers</div>
                  <div className="chip-grid cols-3">
                    {PUT_ON_CATALOG.map((item) => (
                      <button key={item.id} className="chip" onClick={() => addPutOn(item)}>
                        {item.glyph} {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedPutOn && (
                  <div className="control-group">
                    <div className="control-label">
                      <span>Selected: {selectedPutOn.glyph} {selectedPutOn.label}</span>
                      <button className="saved-del" onClick={() => removePutOn(selectedPutOn.id)}>Remove</button>
                    </div>
                    <div className="control-label"><span>Scale</span><span>{Math.round(selectedPutOn.scale * 100)}%</span></div>
                    <input type="range" className="studio-slider" min="0.5" max="2" step="0.05" value={selectedPutOn.scale} style={{ '--pct': `${((selectedPutOn.scale - 0.5) / 1.5) * 100}%` }} onChange={(e) => updateSelectedPutOn({ scale: Number(e.target.value) })} />
                    <div className="control-label"><span>Rotation</span><span>{selectedPutOn.rotation}°</span></div>
                    <input type="range" className="studio-slider" min="-180" max="180" value={selectedPutOn.rotation} style={{ '--pct': `${((selectedPutOn.rotation + 180) / 360) * 100}%` }} onChange={(e) => updateSelectedPutOn({ rotation: Number(e.target.value) })} />
                  </div>
                )}

                {state.putOns.length > 0 && (
                  <div className="control-group">
                    <div className="control-label">Placed Put-Ons ({state.putOns.length})</div>
                    {state.putOns.map((item) => (
                      <div key={item.id} className="puton-list-item" onClick={() => setSelectedPutOnId(item.id)} style={{ cursor: 'pointer' }}>
                        <span>{item.glyph} {item.label}</span>
                        <button className="saved-del" onClick={(e) => { e.stopPropagation(); removePutOn(item.id); }}>Delete</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'save' && (
              <div className="tab-panel">
                <div className="control-group">
                  <div className="control-label">Export Current Bow</div>
                  <div className="chip-grid">
                    <button className="btn btn-primary" onClick={exportPNG}>Download PNG</button>
                    <button className="btn" onClick={exportSVG}>Download SVG</button>
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label">Save to Local Gallery</div>
                  <button className="btn" style={{ width: '100%' }} onClick={saveDesign}>+ Save Current Design</button>
                </div>

                <div className="control-group">
                  <div className="control-label">
                    <span>Saved Designs</span>
                    <span>{savedList.length}</span>
                  </div>
                  {!savedList.length ? (
                    <div className="empty-state">No saved bows yet. Assemble one and click <strong>Save Current Design</strong>.</div>
                  ) : (
                    <div className="saved-grid">
                      {savedList.map((item, idx) => (
                        <div key={idx} className="saved-card">
                          <div
                            className="saved-thumb"
                            title="Click to load"
                            dangerouslySetInnerHTML={{ __html: item.svg }}
                            onClick={() => {
                              commitState((prev) => ({ ...prev, ...item.state }));
                              showToast('Loaded saved bow!');
                            }}
                          />
                          <div className="saved-meta">
                            <span>{item.label}</span>
                            <button
                              className="saved-del"
                              onClick={() => {
                                const next = savedList.filter((_, i) => i !== idx);
                                setSavedList(next);
                                localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
                                showToast('Removed saved bow');
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      <div className={`toast ${toastVisible ? 'show' : ''}`}>{toastMsg}</div>
    </div>
  );
}
