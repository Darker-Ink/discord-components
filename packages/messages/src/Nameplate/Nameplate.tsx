import { useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import clsx from 'clsx';
import { AccessibilityPreferencesContext, useThemeContext } from '@discord-mana/components';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { Video } from '../media/MediaPlayer/Video';
import type { APINameplateData } from '../UserProfile/types';
import { useIsWindowFocused } from '../UserProfile/UserProfileAvatar';
import { getDefaultNameplateURL, type NameplateAssetFormat } from './assets';
import { getNameplatePalette, isValidNameplatePalette } from './palettes';
import styles from './Nameplate.module.css';

/** Where a nameplate is drawn; each place tints and fades it differently. */
export const NameplatePlacements = {
  ACCOUNT: 'account',
  CHANNEL: 'channel',
  MEMBER_LIST: 'member_list',
  PREVIEW: 'preview',
  MINI_PREVIEW: 'mini_preview',
  MUTUAL_FRIENDS_LIST: 'mutual_friends_list',
  FRIENDS_LIST: 'friends_list',
} as const;

export type NameplatePlacement = (typeof NameplatePlacements)[keyof typeof NameplatePlacements];

const isExpired = (expiresAt: number | null | undefined) => expiresAt != null && expiresAt * 1000 < Date.now();

/** The nameplate a member shows: the server's (member collectibles) wins over the user's; expired ones are hidden. */
export const getNameplate = (
  user: { collectibles?: { nameplate?: APINameplateData | null } | null } | null | undefined,
  member?: { collectibles?: { nameplate?: APINameplateData | null } | null } | null,
): APINameplateData | null => {
  const nameplate = member?.collectibles?.nameplate ?? user?.collectibles?.nameplate ?? null;
  return nameplate == null || isExpired(nameplate.expires_at) ? null : nameplate;
};

// Safari can't play the shop's videos; reduced motion asks for the animated image instead.
const isSafari = () =>
  typeof navigator !== 'undefined' &&
  /safari/i.test(navigator.userAgent) &&
  !/chrome|chromium|android/i.test(navigator.userAgent);

const useNameplateAssets = (nameplate: APINameplateData) => {
  const resolvers = useMessageResolvers();
  const { reducedMotion } = useContext(AccessibilityPreferencesContext);
  return useMemo(() => {
    const url = (format: NameplateAssetFormat) =>
      resolvers.getNameplateURL?.({ nameplate, format }) ?? getDefaultNameplateURL({ nameplate, format });
    return reducedMotion.enabled || isSafari()
      ? { staticImageUrl: url('static'), animatedImageUrl: url('animated'), videoUrl: null }
      : { staticImageUrl: url('static'), animatedImageUrl: null, videoUrl: url('video') };
  }, [nameplate, resolvers, reducedMotion.enabled]);
};

const NameplateVideo = ({
  staticAsset,
  animatedAsset,
  animate,
  loop,
  className,
  style,
}: {
  staticAsset: string;
  animatedAsset: string;
  animate: boolean;
  loop: boolean;
  className?: string;
  style?: CSSProperties;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = videoRef.current;
    if (video == null) return;
    if (animate || loop)
      video.play()?.catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
      });
    else video.pause();
  }, [animate, loop]);
  return (
    <div className={styles.videoContainer} style={style}>
      <Video
        src={animatedAsset}
        poster={staticAsset}
        preload="none"
        ref={videoRef}
        playsInline
        loop={loop}
        controls={false}
        className={className}
        tabIndex={-1}
      />
    </div>
  );
};

NameplateVideo.displayName = 'NameplateVideo';

const NameplateAsset = ({
  nameplate,
  className,
  style,
  animate,
  loop,
}: {
  nameplate: APINameplateData;
  className?: string;
  style?: CSSProperties;
  animate: boolean;
  loop: boolean;
}) => {
  const { staticImageUrl, animatedImageUrl, videoUrl } = useNameplateAssets(nameplate);
  if (videoUrl != null)
    return (
      <NameplateVideo
        animatedAsset={videoUrl}
        staticAsset={staticImageUrl}
        animate={animate}
        loop={loop}
        style={style}
        className={className}
      />
    );
  return (
    <img
      src={animate && animatedImageUrl != null ? animatedImageUrl : staticImageUrl}
      className={className}
      style={style}
      alt=""
    />
  );
};

NameplateAsset.displayName = 'NameplateAsset';

const getBackground = (
  palette: ReturnType<typeof getNameplatePalette>,
  light: boolean,
  hovered: boolean,
  selected: boolean,
  placement: NameplatePlacement,
) => {
  if (!isValidNameplatePalette(palette)) return undefined;
  const color = light ? palette.lightBackground : palette.darkBackground;
  if (
    placement === NameplatePlacements.MEMBER_LIST ||
    placement === NameplatePlacements.CHANNEL ||
    placement === NameplatePlacements.FRIENDS_LIST
  ) {
    const alpha = selected ? '80' : hovered && placement === NameplatePlacements.MEMBER_LIST ? '4D' : '33';
    return `linear-gradient(90deg, transparent 0%, ${color}14 20%, ${color}14 50%, ${color}${alpha} 100%)`;
  }
  const start = placement === NameplatePlacements.MINI_PREVIEW ? '33' : '1A';
  return `linear-gradient(90deg, ${color}${start} 0%, ${color}${light ? '4D' : '66'} 100%)`;
};

/** The palette tint behind a row, and a mask that fades the art in after the row's content. */
const useNameplateStyle = (
  content: RefObject<HTMLElement | null> | undefined,
  nameplate: APINameplateData | null | undefined,
  hovered: boolean,
  selected: boolean,
  placement: NameplatePlacement,
) => {
  const { theme } = useThemeContext();
  const background = useMemo(
    () =>
      nameplate == null
        ? null
        : getBackground(getNameplatePalette(nameplate.palette), theme === 'light', hovered, selected, placement),
    [nameplate, theme, hovered, selected, placement],
  );
  const [width, setWidth] = useState<number | null>(null);
  const isMemberList = placement === NameplatePlacements.MEMBER_LIST;
  const hasBackground = background != null;
  useEffect(() => {
    const element = content?.current;
    if (!hasBackground || element == null) return;
    const observer = new ResizeObserver((entries) => {
      setWidth(entries[0]!.contentRect.width + (isMemberList ? 10 : -5));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [content, hasBackground, isMemberList]);
  const style: CSSProperties = {};
  if (background != null) {
    style.background = background;
    if (width != null)
      style.maskImage = `linear-gradient(to right, rgba(0, 0, 0, .3) ${width}px, rgba(0, 0, 0, 1) ${width + 50}px)`;
  }
  return style;
};

export interface NameplateProps {
  /** The user's or member's `collectibles.nameplate`. */
  nameplate: APINameplateData | null | undefined;
  /** Hovering plays the animation and deepens the tint. */
  hovered?: boolean;
  /** Selected rows play it too and get the strongest tint. */
  selected?: boolean;
  /** The row's content, which the art fades in after. */
  content?: RefObject<HTMLElement | null>;
  placement: NameplatePlacement;
}

/**
 * A nameplate collectible behind a row: the palette's tint and the art on the right, which plays while the row is
 * hovered or selected (in a focused window, without reduced motion).
 */
export const Nameplate = ({ nameplate, hovered = false, selected = false, content, placement }: NameplateProps) => {
  const style = useNameplateStyle(content, nameplate, hovered, selected, placement);
  const windowFocused = useIsWindowFocused();
  const { reducedMotion } = useContext(AccessibilityPreferencesContext);
  const animate = windowFocused && !reducedMotion.enabled && (hovered || selected);
  // A nameplate that shows up after the first render fades in.
  const [fadeIn, setFadeIn] = useState(nameplate == null);
  if (nameplate == null && !fadeIn) setFadeIn(true);
  if (nameplate == null) return null;
  return (
    <div
      className={clsx(styles.container, {
        [styles.fadeIn!]: fadeIn,
        [styles.fitInAccount!]: placement === NameplatePlacements.ACCOUNT,
      })}
      style={{ background: style.background }}
      aria-hidden
    >
      <NameplateAsset
        nameplate={nameplate}
        className={clsx(styles.img, {
          [styles.hover!]: hovered,
          [styles.selected!]: selected,
          [styles.account!]: placement === NameplatePlacements.ACCOUNT,
          [styles.preview!]: placement === NameplatePlacements.PREVIEW,
          [styles.mini_preview!]: placement === NameplatePlacements.MINI_PREVIEW,
          [styles.channel!]: placement === NameplatePlacements.CHANNEL,
        })}
        style={{ maskImage: style.maskImage }}
        animate={animate}
        loop={animate && hovered}
      />
    </div>
  );
};

Nameplate.displayName = 'Nameplate';
