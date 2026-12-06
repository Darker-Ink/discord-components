import chroma from 'chroma-js';
import quantize from 'quantize';
import { ThemeTypes, type Theme } from '@discord-mana/tokens';

// Color math of the client's profile themes, done with the same libraries (chroma-js, quantize) so the
// resulting colors match to the digit.

export const intToHex = (color: number) => {
  const pad = (value: number) => value.toString(16).padStart(2, '0');
  return color <= 0xffffff
    ? `#${pad((color >> 16) & 255)}${pad((color >> 8) & 255)}${pad(color & 255)}`
    : `#${pad((color >> 24) & 255)}${pad((color >> 16) & 255)}${pad((color >> 8) & 255)}`;
};

export const hexToInt = (color: string) => chroma(color).num();

const intToHsl = (color: number) => {
  let r = (color >> 16) & 255;
  let g = (color >> 8) & 255;
  let b = color & 255;
  r /= 255;
  g /= 255;
  b /= 255;
  const min = Math.min(r, g, b);
  const max = Math.max(r, g, b);
  const delta = max - min;
  let h = delta === 0 ? 0 : max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  h = Math.round(60 * h);
  if (h < 0) h += 360;
  const l = (max + min) / 2;
  return { h, s: +(delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1))).toFixed(3), l: +l.toFixed(3) };
};

/** `hsla()` of an integer color, optionally scaled by the saturation setting. */
export const intToHsla = (color: number, useSaturationFactor = false, saturation: number | null = null, alpha = 1) => {
  const { h, s, l } = intToHsl(color);
  const sat = +(100 * s).toFixed(1);
  const light = +(100 * l).toFixed(1);
  if (useSaturationFactor) return `hsla(${h}, calc(var(--saturation-factor, 1) * ${sat}%), ${light}%, ${alpha})`;
  if (saturation != null) return `hsla(${h}, ${saturation * sat}%, ${light}%, ${alpha})`;
  return `hsla(${h}, ${sat}%, ${light}%, ${alpha})`;
};

/** Perceived darkness (0 white, 1 black). */
const getDarkness = (color: number) =>
  1 - (0.299 * ((color >> 16) & 255) + 0.587 * ((color >> 8) & 255) + 0.114 * (color & 255)) / 255;

/** The theme a profile's primary color reads best on: dark colors get the dark theme. */
export const getProfileThemeForColor = (color: number | null | undefined): Theme | null =>
  color == null ? null : getDarkness(color) > 0.5 ? ThemeTypes.DARK : ThemeTypes.LIGHT;

const CONTRAST = { NonText: 3, Text: 4.5, HighContrastText: 7 };

const rgbaString = (color: chroma.Color) => {
  const [r, g, b, a] = color.rgba();
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

const contrastAgainst = (
  color: string | number,
  {
    base,
    contrastRatio = CONTRAST.NonText,
    tolerance = 3,
  }: { base?: string; contrastRatio?: number; tolerance?: number },
) => {
  const baseColor = chroma(base ?? color);
  const baseLuminance = baseColor.luminance();
  let current = chroma(color);
  const max = contrastRatio + tolerance;
  let contrast = chroma.contrast(baseColor, current);
  for (let i = 100; i-- > 0;) {
    const tooLow = contrast < contrastRatio;
    const tooHigh = contrast > max;
    if (!tooLow && !tooHigh) break;
    const lighter = current.luminance() > baseLuminance;
    current = (tooHigh && lighter) || (tooLow && !lighter) ? current.darken() : current.brighten();
    contrast = chroma.contrast(baseColor, current);
  }
  return rgbaString(current);
};

const buttonColorCache = new Map<number, number>();

/** The primary color darkened until white text on it is readable: the themed profile's buttons. */
export const getProfileButtonColor = (color: number) => {
  let value = buttonColorCache.get(color);
  if (value == null) {
    value = chroma(contrastAgainst(color, { base: '#ffffff', contrastRatio: CONTRAST.HighContrastText })).num();
    buttonColorCache.set(color, value);
  }
  return value;
};

const modalBackgroundCache = new Map<string, number>();

/** The full profile's background: the two theme colors mixed, clamped dark or light. */
export const getProfileModalBackgroundColor = (primary: number, secondary: number, theme?: Theme) => {
  const key = `${primary}-${secondary}-${theme}`;
  let value = modalBackgroundCache.get(key);
  if (value == null) {
    const dark = (theme ?? getProfileThemeForColor(primary)) !== ThemeTypes.LIGHT;
    const mixed = chroma.mix(chroma(primary), chroma(secondary), 0.5, 'lab');
    const lightness = Math.round(100 * mixed.get('hsl.l')) / 100;
    const clamped = dark ? Math.min(Math.max(lightness, 0), 0.1) : Math.min(Math.max(lightness, 0.8), 1);
    value = chroma(mixed).set('hsl.l', clamped).num();
    modalBackgroundCache.set(key, value);
  }
  return value;
};

const hslTriplet = (color: chroma.Color) => {
  const [h, s, l] = color.hsl();
  return `${Number.isNaN(h) ? 0 : h} ${100 * s}% ${100 * l}%`;
};

const getThemeBaseAndText = (primary: number, secondary: number, isDarkTheme: boolean) => {
  const a = chroma(primary);
  const b = chroma(secondary);
  const [lighter, darkerColor] = a.luminance() > b.luminance() ? [a, b] : [b, a];
  let darker = darkerColor;
  const hue = darker.get('hsl.h');
  if (hue === 0 || Number.isNaN(hue)) darker = lighter;
  let text = isDarkTheme ? lighter.set('hsl.s', 1) : darker.set('hsl.s', 1);
  const textHue = text.get('hsl.h');
  text = text.set('hsl.l', textHue >= 200 && textHue <= 300 ? (isDarkTheme ? 0.8 : 0.25) : isDarkTheme ? 0.95 : 0.15);
  return {
    base: isDarkTheme ? darker.set('hsl.s', 1).set('hsl.l', 0.05) : lighter.set('hsl.s', 1).set('hsl.l', 0.9),
    text,
  };
};

/** The client theme variables a themed profile sets (base and text colors for both themes). */
export const getCustomThemeVariables = ({
  primaryColor,
  secondaryColor,
  baseMixAmount = 50,
  textMixAmount = 38,
}: {
  primaryColor: number;
  secondaryColor: number;
  baseMixAmount?: number;
  textMixAmount?: number;
}) => {
  const dark = getThemeBaseAndText(primaryColor, secondaryColor, true);
  const light = getThemeBaseAndText(primaryColor, secondaryColor, false);
  return {
    '--custom-theme-base-color-amount': `${baseMixAmount}%`,
    '--custom-theme-text-color-amount': `${textMixAmount}%`,
    '--custom-theme-base-color-light-hsl': hslTriplet(light.base),
    '--custom-theme-base-color-light': light.base.css(),
    '--custom-theme-text-color-light': light.text.css(),
    '--custom-theme-base-color-dark-hsl': hslTriplet(dark.base),
    '--custom-theme-base-color-dark': dark.base.css(),
    '--custom-theme-text-color-dark': dark.text.css(),
  };
};

type RGB = [number, number, number];

const BLACK_PALETTE: RGB[] = [[0, 0, 0]];

const getPixels = (data: Uint8ClampedArray, count: number, step: number) => {
  const pixels: RGB[] = [];
  for (let i = 0; i < count; i += step) {
    const offset = 4 * i;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    const a = data[offset + 3];
    if ((a === undefined || a >= 125) && !(r > 250 && g > 250 && b > 250)) pixels.push([r, g, b]);
  }
  return pixels;
};

const paletteFromImage = (image: HTMLImageElement, colorCount: number, quality: number): RGB[] => {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (context == null) return BLACK_PALETTE;
  const width = (canvas.width = image.width === 0 ? 128 : image.width);
  const height = (canvas.height = image.height === 0 ? 128 : image.height);
  context.drawImage(image, 0, 0, width, height);
  const map = quantize(getPixels(context.getImageData(0, 0, width, height).data, width * height, quality), colorCount);
  return typeof map === 'boolean' ? BLACK_PALETTE : map.palette();
};

const paletteRequests = new Map<string, Promise<RGB[]>>();

/** The dominant colors of an image (the client's avatar palette: default banner color and theme colors). */
export const getImagePalette = (src: string) => {
  let request = paletteRequests.get(src);
  if (request == null) {
    request = new Promise<RGB[]>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'Anonymous';
      image.onerror = reject;
      image.onload = () => resolve(paletteFromImage(image, 5, 10));
      image.src = src;
    });
    paletteRequests.set(src, request);
  }
  return request;
};

export const rgbToHex = ([r, g, b]: RGB) => chroma(r, g, b).hex();
