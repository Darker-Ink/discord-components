import { createContext, useContext, useEffect, useMemo, useState, type CSSProperties } from 'react';
import clsx from 'clsx';
import { getThemeClassName, isThemeDark, tokens, useThemeContext } from '@discord-mana/components';
import type { Theme } from '@discord-mana/tokens';
import {
  getCustomThemeVariables,
  getImagePalette,
  getProfileButtonColor,
  getProfileModalBackgroundColor,
  getProfileThemeForColor,
  hexToInt,
  intToHsla,
  rgbToHex,
} from './colors';
import type { DisplayProfile } from './profile';

/** The surfaces a profile renders in; each has its own layout class and sizes. */
export const UserProfileThemeTypes = {
  POPOUT: 'POPOUT',
  MODAL_V2: 'MODAL_V2',
  SIDEBAR: 'SIDEBAR',
  VIDEO_TILE_BACKGROUND: 'VIDEO_TILE_BACKGROUND',
  EMBED: 'EMBED',
} as const;

export type UserProfileThemeType = (typeof UserProfileThemeTypes)[keyof typeof UserProfileThemeTypes];

const THEME_TYPE_CLASS_NAMES: Record<UserProfileThemeType, string> = {
  POPOUT: 'user-profile-popout',
  MODAL_V2: 'user-profile-modal-v2',
  SIDEBAR: 'user-profile-sidebar',
  VIDEO_TILE_BACKGROUND: 'user-profile-video-tile-background',
  EMBED: 'user-profile-embed',
};

export interface UserProfileSpecs {
  avatarSize: 80 | 120;
  avatarOffsetX: number;
  avatarOffsetY: number;
  bannerWidth: number;
  bannerHeight: number;
  themePadding: number;
}

/** Avatar and banner geometry per surface (the banner's avatar cutout is computed from it). */
export const USER_PROFILE_SPECS: Partial<Record<UserProfileThemeType, UserProfileSpecs>> = {
  POPOUT: { avatarSize: 80, avatarOffsetX: 10, avatarOffsetY: 4, bannerWidth: 300, bannerHeight: 105, themePadding: 2 },
  MODAL_V2: {
    avatarSize: 120,
    avatarOffsetX: 24,
    avatarOffsetY: 0,
    bannerWidth: 400,
    bannerHeight: 140,
    themePadding: 0,
  },
  SIDEBAR: {
    avatarSize: 80,
    avatarOffsetX: 10,
    avatarOffsetY: 8,
    bannerWidth: 340,
    bannerHeight: 120,
    themePadding: 0,
  },
  VIDEO_TILE_BACKGROUND: {
    avatarSize: 80,
    avatarOffsetX: 10,
    avatarOffsetY: 4,
    bannerWidth: 300,
    bannerHeight: 105,
    themePadding: 0,
  },
};

export interface UserProfileThemeContextValue {
  theme: Theme;
  themeType: UserProfileThemeType | null;
  primaryColor: number | null;
  secondaryColor: number | null;
  userId: string | null;
}

export const UserProfileThemeContext = createContext<UserProfileThemeContextValue | null>(null);

UserProfileThemeContext.displayName = 'UserProfileThemeContext';

/** The profile surface around a component: its theme (a themed profile picks its own) and colors. */
export const useUserProfileThemeContext = (): UserProfileThemeContextValue => {
  const value = useContext(UserProfileThemeContext);
  const { theme } = useThemeContext();
  return value ?? { theme, themeType: null, primaryColor: null, secondaryColor: null, userId: null };
};

const PRIMARY_530 = tokens.unsafe_rawColors.PRIMARY_530.resolve({ saturation: 1 }).hex();

/** The dominant colors of an image, `[fallback, fallback]` until it's analyzed (or when it can't be). */
export const useImagePalette = (src: string | null | undefined, fallback: string) => {
  const [palette, setPalette] = useState<{ src: string; colors: string[] } | null>(null);
  useEffect(() => {
    if (src == null) return;
    let cancelled = false;
    getImagePalette(src).then(
      (colors) => {
        if (!cancelled) setPalette({ src, colors: colors.map(rgbToHex) });
      },
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [src]);
  return palette != null && palette.src === src ? palette.colors : [fallback, fallback];
};

/**
 * The colors a profile is themed with: a Nitro profile's theme colors, falling back to its avatar's palette,
 * and the theme its primary color reads best on. Profiles that can't be themed keep the viewer's theme.
 */
export const useProfileThemeColors = ({
  displayProfile,
  avatarSrc,
  pendingThemeColors,
  isPreview = false,
}: {
  displayProfile: DisplayProfile | null | undefined;
  avatarSrc: string | null | undefined;
  pendingThemeColors?: [number, number] | null;
  isPreview?: boolean;
}) => {
  const { theme } = useThemeContext();
  const [paletteFirst, paletteSecond] = useImagePalette(avatarSrc, PRIMARY_530);
  if (displayProfile?.canEditThemes !== true && !isPreview) return { theme, primaryColor: null, secondaryColor: null };
  const themeColors = pendingThemeColors ?? displayProfile?.themeColors;
  const primaryColor = themeColors?.[0] ?? hexToInt(paletteFirst!);
  const secondaryColor = themeColors?.[1] ?? hexToInt(paletteSecond!);
  return { theme: getProfileThemeForColor(primaryColor) ?? theme, primaryColor, secondaryColor };
};

const DEFAULT_PROFILE_THEME_STYLE = Object.freeze({
  '--profile-gradient-primary-color': 'var(--background-surface-high)',
  '--profile-gradient-secondary-color': 'var(--background-surface-high)',
  '--profile-gradient-overlay-color': 'rgba(0, 0, 0, 0)',
  '--profile-gradient-button-color': 'var(--background-mod-subtle)',
  '--profile-gradient-modal-background-color': 'var(--background-base-lower)',
});

/** The CSS variables and classes of a (possibly themed) profile surface. */
export const useProfileThemeStyle = ({
  theme,
  themeType,
  primaryColor,
  secondaryColor,
  forceUserTheme = false,
}: {
  theme: Theme;
  themeType: UserProfileThemeType | null | undefined;
  primaryColor: number | null;
  secondaryColor: number | null;
  forceUserTheme?: boolean;
}) => {
  const { saturation } = useThemeContext();
  const overlay = useMemo(() => {
    const context = { theme, saturation };
    return forceUserTheme
      ? tokens.colors.PROFILE_GRADIENT_OVERLAY_SYNCED_WITH_USER_THEME.resolve(context).hex()
      : tokens.colors.PROFILE_GRADIENT_OVERLAY.resolve(context).hex();
  }, [theme, saturation, forceUserTheme]);
  const profileThemeStyle = useMemo((): CSSProperties => {
    if (primaryColor == null || secondaryColor == null) return DEFAULT_PROFILE_THEME_STYLE as CSSProperties;
    return {
      '--profile-gradient-primary-color': intToHsla(primaryColor),
      '--profile-gradient-secondary-color': intToHsla(secondaryColor),
      '--profile-gradient-overlay-color': overlay,
      '--profile-gradient-button-color': intToHsla(getProfileButtonColor(primaryColor)),
      '--profile-gradient-modal-background-color': intToHsla(
        getProfileModalBackgroundColor(primaryColor, secondaryColor, forceUserTheme ? theme : undefined),
      ),
      ...getCustomThemeVariables({ primaryColor, secondaryColor, textMixAmount: 25 }),
    } as CSSProperties;
  }, [primaryColor, secondaryColor, overlay, forceUserTheme, theme]);
  const profileThemeClassName = clsx(getThemeClassName(theme), themeType != null && THEME_TYPE_CLASS_NAMES[themeType], {
    'custom-theme-background': primaryColor != null,
    'custom-user-profile-theme': primaryColor != null,
    'profile-theme-synced-with-user-theme': primaryColor != null && forceUserTheme,
  });
  return { profileThemeStyle, profileThemeClassName, isDark: isThemeDark(theme) };
};
