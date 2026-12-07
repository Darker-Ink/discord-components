import { useEffect, useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import { Mask, MaskIDs, tokens, useToken } from '@discord-mana/components';
import { useImagePalette } from '../UserProfile/theme';
import { ClanGuildIcon } from './ClanGuildIcon';
import { GuildFeatures, getGuildProfileBannerGradient, isDataURL, type GuildProfileRecord } from './guildProfileUtils';
import { GuildProfileBody } from './GuildProfileBody';
import { GuildProfileCTA, useGuildProfileViewerState } from './GuildProfileCTA';
import { GuildProfileHeader } from './GuildProfileHeader';
import { useGuildProfileAssets, type GuildProfileViewerState } from './resolvers';
import styles from './GuildProfile.module.css';

/** The banner's default color (`GUILD_PROFILE_BANNER_BACKGROUND_DEFAULT`) in the current theme. */
export const useGuildProfileBannerDefaultColor = () => useToken(tokens.colors.GUILD_PROFILE_BANNER_BACKGROUND_DEFAULT);

/** The banner image of a `DISCOVERABLE` server, as a CSS background. */
export const useGuildProfileBannerBackground = (profile: GuildProfileRecord) => {
  const assets = useGuildProfileAssets();
  const banner = profile.customBanner;
  if (banner == null || !profile.features.includes(GuildFeatures.DISCOVERABLE)) return null;
  if (isDataURL(banner)) return `url(${banner}) center / cover`;
  const ratio = typeof window !== 'undefined' ? (window.devicePixelRatio ?? 1) : 1;
  const url = assets.guildDiscoverySplashURL({ guildId: profile.id, splash: banner, size: 512 * ratio });
  return url != null ? `url(${url}) center / cover` : null;
};

/** The banner color without an image: the server's brand color, else its icon's main color. */
export const useGuildProfileBannerColor = ({
  profile,
  defaultColor,
  forceDefaultColor,
}: {
  profile: GuildProfileRecord;
  defaultColor: string;
  forceDefaultColor: boolean;
}) => {
  const assets = useGuildProfileAssets();
  const iconURL =
    forceDefaultColor || profile.icon == null
      ? null
      : isDataURL(profile.icon)
        ? profile.icon
        : assets.guildIconURL({ guildId: profile.id, icon: profile.icon, size: 64 });
  const fallbackRef = useRef(defaultColor);
  // eslint-disable-next-line react-hooks/refs
  const [color] = useImagePalette(iconURL, fallbackRef.current);
  useEffect(() => {
    fallbackRef.current = color!;
  }, [color]);
  return profile.icon == null ? defaultColor : color!;
};

const GuildProfileBannerColor = ({ profile, className }: { profile: GuildProfileRecord; className?: string }) => {
  const defaultColor = useGuildProfileBannerDefaultColor().hex();
  const iconColor = useGuildProfileBannerColor({
    profile,
    defaultColor,
    forceDefaultColor: profile.brandColorPrimary != null,
  });
  const color = profile.brandColorPrimary ?? iconColor;
  return (
    <div className={clsx(className, styles.banner)} style={{ background: getGuildProfileBannerGradient(color) }} />
  );
};

GuildProfileBannerColor.displayName = 'GuildProfileBannerColor';

/** The profile's banner: the discovery splash of `DISCOVERABLE` servers, else a gradient of its color. */
export const GuildProfileBanner = ({ profile, className }: { profile: GuildProfileRecord; className?: string }) => {
  const background = useGuildProfileBannerBackground(profile);
  if (background != null) return <div className={clsx(className, styles.banner)} style={{ background }} />;
  return <GuildProfileBannerColor profile={profile} className={className} />;
};

GuildProfileBanner.displayName = 'GuildProfileBanner';

/** The server's icon over the banner's edge. */
export const GuildProfileAvatar = ({ profile }: { profile: GuildProfileRecord }) => (
  <div className={styles.avatarContainer}>
    <Mask mask={MaskIDs.CLAN_ICON} width={70} height={70}>
      <div className={styles.avatarWrapper}>
        <ClanGuildIcon guildId={profile.id} guildName={profile.name} guildIcon={profile.icon} iconSize={64} />
      </div>
    </Mask>
  </div>
);

GuildProfileAvatar.displayName = 'GuildProfileAvatar';

export interface GuildProfileProps {
  profile: GuildProfileRecord;
  /** The viewer's standing with the server; defaults to the `getGuildViewerState` resolver. */
  viewerState?: GuildProfileViewerState | null;
  className?: string;
  /** Leaves out the button. */
  disableCTA?: boolean;
  /** Replaces the button. */
  CTAOverride?: ReactNode;
  /** Called once the button's action settles (the popout closes). */
  onClose?: () => void;
  disableGuildNameClick?: boolean;
  footer?: ReactNode;
}

/** A server's profile card: banner, icon, name, counts, description, games, traits and its button. */
export const GuildProfile = ({
  profile,
  viewerState,
  className,
  disableCTA,
  CTAOverride,
  onClose,
  disableGuildNameClick,
  footer,
}: GuildProfileProps) => {
  const state = useGuildProfileViewerState(profile.id, viewerState);
  let cta: ReactNode = null;
  if (CTAOverride != null) cta = CTAOverride;
  else if (disableCTA !== true) cta = <GuildProfileCTA profile={profile} viewerState={state} onComplete={onClose} />;
  return (
    <div className={clsx(styles.container, className)}>
      <GuildProfileBanner profile={profile} />
      <GuildProfileAvatar profile={profile} />
      <GuildProfileHeader
        profile={profile}
        isMember={state?.isMember === true}
        disableGuildNameClick={disableGuildNameClick}
      />
      <GuildProfileBody profile={profile} />
      {cta != null && <div className={styles.buttonContainer}>{cta}</div>}
      {footer}
    </div>
  );
};

GuildProfile.displayName = 'GuildProfile';
