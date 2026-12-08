import type { CSSProperties, ReactNode, Ref } from 'react';
import clsx from 'clsx';
import { ThemeContextProvider } from '@discord-mana/components';
import type { Theme } from '@discord-mana/tokens';
import type { DisplayProfile } from './profile';
import { getProfileFrameStyle } from './ProfileFrame';
import type { APIProfileFrame } from './types';
import {
  UserProfileThemeContext,
  useProfileThemeColors,
  useProfileThemeStyle,
  type UserProfileThemeType,
} from './theme';
import './userProfileTheme.css';
import './userProfile.css';
import styles from './UserProfileThemeContainer.module.css';

export interface UserProfileThemeContainerProps {
  userId: string;
  displayProfile: DisplayProfile | null | undefined;
  /** The avatar the theme colors fall back to (its palette). */
  avatarSrc?: string | null;
  themeType: UserProfileThemeType;
  className?: string;
  innerClassName?: string;
  style?: CSSProperties;
  pendingThemeColors?: [number, number] | null;
  themeOverride?: Theme;
  isPrivate?: boolean;
  forceShowPremium?: boolean;
  forceUserTheme?: boolean;
  hasAnimatedBanner?: boolean;
  /** The profile's frame: the surface makes room for it. */
  profileFrame?: APIProfileFrame | null;
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A profile surface: the Nitro theme gradient around an inner panel, with the profile's own theme for
 * everything inside.
 */
const UserProfileThemeContainerRoot = ({
  userId,
  displayProfile,
  avatarSrc,
  themeType,
  className,
  innerClassName,
  style,
  pendingThemeColors,
  themeOverride,
  isPrivate = false,
  forceShowPremium = false,
  forceUserTheme = false,
  hasAnimatedBanner = false,
  profileFrame,
  children,
  ref,
}: UserProfileThemeContainerProps) => {
  const { profileFrameStyle, profileFrameClassName } = getProfileFrameStyle(profileFrame);
  const { theme, primaryColor, secondaryColor } = useProfileThemeColors({
    displayProfile,
    avatarSrc,
    pendingThemeColors,
    isPreview: forceShowPremium,
  });
  const activeTheme = themeOverride ?? theme;
  const { profileThemeStyle, profileThemeClassName } = useProfileThemeStyle({
    theme: activeTheme,
    themeType,
    primaryColor,
    secondaryColor,
    forceUserTheme,
  });
  return (
    <div
      ref={ref}
      className={clsx(
        styles.outer,
        profileThemeClassName,
        profileFrameClassName,
        className,
        isPrivate && styles.isPrivate,
        hasAnimatedBanner && 'has-animated-banner',
      )}
      style={{ ...profileThemeStyle, ...profileFrameStyle, ...style }}
    >
      <div className={clsx(styles.inner, innerClassName)}>
        <ThemeContextProvider theme={activeTheme}>
          <UserProfileThemeContext.Provider
            value={{ theme: activeTheme, themeType, primaryColor, secondaryColor, userId }}
          >
            {children}
          </UserProfileThemeContext.Provider>
        </ThemeContextProvider>
      </div>
    </div>
  );
};

UserProfileThemeContainerRoot.displayName = 'UserProfileThemeContainer';

/** A translucent panel inside a themed profile (notices, cards). */
const UserProfileOverlay = ({
  children,
  className,
  ref,
}: {
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}) => (
  <div ref={ref} className={clsx(styles.overlay, className)}>
    {children}
  </div>
);

UserProfileOverlay.displayName = 'UserProfileThemeContainer.Overlay';

export const UserProfileThemeContainer = Object.assign(UserProfileThemeContainerRoot, {
  Overlay: UserProfileOverlay,
});
