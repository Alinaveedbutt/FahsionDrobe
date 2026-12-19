// CIELAB perceptual color math, palette matching, and canvas photo cutout helpers

export const NAMED_COLORS = [
  { name: 'black', hex: '#121215', neutral: true },
  { name: 'charcoal', hex: '#34363D', neutral: true },
  { name: 'white', hex: '#F4F3EE', neutral: true },
  { name: 'cream', hex: '#EDE6D6', neutral: true },
  { name: 'grey', hex: '#8A8D96', neutral: true },
  { name: 'beige', hex: '#D6C6AD', neutral: true },
  { name: 'camel', hex: '#B98D5D', neutral: false },
  { name: 'brown', hex: '#5A3B28', neutral: false },
  { name: 'navy', hex: '#1B2845', neutral: true },
  { name: 'denim', hex: '#4C6E96', neutral: false },
  { name: 'baby blue', hex: '#9EC5E8', neutral: false },
  { name: 'forest green', hex: '#234B38', neutral: false },
  { name: 'olive', hex: '#5B6640', neutral: false },
  { name: 'sage', hex: '#94A995', neutral: false },
  { name: 'deep red', hex: '#7A1C24', neutral: false },
  { name: 'burgundy', hex: '#591625', neutral: false },
  { name: 'baby pink', hex: '#F2B8C6', neutral: false },
  { name: 'lavender', hex: '#B8A6D9', neutral: false },
  { name: 'butter yellow', hex: '#EDE08A', neutral: false },
  { name: 'silver', hex: '#C5CAD3', neutral: true },
  { name: 'gold', hex: '#D4AF37', neutral: false },
  { name: 'metallic', hex: '#B7B9C2', neutral: true }
];

export function hexToRgb(hex) {
  const clean = (hex || '#121215').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

export function rgbToLab({ r, g, b }) {
  let rn = r / 255;
  let gn = g / 255;
  let bn = b / 255;

  rn = rn > 0.04045 ? Math.pow((rn + 0.055) / 1.055, 2.4) : rn / 12.92;
  gn = gn > 0.04045 ? Math.pow((gn + 0.055) / 1.055, 2.4) : gn / 12.92;
  bn = bn > 0.04045 ? Math.pow((bn + 0.055) / 1.055, 2.4) : bn / 12.92;

  const x = (rn * 0.4124 + gn * 0.3576 + bn * 0.1805) / 0.95047;
  const y = (rn * 0.2126 + gn * 0.7152 + bn * 0.0722) / 1.00000;
  const z = (rn * 0.0193 + gn * 0.1192 + bn * 0.9505) / 1.08883;

  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz)
  };
}

export function hexToLab(hex) {
  return rgbToLab(hexToRgb(hex));
}

export function deltaE(hexA, hexB) {
  const labA = hexToLab(hexA);
  const labB = hexToLab(hexB);
  const dL = labA.L - labB.L;
  const da = labA.a - labB.a;
  const db = labA.b - labB.b;
  return Math.sqrt(dL * dL + da * da + db * db);
}

export function closestColorName(hex) {
  let best = NAMED_COLORS[0];
  let bestDist = Infinity;
  for (const c of NAMED_COLORS) {
    const d = deltaE(hex, c.hex);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

export function isNeutralColor(colorName, hex) {
  const lower = (colorName || '').toLowerCase();
  const named = NAMED_COLORS.find(c => c.name === lower);
  if (named) return named.neutral;
  const lab = hexToLab(hex || '#121215');
  const chroma = Math.sqrt(lab.a * lab.a + lab.b * lab.b);
  return chroma < 14;
}

export function colorHueAngle(hex) {
  const lab = hexToLab(hex);
  const angle = Math.atan2(lab.b, lab.a) * (180 / Math.PI);
  return (angle + 360) % 360;
}

// Evaluates color harmony (0..1) per FashionDrobe spec:
// - Target palette proximity in CIELAB
// - Neutrals pair with almost anything
// - Max 3 non-neutral colors per outfit
// - Allowed schemes: monochrome, analogous, complementary, neutral + 1 accent
export function evaluateColorHarmony(items, targetPaletteHexes, avoidColors = []) {
  if (!items.length) return 0;

  let nonNeutralCount = 0;
  const nonNeutralHues = [];
  let paletteHitScore = 0;
  let avoidPenalty = 0;

  for (const item of items) {
    const hex = item.primaryColorHex || '#121215';
    const name = item.primaryColorName || 'black';

    if (avoidColors.some(ac => ac.toLowerCase() === name.toLowerCase())) {
      avoidPenalty += 0.2;
    }

    // Distance to closest color in style's target palette
    let minD = 100;
    for (const pHex of targetPaletteHexes) {
      const d = deltaE(hex, pHex);
      if (d < minD) minD = d;
    }
    // <= 18 deltaE is a strong match, <= 38 is reasonable
    const match = Math.max(0, 1 - minD / 65);
    paletteHitScore += match;

    if (!isNeutralColor(name, hex)) {
      nonNeutralCount += 1;
      nonNeutralHues.push(colorHueAngle(hex));
    }
  }

  paletteHitScore /= items.length;

  // Enforce max 3 non-neutral colors
  if (nonNeutralCount > 3) {
    return Math.max(0.1, paletteHitScore - 0.35);
  }

  // Scheme bonus
  let schemeScore = 0.85;
  if (nonNeutralCount === 0) {
    schemeScore = 1.0; // pure monochrome / all-neutral
  } else if (nonNeutralCount === 1) {
    schemeScore = 1.0; // neutral + 1 accent
  } else if (nonNeutralHues.length >= 2) {
    const diff = Math.abs(nonNeutralHues[0] - nonNeutralHues[1]);
    const wrapped = Math.min(diff, 360 - diff);
    if (wrapped <= 45) {
      schemeScore = 0.96; // analogous
    } else if (wrapped >= 145 && wrapped <= 215) {
      schemeScore = 0.92; // complementary
    } else {
      schemeScore = 0.65; // clashing accents
    }
  }

  return Math.max(0, Math.min(1, paletteHitScore * 0.55 + schemeScore * 0.45 - avoidPenalty));
}

// Client-side background removal & dominant color extraction for uploaded photos
export function processUploadedPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const maxSide = 360;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(64, Math.round(img.width * scale));
        const h = Math.max(64, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        // Sample 4 corners as background reference
        const corners = [
          0,
          (w - 1) * 4,
          (h - 1) * w * 4,
          ((h - 1) * w + (w - 1)) * 4
        ];
        let bgR = 0, bgG = 0, bgB = 0;
        for (const idx of corners) {
          bgR += data[idx];
          bgG += data[idx + 1];
          bgB += data[idx + 2];
        }
        bgR /= 4; bgG /= 4; bgB /= 4;

        // Remove near-corner-background pixels + sample foreground dominant RGB
        let fgR = 0, fgG = 0, fgB = 0, fgCount = 0;
        const cxMin = Math.floor(w * 0.2);
        const cxMax = Math.floor(w * 0.8);
        const cyMin = Math.floor(h * 0.2);
        const cyMax = Math.floor(h * 0.8);

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const r = data[i], g = data[i + 1], b = data[i + 2];
            const dist = Math.sqrt((r - bgR) ** 2 + (g - bgG) ** 2 + (b - bgB) ** 2);
            if (dist < 42) {
              data[i + 3] = 0;
            } else if (dist < 62) {
              data[i + 3] = Math.round(((dist - 42) / 20) * 255);
            }
            if (data[i + 3] > 180 && x >= cxMin && x <= cxMax && y >= cyMin && y <= cyMax) {
              fgR += r; fgG += g; fgB += b; fgCount++;
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const cutoutUrl = canvas.toDataURL('image/png');

        let dominantHex = '#121215';
        if (fgCount > 0) {
          const toHex = (n) => Math.round(n).toString(16).padStart(2, '0');
          dominantHex = `#${toHex(fgR / fgCount)}${toHex(fgG / fgCount)}${toHex(fgB / fgCount)}`;
        }
        const matched = closestColorName(dominantHex);

        resolve({
          imageUrl: reader.result,
          cutoutUrl,
          primaryColorHex: matched.hex,
          primaryColorName: matched.name
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
