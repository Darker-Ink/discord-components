import { useEffect, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { getAvatarSpecs, tokens, useWindowFocused } from '@discord-mana/components';
import { GifTag } from '../media/GifTag/GifTag';
import { useMediaContext } from '../media/MediaContext';
import { hexToInt, intToHex } from './colors';
import type { DisplayProfile } from './profile';
import { useProfileAssets } from './resolvers';
import { USER_PROFILE_SPECS, useImagePalette, type UserProfileThemeType } from './theme';
import profileBannerStyles from './ProfileBanner.module.css';
import styles from './UserBanner.module.css';

const PRIMARY_800 = tokens.unsafe_rawColors.PRIMARY_800;

const isAnimatedURL = (src: string | null | undefined) => src != null && /(\.gif|[?&]animated=true)/.test(src);

export interface BannerCutout {
  align: 'start' | 'center';
  insetStart: number;
  insetBottom: number;
  radius: number;
}

export interface BannerProps {
  bannerSrc: string | null | undefined;
  backgroundColor: string;
  showGifTag?: boolean;
  height: number;
  width?: number;
  /** The circle cut out of the banner around the avatar. */
  cutout: BannerCutout;
  onInteractionStart?: () => void;
  onInteractionEnd?: () => void;
  className?: string;
  fillClassName?: string;
  overlay?: ReactNode;
}

/** A banner image or color with the avatar's cutout masked out of it. */
export const Banner = ({
  bannerSrc,
  backgroundColor,
  showGifTag = false,
  height,
  width,
  cutout,
  onInteractionStart,
  onInteractionEnd,
  className,
  fillClassName,
  overlay,
}: BannerProps) => (
  <div className={clsx(styles.banner, className)} style={{ height, width: width ?? '100%' }}>
    <div
      className={clsx(styles.fill, fillClassName)}
      style={
        {
          '--custom-cutout-radius': `${cutout.radius}px`,
          '--custom-cutout-x': cutout.align === 'center' ? '50%' : `${cutout.insetStart + cutout.radius}px`,
          '--custom-cutout-y': `calc(100% - ${cutout.insetBottom}px)`,
          backgroundImage: bannerSrc != null && bannerSrc !== '' ? `url(${bannerSrc})` : undefined,
          backgroundColor,
        } as React.CSSProperties
      }
      onMouseMove={onInteractionStart}
      onMouseLeave={onInteractionEnd}
    >
      {showGifTag && <GifTag className={styles.gifTag} />}
      {overlay}
    </div>
  </div>
);

Banner.displayName = 'Banner';

// The avatar's radius plus its border stroke.
const getCutoutRadius = (avatarSize: 80 | 120) => {
  const { size, stroke } = getAvatarSpecs(`SIZE_${avatarSize}`);
  return size / 2 + stroke;
};

export interface UserBannerProps {
  userId: string;
  displayProfile: DisplayProfile | null | undefined;
  /** The avatar the default banner color comes from (its dominant color). */
  avatarSrc: string | null | undefined;
  themeType: UserProfileThemeType;
  /** Shows the banner even without Nitro (previews). */
  canUsePremiumProfileCustomization?: boolean;
  pendingAccentColor?: number | null;
  /** Plays animated banners only while hovered. */
  animateOnHoverOrFocusOnly?: boolean;
  overlay?: ReactNode;
  className?: string;
}

/**
 * The profile banner: the banner image, else the accent color, else the avatar's dominant color, cut out
 * around the avatar.
 */
export const UserBanner = ({
  userId,
  displayProfile,
  avatarSrc,
  themeType,
  canUsePremiumProfileCustomization = false,
  pendingAccentColor,
  animateOnHoverOrFocusOnly = false,
  overlay,
  className,
}: UserBannerProps) => {
  const specs = USER_PROFILE_SPECS[themeType] ?? USER_PROFILE_SPECS.POPOUT!;
  const themePadding =
    canUsePremiumProfileCustomization || displayProfile?.canUsePremiumProfileCustomization === true
      ? specs.themePadding
      : 0;
  const assets = useProfileAssets();
  const { gifAutoPlay } = useMediaContext();
  const windowFocused = useWindowFocused();
  const [hovered, setHovered] = useState(false);
  const canAnimate = animateOnHoverOrFocusOnly || !gifAutoPlay ? hovered : windowFocused;
  const banner = displayProfile?.banner;
  const bannerSrc =
    banner != null && displayProfile != null
      ? assets.bannerURL({
          userId,
          banner,
          guildId: displayProfile.isUsingGuildMemberBanner ? displayProfile.guildId : null,
          canAnimate,
          size: specs.bannerWidth,
        })
      : null;
  const [loaded, setLoaded] = useState(banner == null);
  useEffect(() => {
    if (bannerSrc == null || loaded) return;
    const image = new Image();
    image.src = bannerSrc;
    image.onload = () => setLoaded(true);
  }, [bannerSrc, loaded]);
  const [paletteColor] = useImagePalette(avatarSrc, PRIMARY_800.resolve({ saturation: 1 }).hex());
  const color = pendingAccentColor ?? displayProfile?.primaryColor ?? hexToInt(paletteColor!);
  return (
    <Banner
      fillClassName={clsx(profileBannerStyles.banner, className)}
      bannerSrc={bannerSrc}
      backgroundColor={loaded ? intToHex(color) : PRIMARY_800.css}
      showGifTag={!gifAutoPlay && isAnimatedURL(bannerSrc)}
      height={specs.bannerHeight}
      cutout={{
        align: 'start',
        insetStart: specs.avatarOffsetX - themePadding,
        insetBottom: specs.avatarOffsetY + themePadding,
        radius: getCutoutRadius(specs.avatarSize),
      }}
      overlay={overlay}
      onInteractionStart={() => setHovered(true)}
      onInteractionEnd={() => setHovered(false)}
    />
  );
};

UserBanner.displayName = 'UserBanner';
