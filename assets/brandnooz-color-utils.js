/**
 * brandnooz-color-utils — Hilfsfunktionen fuer Farb-Berechnungen.
 *
 * ES-Module. Importieren via:
 *   <script type="module" src="{{ 'brandnooz-color-utils.js' | asset_url }}"></script>
 *   import { hexToRgb, relativeLuminance, contrastRatio, pickReadableTextColor }
 *     from '{{ 'brandnooz-color-utils.js' | asset_url }}';
 *
 * Pure Logik, keine DOM-Abhaengigkeit, voll testbar.
 */

/**
 * Wandelt einen Hex-Farbwert (#rgb, #rrggbb) in {r,g,b} (0-255).
 * Wirft TypeError bei ungueltigem Input.
 */
export function hexToRgb(hex) {
  if (typeof hex !== 'string') {
    throw new TypeError('hexToRgb: Hex-String erwartet');
  }
  const cleaned = hex.trim().replace(/^#/, '');
  let r;
  let g;
  let b;
  if (cleaned.length === 3) {
    r = parseInt(cleaned[0] + cleaned[0], 16);
    g = parseInt(cleaned[1] + cleaned[1], 16);
    b = parseInt(cleaned[2] + cleaned[2], 16);
  } else if (cleaned.length === 6) {
    r = parseInt(cleaned.slice(0, 2), 16);
    g = parseInt(cleaned.slice(2, 4), 16);
    b = parseInt(cleaned.slice(4, 6), 16);
  } else {
    throw new TypeError(`hexToRgb: ungueltige Laenge fuer "${hex}"`);
  }
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    throw new TypeError(`hexToRgb: Hex enthaelt nicht-Hex-Zeichen ("${hex}")`);
  }
  return { r, g, b };
}

/**
 * Wandelt {r,g,b} (0-255) in einen Hex-String "#rrggbb".
 */
export function rgbToHex({ r, g, b }) {
  const toHex = (n) => {
    const v = Math.max(0, Math.min(255, Math.round(n)));
    return v.toString(16).padStart(2, '0');
  };
  return '#' + toHex(r) + toHex(g) + toHex(b);
}

/**
 * Relative Luminance nach WCAG 2.1.
 * Eingabe: {r,g,b} (0-255). Rueckgabe: 0..1.
 */
export function relativeLuminance({ r, g, b }) {
  const channel = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/**
 * Kontrast-Verhaeltnis nach WCAG 2.1, eingegeben als zwei {r,g,b}-Tupel.
 * Rueckgabe: 1..21.
 */
export function contrastRatio(rgb1, rgb2) {
  const l1 = relativeLuminance(rgb1);
  const l2 = relativeLuminance(rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Wahlt fuer eine gegebene Hintergrundfarbe schwarzen oder weissen Text,
 * je nach besserem WCAG-Kontrast. Eingabe: hex-String oder {r,g,b}.
 * Rueckgabe: '#000000' oder '#ffffff'.
 */
export function pickReadableTextColor(background) {
  const bg = typeof background === 'string' ? hexToRgb(background) : background;
  const contrastWithBlack = contrastRatio(bg, { r: 0, g: 0, b: 0 });
  const contrastWithWhite = contrastRatio(bg, { r: 255, g: 255, b: 255 });
  return contrastWithBlack >= contrastWithWhite ? '#000000' : '#ffffff';
}

/**
 * Mischt zwei Hex-Farben linear im RGB-Raum mit Anteil alpha (0..1).
 * alpha=0 -> nur color1, alpha=1 -> nur color2.
 */
export function mixHex(color1, color2, alpha) {
  const c1 = hexToRgb(color1);
  const c2 = hexToRgb(color2);
  const t = Math.max(0, Math.min(1, alpha));
  return rgbToHex({
    r: c1.r + (c2.r - c1.r) * t,
    g: c1.g + (c2.g - c1.g) * t,
    b: c1.b + (c2.b - c1.b) * t,
  });
}
