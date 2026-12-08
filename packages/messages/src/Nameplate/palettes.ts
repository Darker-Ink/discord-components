/** A nameplate's background colors: one for the light theme, one for the dark themes. */
export interface NameplatePalette {
  name: string;
  darkBackground: string;
  lightBackground: string;
}

/** The client's nameplate palettes (`collectibles.nameplate.palette`). */
export const NAMEPLATE_PALETTES: Record<string, NameplatePalette> = {
  crimson: { darkBackground: '#900007', lightBackground: '#E7040F', name: 'crimson' },
  berry: { darkBackground: '#893A99', lightBackground: '#B11FCF', name: 'berry' },
  sky: { darkBackground: '#0080B7', lightBackground: '#56CCFF', name: 'sky' },
  teal: { darkBackground: '#086460', lightBackground: '#7DEED7', name: 'teal' },
  forest: { darkBackground: '#2D5401', lightBackground: '#6AA624', name: 'forest' },
  bubble_gum: { darkBackground: '#DC3E97', lightBackground: '#F957B3', name: 'bubble_gum' },
  violet: { darkBackground: '#730BC8', lightBackground: '#972FED', name: 'violet' },
  cobalt: { darkBackground: '#0131C2', lightBackground: '#4278FF', name: 'cobalt' },
  clover: { darkBackground: '#047B20', lightBackground: '#63CD5A', name: 'clover' },
  lemon: { darkBackground: '#F6CD12', lightBackground: '#FED400', name: 'lemon' },
  white: { darkBackground: '#FFFFFF', lightBackground: '#FFFFFF', name: 'white' },
  black: { darkBackground: '#000000', lightBackground: '#000000', name: 'black' },
};

const INVALID_PALETTE: NameplatePalette = { name: 'invalid_palette', darkBackground: '', lightBackground: '' };

export const getNameplatePalette = (name: string | null | undefined) =>
  (name != null ? NAMEPLATE_PALETTES[name] : undefined) ?? INVALID_PALETTE;

const isHexColor = (color: string) => /^#([0-9a-fA-F]{6})$/.test(color);

/** Unknown palettes draw no background; custom ones only with two valid colors. */
export const isValidNameplatePalette = (palette: NameplatePalette) =>
  palette.name !== INVALID_PALETTE.name &&
  (palette.name !== 'custom_palette' || (isHexColor(palette.darkBackground) && isHexColor(palette.lightBackground)));
