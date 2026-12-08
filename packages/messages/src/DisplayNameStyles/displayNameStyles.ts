import chroma from 'chroma-js';

/** `display_name_styles` of a user or guild member: a font, an effect and up to five colors (RGB integers). */
export interface APIDisplayNameStyles {
  font_id: number;
  effect_id: number;
  colors: number[];
}

/** The client's display name styles record. */
export interface DisplayNameStyles {
  fontId: DisplayNameFont | number;
  effectId: DisplayNameEffect | number;
  colors: number[];
}

/** Font ids of display name styles. Bangers, BioRhyme, Compagnon and Ribes are retired and draw the default font. */
export const DisplayNameFonts = {
  DEFAULT: 11,
  BANGERS: 1,
  BIO_RHYME: 2,
  CHERRY_BOMB: 3,
  CHICLE: 4,
  COMPAGNON: 5,
  MUSEO_MODERNO: 6,
  NEO_CASTEL: 7,
  PIXELIFY: 8,
  RIBES: 9,
  SINISTRE: 10,
  ZILLA_SLAB: 12,
  PLAYPEN_SANS: 13,
  ORBITRON: 14,
  NEW_ROCKER: 15,
  KALAM: 16,
  HEXAGON: 17,
} as const;

export type DisplayNameFont = (typeof DisplayNameFonts)[keyof typeof DisplayNameFonts];

/** Effect ids of display name styles. Glow draws like Gradient; unknown ids draw like Solid. */
export const DisplayNameEffects = {
  SOLID: 1,
  GRADIENT: 2,
  NEON: 3,
  TOON: 4,
  POP: 5,
  GLOW: 6,
  PRISM: 7,
  GUMMY: 8,
} as const;

export type DisplayNameEffect = (typeof DisplayNameEffects)[keyof typeof DisplayNameEffects];

/** How much of the effect shows: none (font only), the still effect, or the effect with its animation. */
export const DisplayNameEffectDisplayTypes = {
  PLAIN: 0,
  STATIC: 1,
  ANIMATED: 2,
} as const;

export type DisplayNameEffectDisplayType =
  (typeof DisplayNameEffectDisplayTypes)[keyof typeof DisplayNameEffectDisplayTypes];

/** The font family the client declares each font under. */
export const DISPLAY_NAME_FONT_FAMILIES: Partial<Record<number, string>> = {
  [DisplayNameFonts.CHERRY_BOMB]: 'Sakura',
  [DisplayNameFonts.CHICLE]: 'Jellybean',
  [DisplayNameFonts.MUSEO_MODERNO]: 'Modern',
  [DisplayNameFonts.NEO_CASTEL]: 'Medieval',
  [DisplayNameFonts.PIXELIFY]: '8Bit',
  [DisplayNameFonts.SINISTRE]: 'Vampyre',
  [DisplayNameFonts.ZILLA_SLAB]: 'Tempo',
  [DisplayNameFonts.PLAYPEN_SANS]: 'Monkey Bars',
  [DisplayNameFonts.ORBITRON]: 'Mainframe',
  [DisplayNameFonts.NEW_ROCKER]: 'Headbang',
  [DisplayNameFonts.KALAM]: 'Journal',
  [DisplayNameFonts.HEXAGON]: 'Pricedown',
};

/** The contrast each effect's colors keep against the background. */
export const DISPLAY_NAME_EFFECT_MIN_CONTRAST_RATIOS: Partial<Record<number, number>> = {
  [DisplayNameEffects.SOLID]: 3,
  [DisplayNameEffects.GRADIENT]: 2.5,
  [DisplayNameEffects.GLOW]: 2.5,
  [DisplayNameEffects.PRISM]: 2.5,
  [DisplayNameEffects.NEON]: 3,
  [DisplayNameEffects.TOON]: 3,
  [DisplayNameEffects.POP]: 3,
  [DisplayNameEffects.GUMMY]: 3,
};

/** The colors the client offers per effect: one color, gradient pairs, Gummy's four and Prism's five. */
export const DISPLAY_NAME_SOLID_COLORS = [0x24e36d, 0x1c98eb, 0xc32aff, 0xda0149, 0xf93722, 0xc6a615];
export const DISPLAY_NAME_GRADIENT_COLORS = [
  [0x2aaea6, 0xffc490],
  [0xe45eff, 0x267de0],
  [0x7e4fcb, 0x67cb98],
  [0xefb4aa, 0xe46ce2],
  [0xf5983c, 0xe55ae7],
];
export const DISPLAY_NAME_GUMMY_COLORS = [
  [0xe9a9d5, 0xa9ddf0, 0xb9a7ee, 0xb9eacb],
  [0xff6fc2, 0xf54fa8, 0xff9bd6, 0xd96ab7],
  [0xffb57a, 0xff936f, 0xff7c78, 0xf06b8a],
  [0xc4ed65, 0x98de60, 0x6ccd63, 0x45bc66],
  [0x7cb8ff, 0x8ee0d0, 0x9d94f5, 0x66cff0],
  [0xd77bff, 0xb56bff, 0xe45ce5, 0x8b6cff],
  [0xd83a5f, 0xc94bcb, 0x8b5cff, 0xb06cff],
];
export const DISPLAY_NAME_PRISM_COLORS = [
  [0xfe9242, 0x35ed7e, 0xffe047, 0xff4cd2, 0x5865f2],
  [0x7ee7d8, 0x7ccbff, 0x7f8cff, 0xb56dff, 0xf38ad8],
  [0x7a0906, 0xc81e12, 0xf45a18, 0xff9500, 0xffd447],
];

/** The colors an effect starts with in the client's editor (Solid starts with the theme's `text-default`). */
export const DISPLAY_NAME_EFFECT_DEFAULT_COLORS: Partial<Record<number, number[]>> = {
  [DisplayNameEffects.GRADIENT]: DISPLAY_NAME_GRADIENT_COLORS[0],
  [DisplayNameEffects.GLOW]: DISPLAY_NAME_GRADIENT_COLORS[0],
  [DisplayNameEffects.GUMMY]: DISPLAY_NAME_GUMMY_COLORS[0],
  [DisplayNameEffects.PRISM]: DISPLAY_NAME_PRISM_COLORS[0],
  [DisplayNameEffects.TOON]: [0xf42098],
  [DisplayNameEffects.NEON]: [0x691ded],
  [DisplayNameEffects.POP]: [0x0fcf86],
};

const isColor = (color: number) => Number.isInteger(color) && color >= 0 && color <= 0xffffff;

/** The API's `display_name_styles` as the client keeps them, without invalid colors. */
export const toDisplayNameStyles = (styles: APIDisplayNameStyles | null | undefined): DisplayNameStyles | null =>
  styles == null ? null : { fontId: styles.font_id, effectId: styles.effect_id, colors: styles.colors.filter(isColor) };

type WithDisplayNameStyles = { display_name_styles?: APIDisplayNameStyles | null } | null | undefined;

/** The styles a name shows: the server member's override the user's. */
export const getDisplayNameStyles = (user: WithDisplayNameStyles, member?: WithDisplayNameStyles) =>
  toDisplayNameStyles(member?.display_name_styles ?? user?.display_name_styles);

/** The shades the Solid, Neon, Toon, Pop and Gummy effects draw from their first color. */
export const getDisplayNameStyleColors = (color: string) => {
  const base = chroma(color).alpha(1);
  const lightness = base.get('hsl.l');
  const saturation = Math.min(1, 1.2 * base.get('hsl.s'));
  const neonLightness = Math.min(0.6, lightness + 0.1);
  return {
    main: color,
    light1: base.set('hsl.l', Math.min(1, 1.2 * lightness)).hex(),
    light2: base.set('hsl.l', Math.min(1, 1.6 * lightness)).hex(),
    dark1: base.set('hsl.l', Math.max(0, 0.6 * lightness)).hex(),
    dark2: base.set('hsl.l', Math.max(0, 0.2 * lightness)).hex(),
    toonStroke: base.set('hsl.l', Math.max(0.12, 0.4 * lightness)).hex(),
    neonStroke: base.set('hsl.s', saturation).set('hsl.l', neonLightness).hex(),
  };
};

/**
 * Lightens (on dark backgrounds) or darkens a color in 5% steps, at most ten, until it reaches the contrast ratio
 * against the background.
 */
export const ensureContrast = ({
  foreground,
  background,
  ratio = 5,
  saturationFactor = 1,
}: {
  foreground: chroma.Color;
  background: chroma.Color;
  ratio?: number;
  saturationFactor?: number;
}) => {
  let color = foreground;
  let backdrop = background;
  if (saturationFactor < 1) {
    color = color.set('hsl.s', color.get('hsl.s') * saturationFactor);
    backdrop = backdrop.set('hsl.s', backdrop.get('hsl.s') * saturationFactor);
  }
  const isDark = backdrop.luminance() <= 0.5;
  let contrast = chroma.contrast(color, backdrop);
  for (let step = 0; step < 10 && contrast < ratio; step++) {
    const lightness = color.get('hsl.l');
    if (isDark) {
      if (lightness >= 0.95) break;
      color = color.set('hsl.l', lightness + 0.05);
    } else {
      if (lightness <= 0.05) break;
      color = color.set('hsl.l', lightness - 0.05);
    }
    contrast = chroma.contrast(color, backdrop);
  }
  return color.alpha(1);
};
