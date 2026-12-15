import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FONT_DIR = path.resolve(
  __dirname,
  '../../node_modules/@fontsource/jetbrains-mono/files'
);

let font400Buf = null;
let font700Buf = null;
const subsetCache = new Map();

async function loadBaseFonts() {
  if (!font400Buf) {
    font400Buf = await fs.readFile(
      path.join(FONT_DIR, 'jetbrains-mono-latin-400-normal.woff2')
    );
  }
  if (!font700Buf) {
    font700Buf = await fs.readFile(
      path.join(FONT_DIR, 'jetbrains-mono-latin-700-normal.woff2')
    );
  }
}

/**
 * Subset JetBrains Mono (400 and 700) to only the characters used in `text`
 * and return CSS @font-face rules with base64 woff2 data URIs.
 */
export async function buildSubsetFontCss(text, weights = [400, 700]) {
  await loadBaseFonts();
  const uniqueChars = [...new Set((text || ' ') + ' ')].sort().join('');
  const rules = [];

  for (const weight of weights) {
    const cacheKey = `${weight}:${uniqueChars}`;
    let b64 = subsetCache.get(cacheKey);
    if (!b64) {
      const srcBuf = weight >= 700 ? font700Buf : font400Buf;
      const outBuf = await subsetFont(srcBuf, uniqueChars, {
        targetFormat: 'woff2',
      });
      b64 = Buffer.from(outBuf).toString('base64');
      subsetCache.set(cacheKey, b64);
    }
    rules.push(
      `@font-face { font-family: 'JetBrains Mono'; font-style: normal; font-weight: ${weight}; src: url('data:font/woff2;base64,${b64}') format('woff2'); }`
    );
  }

  return rules.join('\n');
}
