import { useContext, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import {
  AccessibilityPreferencesContext,
  Avatar,
  ClickableContainer,
  StatusBackdropColors,
  isThemeDark,
  useWindowFocused,
  type AvatarSize,
  type StatusType,
} from '@discord-mana/components';
import { useMediaContext } from '../media/MediaContext';
import { getAvatarDecoration, getPresenceStatus, PremiumTypes, type DisplayProfile } from './profile';
import { useProfileAssets } from './resolvers';
import { useUserProfileThemeContext } from './theme';
import type { APIAvatarDecorationData, APIPresence, APIProfileGuildMember, APIProfileUser } from './types';
import { useUserProfileI18n } from './userProfileI18n';
import styles from './UserProfileAvatar.module.css';

const PREMIUM_RANK: Record<number, number> = { 0: 0, 3: 1, 1: 2, 2: 3 };

/** Whether the window has focus, as media sees it (the app can override it). */
export const useIsWindowFocused = () => {
  const { isWindowFocused } = useMediaContext();
  const focused = useWindowFocused();
  return isWindowFocused ?? focused;
};

/** Animated avatars play while the window has focus (or only on hover), never with reduced motion. */
export const useAnimateOnHover = (animateOnHover = false) => {
  const [hovered, setHovered] = useState(false);
  const focused = useIsWindowFocused();
  const { reducedMotion } = useContext(AccessibilityPreferencesContext);
  const { gifAutoPlay } = useMediaContext();
  return {
    shouldAnimate: focused && (hovered || (!reducedMotion.enabled && !animateOnHover && gifAutoPlay)),
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
  };
};

/**
 * Avatar decorations animate like the avatar; with reduced motion they wait a second after the hover
 * starts.
 */
export const useDecorationAnimation = (hovered: boolean, onlyAnimateOnHoverOrFocus = false) => {
  const focused = useIsWindowFocused();
  const { reducedMotion } = useContext(AccessibilityPreferencesContext);
  const [canAnimate, setCanAnimate] = useState(false);
  const timeout = useRef<number | null>(null);
  useEffect(() => {
    if (timeout.current != null) window.clearTimeout(timeout.current);
    timeout.current = null;
    const animate = focused && (hovered || (!reducedMotion.enabled && !onlyAnimateOnHoverOrFocus));
    if (animate && reducedMotion.enabled) timeout.current = window.setTimeout(() => setCanAnimate(true), 1000);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    else setCanAnimate(animate);
  }, [focused, hovered, reducedMotion.enabled, onlyAnimateOnHoverOrFocus]);
  useEffect(
    () => () => {
      if (timeout.current != null) window.clearTimeout(timeout.current);
    },
    [],
  );
  return canAnimate;
};

export interface UserProfileAvatarProps {
  user: APIProfileUser;
  displayProfile: DisplayProfile | null | undefined;
  guildId?: string | null;
  member?: APIProfileGuildMember | null;
  presence?: APIPresence | null;
  avatarSize: 80 | 120;
  animateOnHover?: boolean;
  /** Shows this status instead of the presence's (previews). */
  previewStatus?: StatusType;
  /** Shows the online status on the avatar. Defaults to `true`. */
  showStatus?: boolean;
  avatarDecorationOverride?: APIAvatarDecorationData | null;
  /** Opens the full profile when the avatar is clicked. */
  onOpenProfile?: () => void;
  /** Opens the avatar in the media viewer (users with an uploaded avatar). */
  onOpenAvatar?: () => void;
  className?: string;
  imageAnimatingClassName?: string;
}

/** The big profile avatar over the banner, with its status and decoration. */
export const UserProfileAvatar = ({
  user,
  displayProfile,
  guildId,
  member,
  presence,
  avatarSize,
  animateOnHover = false,
  previewStatus,
  showStatus = true,
  avatarDecorationOverride,
  onOpenProfile,
  onOpenAvatar,
  className,
  imageAnimatingClassName,
}: UserProfileAvatarProps) => {
  const i18n = useUserProfileI18n();
  const { theme } = useUserProfileThemeContext();
  const assets = useProfileAssets();
  const avatarHover = useAnimateOnHover(animateOnHover);
  const [decorationHovered, setDecorationHovered] = useState(false);
  const canAnimateDecoration = useDecorationAnimation(decorationHovered, animateOnHover);
  const profileGuildId = displayProfile?.guildId ?? guildId;
  const memberAvatar = profileGuildId != null ? member?.avatar : null;
  const avatarSrc = assets.profileAvatarURL({
    user,
    guildId: profileGuildId,
    memberAvatar,
    canAnimate: avatarHover.shouldAnimate,
    size: avatarSize,
  });
  const decoration =
    avatarDecorationOverride !== undefined
      ? avatarDecorationOverride
      : getAvatarDecoration(user, profileGuildId != null ? member : null);
  const decorationSrc =
    decoration != null
      ? assets.avatarDecorationURL({ decoration, canAnimate: canAnimateDecoration, size: avatarSize * 1.2 })
      : null;
  const isPremium = (PREMIUM_RANK[displayProfile?.premiumType ?? 0] ?? 0) >= PREMIUM_RANK[PremiumTypes.TIER_2]!;
  const isWebhook = user.bot === true && user.discriminator === '0000';
  const { status, isMobileOnline, isVROnline } = getPresenceStatus(presence);
  const eventHandlers = {
    onMouseEnter: () => {
      avatarHover.onMouseEnter();
      setDecorationHovered(true);
    },
    onMouseLeave: () => {
      avatarHover.onMouseLeave();
      setDecorationHovered(false);
    },
  };
  const avatarProps = {
    src: avatarSrc,
    avatarDecoration: decorationSrc,
    size: `SIZE_${avatarSize}` as AvatarSize,
    'aria-label': user.username,
    status: !showStatus ? null : isWebhook ? 'unknown' : (previewStatus ?? status),
    statusBackdropColor:
      isPremium && !isWebhook ? (isThemeDark(theme) ? StatusBackdropColors.BLACK : StatusBackdropColors.WHITE) : null,
    isMobile: showStatus && isMobileOnline,
    isVR: showStatus && isVROnline,
    statusTooltip: true,
    statusTooltipDelay: 300,
  } as const;
  const openAvatar = user.avatar != null || memberAvatar != null ? onOpenAvatar : undefined;
  const avatarClassName = clsx(styles.avatar, className);
  if (onOpenProfile == null && openAvatar == null) {
    return (
      <div {...eventHandlers} className={avatarClassName}>
        <Avatar {...avatarProps} imageClassName={avatarHover.shouldAnimate ? imageAnimatingClassName : undefined} />
      </div>
    );
  }
  return (
    <ClickableContainer
      aria-label={openAvatar != null ? i18n.VIEW_PROFILE_PICTURE : i18n.VIEW_FULL_PROFILE}
      onMouseEnter={eventHandlers.onMouseEnter}
      onMouseLeave={eventHandlers.onMouseLeave}
      className={clsx(avatarClassName, styles.clickable)}
      focusProps={{ ringClassName: styles.focusRing }}
      onClick={() => (openAvatar != null ? openAvatar() : onOpenProfile?.())}
    >
      <Avatar
        {...avatarProps}
        imageClassName={clsx(styles.overlay, avatarHover.shouldAnimate && imageAnimatingClassName)}
      />
    </ClickableContainer>
  );
};

UserProfileAvatar.displayName = 'UserProfileAvatar';
