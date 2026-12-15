import * as si from 'simple-icons';

const SLUG_MAP = {
  python: 'siPython',
  numpy: 'siNumpy',
  pandas: 'siPandas',
  'scikit-learn': 'siScikitlearn',
  pytorch: 'siPytorch',
  xgboost: 'siXgboost',
  lightgbm: 'siLightgbm',
  catboost: 'siCatboost',
  'hugging face transformers': 'siHuggingface',
  huggingface: 'siHuggingface',
  opencv: 'siOpencv',
  'jupyter notebook': 'siJupyter',
  jupyter: 'siJupyter',
  'google colab': 'siGooglecolab',
  kaggle: 'siKaggle',
  fastapi: 'siFastapi',
  git: 'siGit',
  github: 'siGithub',
  linkedin: 'siLinkedin',
};

// Clean 24x24 line/path fallbacks for any icon not in simple-icons
const FALLBACK_ICONS = {
  linkedin: {
    type: 'stroke',
    paths: [
      'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z',
      'M2 9h4v12H2z',
    ],
    circles: [{ cx: 4, cy: 4, r: 2 }],
  },
  email: {
    type: 'stroke',
    paths: [
      'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
      'M22 6l-10 7L2 6',
    ],
  },
  repos: {
    type: 'stroke',
    paths: [
      'M4 19.5A2.5 2.5 0 0 1 6.5 17H20',
      'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z',
      'M8 7h8',
      'M8 11h6',
    ],
  },
  default: {
    type: 'stroke',
    paths: [
      'M12 2L2 7l10 5 10-5-10-5z',
      'M2 17l10 5 10-5',
      'M2 12l10 5 10-5',
    ],
  },
};

/**
 * Render an SVG <g> containing the icon scaled to `size` at `(x, y)`.
 */
export function renderIcon(name, { x, y, size, color }) {
  const key = name.toLowerCase().trim();
  const siKey = SLUG_MAP[key];
  const icon = siKey ? si[siKey] : null;
  const scale = size / 24;

  if (icon && icon.path) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${icon.path}" fill="${color}"/></g>`;
  }

  const fb = FALLBACK_ICONS[key] || FALLBACK_ICONS.default;
  const pathEls = (fb.paths || [])
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join('');
  const circleEls = (fb.circles || [])
    .map(
      (c) =>
        `<circle cx="${c.cx}" cy="${c.cy}" r="${c.r}" fill="none" stroke="${color}" stroke-width="2"/>`
    )
    .join('');

  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})">${pathEls}${circleEls}</g>`;
}
