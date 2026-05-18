function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const raw = hex.replace(/^#/, "");
  const expanded =
    raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  const n = parseInt(expanded, 16);
  if (Number.isNaN(n)) return { r: 15, g: 23, b: 42 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** Space-separated HSL components for `hsl(var(--token))` in globals.css */
export function hexToHslTriplet(hex: string): string {
  let { r, g, b } = hexToRgb(hex);
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function bumpLightness(triplet: string, deltaPercent: number): string {
  const m = triplet.trim().match(/^([\d.]+)\s+([\d.]+%)\s+([\d.]+%)/);
  if (!m) return triplet;
  const l = parseFloat(m[3]);
  const next = Math.min(100, Math.max(0, l + deltaPercent));
  return `${m[1]} ${m[2]} ${next}%`;
}

export function applyBrandingFromHex(
  root: HTMLElement,
  primaryHex: string,
  accentHex: string
): void {
  const primary = hexToHslTriplet(primaryHex);
  const accent = hexToHslTriplet(accentHex);
  root.style.setProperty("--primary", primary);
  root.style.setProperty("--sidebar-primary", primary);
  root.style.setProperty("--sidebar-foreground", primary);
  root.style.setProperty("--golden-dark", primary);
  root.style.setProperty("--golden-dark-hover", bumpLightness(primary, 7));
  root.style.setProperty("--ring", accent);
  root.style.setProperty("--sidebar-ring", accent);
  root.style.setProperty("--golden-classic", accent);
}
