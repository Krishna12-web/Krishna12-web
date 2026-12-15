import sharp from 'sharp';

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function lerpColor(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex([
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]);
}

/**
 * Build 7 accent shades from a 5-step square palette (index 0 = empty).
 */
export function buildSevenShades(squares, mode) {
  // squares: [empty, s1, s2, s3, s4]
  const [, s1, s2, s3, s4] = squares;
  if (mode === 'light') {
    // 0 = lightest highlight, 6 = darkest shadow (hair/glasses)
    return [
      s1,
      lerpColor(s1, s2, 0.5),
      s2,
      lerpColor(s2, s3, 0.5),
      s3,
      s4,
      lerpColor(s4, '#2A0305', 0.45),
    ];
  }
  // Dark mode: flipped so dark hair/shadows are dim & skin highlights are bright
  return [
    lerpColor(squares[0], s1, 0.45),
    s1,
    lerpColor(s1, s2, 0.5),
    s2,
    s3,
    lerpColor(s3, s4, 0.55),
    s4,
  ];
}

/**
 * Process avatar image into a 40x40 grid of shade indices (0 = empty, 1..7 = 7 shades).
 */
export async function processAvatarGrid(imagePath, gridSize = 40) {
  const img = sharp(imagePath);
  const meta = await img.metadata();
  const w = meta.width || 500;
  const h = meta.height || 500;

  // Crop centered on face (slightly right-of-center & upper-middle)
  const cropSize = Math.round(Math.min(w, h) * 0.62);
  const cx = Math.round(w * 0.57);
  const cy = Math.round(h * 0.41);
  const left = Math.max(0, Math.min(w - cropSize, cx - Math.round(cropSize / 2)));
  const top = Math.max(0, Math.min(h - cropSize, cy - Math.round(cropSize / 2)));

  const { data } = await sharp(imagePath)
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(gridSize, gridSize, { fit: 'cover' })
    .grayscale()
    .normalize()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const grid = [];
  const half = (gridSize - 1) / 2;

  for (let y = 0; y < gridSize; y++) {
    const row = [];
    for (let x = 0; x < gridSize; x++) {
      const lum = data[y * gridSize + x] / 255; // 0 = black, 1 = white
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      // Elliptical portrait mask so plain outer background becomes empty squares
      const dist = Math.sqrt(dx * dx * 1.15 + dy * dy * 0.95);
      if (dist > 0.98) {
        row.push(0); // empty square
        continue;
      }
      // Map luminance (0..1) into 7 shades (1..7)
      // In light mode: 1 = lightest, 7 = darkest.
      // In dark mode: we flip the shade index so dark stays dark and bright stays bright.
      const shadeIdx = Math.max(1, Math.min(7, Math.round((1 - lum) * 6) + 1));
      row.push(shadeIdx);
    }
    grid.push(row);
  }

  return grid;
}
