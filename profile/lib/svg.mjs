import crypto from 'node:crypto';
import { buildSubsetFontCss } from './font.mjs';

export function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

export function wrapText(text, maxChars) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

// 5x7 pixel font bitmaps (5 cols x 7 rows)
const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

export function textToPixelGrid(text, padX = 1, padY = 1) {
  const upper = String(text).toUpperCase();
  const rows = 7 + padY * 2;
  const glyphs = [...upper].map((ch) => PIXEL_FONT_5X7[ch] || PIXEL_FONT_5X7[' ']);
  const textCols = glyphs.length * 5 + Math.max(0, glyphs.length - 1);
  const cols = textCols + padX * 2;

  const grid = Array.from({ length: rows }, () => Array(cols).fill(false));
  let curX = padX;
  for (const glyph of glyphs) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] === '1') {
          grid[padY + r][curX + c] = true;
        }
      }
    }
    curX += 6;
  }
  return { grid, rows, cols };
}

/**
 * Shared 12s animation CSS: resting state is finished (0%-58% and 88%-100%),
 * clears at 62%-66%, pops back in at 74% with per-element animation-delay.
 */
export const BASE_ANIMATION_CSS = `
  .sq-pop {
    transform-box: fill-box;
    transform-origin: center;
    animation: sqPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  }
  @keyframes sqPop {
    0%, 58% { opacity: 1; transform: scale(1); }
    62%, 66% { opacity: 0; transform: scale(0.35); }
    73% { opacity: 1; transform: scale(1.1); }
    77%, 100% { opacity: 1; transform: scale(1); }
  }
  .sq-drop {
    transform-box: fill-box;
    transform-origin: center;
    animation: sqDrop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  }
  @keyframes sqDrop {
    0%, 58% { opacity: 1; transform: translateY(0); }
    62%, 66% { opacity: 0; transform: translateY(-18px); }
    74% { opacity: 1; transform: translateY(2px); }
    78%, 100% { opacity: 1; transform: translateY(0); }
  }
  .sq-flip {
    transform-box: fill-box;
    transform-origin: center;
    animation: sqFlip 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  }
  @keyframes sqFlip {
    0%, 58% { opacity: 1; transform: scaleX(1); }
    62%, 66% { opacity: 0; transform: scaleX(0.05); }
    74%, 100% { opacity: 1; transform: scaleX(1); }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation: none !important;
      transition: none !important;
    }
  }
`;

export async function buildCardShell({
  width,
  height,
  palette,
  textForFont,
  extraCss = '',
  body,
  ariaLabel,
  sampleBadge = false,
}) {
  const fullText = (textForFont || '') + (sampleBadge ? ' Sample data' : '');
  const fontCss = await buildSubsetFontCss(fullText);

  const badge = sampleBadge
    ? `<g transform="translate(${width - 116}, 14)">
         <rect x="0" y="0" width="98" height="22" rx="4" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
         <text x="49" y="15" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="700" fill="${palette.secondary}">Sample data</text>
       </g>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(ariaLabel)}">
  <style>
    ${fontCss}
    text { font-family: 'JetBrains Mono', monospace; }
    ${BASE_ANIMATION_CSS}
    ${extraCss}
  </style>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="12" fill="${palette.card}" stroke="${palette.border}" stroke-width="2"/>
  ${body}
  ${badge}
</svg>
`;
}

export function validateSvg(svg, filename = 'card.svg') {
  if (!svg.includes('<svg ') || !svg.trim().endsWith('</svg>')) {
    throw new Error(`${filename}: Missing <svg> root or closing </svg>`);
  }
  if (/<script[\s>]/i.test(svg)) {
    throw new Error(`${filename}: Contains forbidden <script> tag`);
  }
  if (/https?:\/\//i.test(svg.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, ''))) {
    throw new Error(`${filename}: Contains external URL reference`);
  }
  return true;
}
