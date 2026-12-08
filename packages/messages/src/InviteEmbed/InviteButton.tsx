import { createElement, useState, type CSSProperties, type MouseEventHandler, type ReactNode, type Ref } from 'react';
import clsx from 'clsx';
import {
  Avatar,
  AvatarSizes,
  Clickable,
  Flex,
  FlexDirection,
  FlexJustify,
  getAvatarSize,
  GuildIcon,
  Heading,
  Text,
  type AvatarSize,
  type TextVariant,
} from '@discord-mana/components';
import { EnvelopeIcon } from '@discord-mana/icons';
import {
  CDN_URL,
  getDefaultAvatarURL,
  getImageSize,
  useMessageResolvers,
  type APIResolvedUser,
} from '../MessageComponents/resolvers';
import { getChannelIcon } from '../MessageComponents/SearchableSelect';
import { useGuildProfileAssets } from '../GuildProfile/resolvers';
import { useLinkEmbedI18n } from '../CodedLinks/linkEmbedI18n';
import type { APIGuildTemplate, APIInviteChannel, APIInviteGuild } from '../CodedLinks/types';
import styles from './InviteButton.module.css';

export interface InviteButtonHeaderProps {
  text: ReactNode;
  extra?: ReactNode;
}

const InviteButtonHeader = ({ text, extra }: InviteButtonHeaderProps) => (
  <Heading variant="heading-sm/semibold" className={styles.header}>
    {text}
    {extra}
  </Heading>
);

InviteButtonHeader.displayName = 'InviteButton.Header';

export interface InviteButtonBodyProps {
  /** Draws the shimmering placeholder of an invite that's still loading. */
  resolving?: boolean;
  children?: ReactNode;
}

const InviteButtonBody = ({ resolving, children }: InviteButtonBodyProps) => (
  <div className={styles.content}>
    {resolving ? (
      <div className={styles.resolvingWrapper}>
        <div className={styles.resolving}>
          <div className={styles.resolvingBackground} />
        </div>
        <div className={styles.resolvingFakeButton}>
          <div className={styles.resolvingBackground} />
        </div>
      </div>
    ) : (
      children
    )}
  </div>
);

InviteButtonBody.displayName = 'InviteButton.Body';

/** A group DM's name as the client shows it: its name, else its members' names. */
export const getInviteChannelName = (channel: APIInviteChannel | null | undefined) => {
  if (channel == null) return '';
  if (channel.name != null && channel.name !== '') return channel.name;
  return (channel.recipients ?? []).map((recipient) => recipient.global_name ?? recipient.username).join(', ');
};

const useChannelIconURL = () => {
  const resolvers = useMessageResolvers();
  return (channel: APIInviteChannel, size: number) => {
    if (channel.icon == null) return null;
    const options = { channelId: channel.id, icon: channel.icon, size };
    return (
      resolvers.getChannelIconURL?.(options) ??
      `${CDN_URL}/channel-icons/${channel.id}/${channel.icon}.png?size=${getImageSize(size)}`
    );
  };
};

export interface InviteButtonIconProps {
  guild?: APIInviteGuild | null;
  channel?: APIInviteChannel | null;
  user?: APIResolvedUser | null;
  onClick?: MouseEventHandler<HTMLElement>;
  /** The envelope of an invite that's expired or invalid. */
  expired?: boolean;
  className?: string;
  channelIconSize?: AvatarSize;
}

const InviteButtonIcon = ({
  guild,
  channel,
  onClick,
  expired = false,
  user,
  className,
  channelIconSize = AvatarSizes.SIZE_56,
}: InviteButtonIconProps) => {
  const resolvers = useMessageResolvers();
  const assets = useGuildProfileAssets();
  const channelIconURL = useChannelIconURL();
  if (expired)
    return (
      <div className={styles.guildIconExpired}>
        <EnvelopeIcon size="custom" width={26} height={26} color="currentColor" />
      </div>
    );
  const hasImage = guild == null || guild.icon != null;
  const iconClassName = clsx(
    hasImage
      ? onClick != null
        ? styles.guildIconImageJoined
        : styles.guildIconImage
      : onClick != null
        ? styles.guildIconJoined
        : styles.guildIcon,
    className,
  );
  const label = getInviteChannelName(channel);
  if (guild != null)
    return (
      <GuildIcon
        onClick={onClick}
        active
        guild={guild}
        className={iconClassName}
        iconSrc={guild.icon != null ? assets.guildIconURL({ guildId: guild.id, icon: guild.icon, size: 50 }) : null}
      />
    );
  if (channel != null)
    return (
      <Avatar
        onClick={onClick}
        src={channelIconURL(channel, getAvatarSize(channelIconSize))}
        size={channelIconSize}
        className={iconClassName}
        aria-label={label}
      />
    );
  if (user != null)
    return (
      <Avatar
        onClick={onClick}
        src={resolvers.getAvatarURL?.(user, 56) ?? getDefaultAvatarURL(user, 56)}
        size={AvatarSizes.SIZE_56}
        className={iconClassName}
        aria-label={label}
      />
    );
  return null;
};

InviteButtonIcon.displayName = 'InviteButton.Icon';

export interface InviteButtonInfoProps {
  title: ReactNode;
  titleId?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  expired?: boolean;
  children?: ReactNode;
  titleVariant?: TextVariant;
  detailVariant?: TextVariant;
}

const InviteButtonInfo = ({
  title,
  titleId,
  onClick,
  expired,
  children,
  titleVariant = 'heading-sm/semibold',
  detailVariant = 'body-sm/normal',
}: InviteButtonInfoProps) => {
  const heading = (
    <Heading
      id={titleId}
      variant={titleVariant}
      className={clsx(
        expired
          ? styles.inviteDestinationExpired
          : onClick != null
            ? styles.inviteDestinationJoined
            : styles.inviteDestination,
        { [styles.inviteDestinationMedium]: titleVariant === 'heading-sm/medium' },
      )}
    >
      {title}
    </Heading>
  );
  return (
    <Flex className={styles.guildInfo} direction={FlexDirection.VERTICAL} justify={FlexJustify.CENTER}>
      {onClick == null ? heading : <Clickable onClick={onClick}>{heading}</Clickable>}
      <Text tag="strong" className={styles.guildDetail} variant={detailVariant}>
        {children}
      </Text>
    </Flex>
  );
};

InviteButtonInfo.displayName = 'InviteButton.Info';

export interface InviteButtonDataProps {
  membersOnline?: number | null;
  members?: number | null;
}

const InviteButtonData = ({ membersOnline, members }: InviteButtonDataProps) => {
  const i18n = useLinkEmbedI18n();
  return (
    <div className={styles.statusCounts}>
      {membersOnline != null && membersOnline > 0 && (
        <div className={styles.statusWrapper}>
          <i className={styles.statusOnline} />
          <span className={styles.count}>{i18n.MEMBERS_ONLINE(membersOnline)}</span>
        </div>
      )}
      {members != null && (
        <div className={styles.statusWrapper}>
          <i className={styles.statusOffline} />
          <span className={styles.count}>{i18n.MEMBERS(members)}</span>
        </div>
      )}
    </div>
  );
};

InviteButtonData.displayName = 'InviteButton.Data';

export interface InviteButtonChannelProps {
  channel?: APIInviteChannel | null;
  guild?: APIInviteGuild | null;
}

const InviteButtonChannel = ({ channel }: InviteButtonChannelProps) => {
  const Icon = channel != null ? getChannelIcon(channel) : null;
  if (channel == null || Icon == null) return null;
  return (
    <div className={styles.channel}>
      {createElement(Icon, {
        className: styles.channelIcon,
        color: 'currentColor',
        size: 'custom',
        width: 20,
        height: 20,
      })}
      <span className={styles.channelName}>{getInviteChannelName(channel)}</span>
    </div>
  );
};

InviteButtonChannel.displayName = 'InviteButton.Channel';

const InviteButtonGuildSplash = ({ guild }: { guild: APIInviteGuild }) => {
  const resolvers = useMessageResolvers();
  const [loaded, setLoaded] = useState(false);
  if (guild.splash == null) return null;
  const ratio = typeof window !== 'undefined' ? (window.devicePixelRatio ?? 1) : 1;
  const options = { guildId: guild.id, splash: guild.splash, size: 400 * ratio };
  const src =
    resolvers.getGuildSplashURL?.(options) ??
    `${CDN_URL}/splashes/${guild.id}/${guild.splash}.jpg?size=${getImageSize(400)}`;
  return (
    <div className={styles.inviteSplash}>
      <img
        src={src}
        alt=""
        className={clsx(styles.inviteSplashImage, { [styles.inviteSplashImageLoaded]: loaded })}
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
};

InviteButtonGuildSplash.displayName = 'InviteButton.GuildSplash';

const InviteButtonGuildName = ({ guild, ref }: { guild: Pick<APIInviteGuild, 'name'>; ref?: Ref<HTMLDivElement> }) => (
  <div className={styles.guildNameWrapper} ref={ref}>
    <span className={styles.guildName}>{guild.name}</span>
  </div>
);

InviteButtonGuildName.displayName = 'InviteButton.GuildName';

const InviteButtonGuildTemplateName = ({ guildTemplate }: { guildTemplate: APIGuildTemplate }) => (
  <div className={styles.guildNameWrapper}>
    <span className={styles.guildName}>{guildTemplate.serialized_source_guild?.name}</span>
  </div>
);

InviteButtonGuildTemplateName.displayName = 'InviteButton.GuildTemplateName';

export interface InviteButtonProps {
  children?: ReactNode;
  className?: string;
  containerRef?: Ref<HTMLDivElement>;
  role?: string;
  'aria-labelledby'?: string;
  style?: CSSProperties;
}

/** The card the client draws for invite and server template links: a header line and a body. */
export const InviteButton = ({
  children,
  className,
  containerRef,
  role,
  'aria-labelledby': ariaLabelledBy,
}: InviteButtonProps) => (
  <div ref={containerRef} className={clsx(styles.wrapper, className)} role={role} aria-labelledby={ariaLabelledBy}>
    {children}
  </div>
);

InviteButton.displayName = 'InviteButton';
InviteButton.Header = InviteButtonHeader;
InviteButton.Body = InviteButtonBody;
InviteButton.Icon = InviteButtonIcon;
InviteButton.Info = InviteButtonInfo;
InviteButton.Data = InviteButtonData;
InviteButton.Channel = InviteButtonChannel;
InviteButton.GuildSplash = InviteButtonGuildSplash;
InviteButton.GuildName = InviteButtonGuildName;
InviteButton.GuildTemplateName = InviteButtonGuildTemplateName;
