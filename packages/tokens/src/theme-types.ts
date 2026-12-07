export const ThemeTypes = {
  LIGHT: 'light',
  ASH: 'dark',
  DARK: 'darker',
  ONYX: 'midnight',
} as const;

export type Theme = (typeof ThemeTypes)[keyof typeof ThemeTypes];

// Dark and Onyx are variants of Ash, so they also carry its classes, as Discord's root does.
const BASE_THEMES = new Map<Theme, Theme>([
  [ThemeTypes.DARK, ThemeTypes.ASH],
  [ThemeTypes.ONYX, ThemeTypes.ASH],
]);

export const themeClassName = (theme: Theme) => {
  const base = BASE_THEMES.get(theme);
  return base != null ? `theme-${base} theme-${theme} images-${base}` : `theme-${theme} images-${theme}`;
};
