import { memo, useMemo, useRef, useState, type MouseEventHandler, type ReactNode, type Ref } from 'react';
import clsx from 'clsx';
import { Clickable, H, Tooltip, type PopoutTriggerProps } from '@discord-mana/components';
import { BellZIcon } from '@discord-mana/icons';
import { useMessageActions } from '../MessageComponents/MessageActions';
import {
  createResolver,
  useMessageResolvers,
  type APIResolvedUser,
  type Resolver,
} from '../MessageComponents/resolvers';
import { MessageGuildTagChip, UserGuildTag } from '../UserProfile/GuildTag';
import { getAvatarDecoration } from '../UserProfile/profile';
import { useProfileAssets } from '../UserProfile/resolvers';
import { useDecorationAnimation } from '../UserProfile/UserProfileAvatar';
import { UserPopoutContainer } from '../UserProfile/UserPopoutContainer';
import { BotTag, BotTagTypes } from './BotTag';
import { useMessageI18n } from './messageI18n';
import { MessageTimestamp } from './MessageTimestamp';
import { MessageFlags, USER_MESSAGE_TYPES, type APIMessage } from './types';
import styles from './Message.module.css';
import silentStyles from './SilentMessage.module.css';

export const getMessageUsernameId = (message: Pick<APIMessage, 'id'>) => `message-username-${message.id}`;
export const getMessageTimestampId = (message: Pick<APIMessage, 'id'>) => `message-timestamp-${message.id}`;
export const getMessageContentId = (message: Pick<APIMessage, 'id'>) => `message-content-${message.id}`;
export const getMessageAccessoriesId = (message: Pick<APIMessage, 'id'>) => `message-accessories-${message.id}`;
export const getMessageReplyContextId = (message: Pick<APIMessage, 'id'>) => `message-reply-context-${message.id}`;
export const getMessageReactionsId = (message: Pick<APIMessage, 'id'>) => `message-reactions-${message.id}`;

export const hasFlag = (flags: number | null | undefined, flag: number) => ((flags ?? 0) & flag) === flag;

/** System messages (joins, boosts, pins…) have no header and render through their own layouts. */
export const isSystemMessage = (message: Pick<APIMessage, 'type'>) => !USER_MESSAGE_TYPES.has(message.type);

export interface MessageAuthor {
  nick: string;
  colorString: string | null;
}

const toHex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

/** The author's display name and role color (nickname, global name, then username). */
export const getMessageAuthor = (
  user: APIResolvedUser | null | undefined,
  resolver: Resolver,
  member?: { nick?: string | null; roles?: string[] } | null,
): MessageAuthor => {
  const name = user == null ? '???' : (user.global_name ?? user.username);
  if (user == null) return { nick: name, colorString: null };
  const guildMember = member ?? resolver.member(user.id);
  if (guildMember == null) return { nick: name, colorString: null };
  const colored = (guildMember.roles ?? [])
    .map((id) => resolver.role(id))
    .filter((role) => role != null && role.color !== 0)
    .sort((a, b) => (b!.position ?? 0) - (a!.position ?? 0));
  return { nick: guildMember.nick ?? name, colorString: colored.length > 0 ? toHex(colored[0]!.color) : null };
};

export const getBotTagType = (message: Pick<APIMessage, 'author'>) => {
  if (message.author.system) return BotTagTypes.SYSTEM_DM;
  if (message.author.bot) return BotTagTypes.BOT;
  return null;
};

/** The username and its decorations (the client's `MessageUsername`, cozy layout). */
export const MessageUsername = ({
  author,
  compact = false,
  systemTag,
  badges,
  guildTag,
  popoutProps,
  usernameRef,
  onClick,
  onContextMenu,
  className,
}: {
  author: MessageAuthor;
  compact?: boolean;
  systemTag?: ReactNode;
  badges?: ReactNode[];
  /** The author's server tag, after the name. */
  guildTag?: ReactNode;
  /** The trigger props of the user popout the name opens. */
  popoutProps?: Omit<PopoutTriggerProps, 'onClick'>;
  usernameRef?: Ref<HTMLElement>;
  onClick?: MouseEventHandler<HTMLElement>;
  onContextMenu?: MouseEventHandler<HTMLElement>;
  className?: string;
}) => (
  <>
    {systemTag != null && compact ? <> {systemTag} </> : null}
    <Clickable
      tag={popoutProps != null ? 'span' : undefined}
      innerRef={usernameRef}
      {...popoutProps}
      className={clsx(styles.username, { [styles.clickable]: popoutProps != null }, className)}
      style={author.colorString != null ? { color: author.colorString } : undefined}
      onClick={onClick}
      onContextMenu={onContextMenu}
      data-text={author.nick}
    >
      {author.nick}
    </Clickable>
    {guildTag}
    {badges != null && badges.length > 0 ? badges : null}
    {systemTag == null || compact ? null : systemTag}
  </>
);

MessageUsername.displayName = 'MessageUsername';

const SilentBadge = () => {
  const i18n = useMessageI18n();
  return (
    <Tooltip text={i18n.SILENT_MESSAGE}>
      <div className={silentStyles.badge}>
        <BellZIcon color="currentColor" size="custom" width="1rem" height="1rem" />
      </div>
    </Tooltip>
  );
};

SilentBadge.displayName = 'SilentBadge';

export interface MessageHeaderProps {
  message: APIMessage;
  author: MessageAuthor;
  hideTimestamp?: boolean;
  /** `aria-describedby` of the header (the reply context of a reply). */
  ariaDescribedBy?: string;
  onClickUsername?: MouseEventHandler<HTMLElement>;
  onClickAvatar?: MouseEventHandler<HTMLImageElement>;
  onContextMenu?: MouseEventHandler<HTMLElement>;
  className?: string;
  /** The compact message display: the time first, then the name and a colon, without the avatar. */
  compact?: boolean;
  /** Shows the compact time only on hover (follow-up messages of a group). */
  showTimestampOnHover?: boolean;
}

const AVATAR_SIZE = 80;
const DECORATION_TO_AVATAR_RATIO = 1.2;

/** The cozy header: avatar, username with its tags and badges, and the timestamp. */
export const MessageHeader = memo(
  ({
    message,
    author,
    hideTimestamp,
    ariaDescribedBy,
    onClickUsername,
    onClickAvatar,
    onContextMenu,
    className,
    compact = false,
    showTimestampOnHover = false,
  }: MessageHeaderProps) => {
    const resolvers = useMessageResolvers();
    const { renderUserPopout } = useMessageActions();
    const resolver = createResolver(resolvers, message.resolved);
    const user = resolver.user(message.author.id) ?? message.author;
    const avatarSrc = useMemo(() => resolver.avatarURL(user, AVATAR_SIZE), [resolver, user]);
    const assets = useProfileAssets();
    const [avatarHovered, setAvatarHovered] = useState(false);
    const canAnimateDecoration = useDecorationAnimation(avatarHovered);
    const decoration = getAvatarDecoration(
      user.avatar_decoration_data !== undefined ? user : message.author,
      message.member ?? resolver.member(message.author.id),
    );
    const decorationSrc =
      decoration != null
        ? assets.avatarDecorationURL({
            decoration,
            canAnimate: canAnimateDecoration,
            size: AVATAR_SIZE * DECORATION_TO_AVATAR_RATIO,
          })
        : null;
    const tagType = getBotTagType(message);
    const systemTag =
      tagType != null ? (
        <BotTag
          className={clsx(compact ? styles.botTagCompact : styles.botTagCozy, styles.botTag)}
          type={tagType}
          useRemSizes
        />
      ) : null;
    const badges = useMemo(
      () =>
        hasFlag(message.flags, MessageFlags.SuppressNotifications)
          ? [<SilentBadge key="suppress-notifications" />]
          : [],
      [message.flags],
    );
    const usernameId = getMessageUsernameId(message);
    const timestampId = getMessageTimestampId(message);
    const usernameRef = useRef<HTMLElement>(null);
    const avatarRef = useRef<HTMLImageElement>(null);
    // The built-in user popout is opt-in: it needs the profile data (or a popout of the app's own).
    const hasPopout = resolvers.getUserProfile != null || renderUserPopout != null;
    // The client knows a message's server from its channel.
    const guildId = message.guild_id ?? resolver.channel(message.channel_id)?.guild_id ?? null;
    const popoutProps = {
      user,
      guildId,
      channelId: message.channel_id,
      position: 'right' as const,
      clickTrap: true,
      renderPopout:
        renderUserPopout != null
          ? ({ closePopout }: { closePopout: () => void }) =>
              renderUserPopout({ user, guildId, channelId: message.channel_id, closePopout })
          : undefined,
    };
    const avatar = compact ? null : (
      <>
        <UserPopoutContainer {...popoutProps} targetElementRef={avatarRef}>
          {({ onClick: togglePopout, ...triggerProps }) => (
            <img
              ref={avatarRef}
              {...(hasPopout ? triggerProps : null)}
              onClick={
                hasPopout
                  ? (event) => {
                      onClickAvatar?.(event);
                      togglePopout(event);
                    }
                  : onClickAvatar
              }
              onContextMenu={onContextMenu}
              onMouseEnter={() => setAvatarHovered(true)}
              onMouseLeave={() => setAvatarHovered(false)}
              src={avatarSrc}
              aria-hidden
              className={clsx(styles.avatar, { [styles.clickable]: hasPopout || onClickAvatar != null })}
              alt=" "
            />
          )}
        </UserPopoutContainer>
        {decorationSrc != null && <img className={styles.avatarDecoration} src={decorationSrc} alt=" " aria-hidden />}
      </>
    );
    return (
      <>
        {avatar}
        <H
          className={clsx(styles.header, className)}
          aria-describedby={ariaDescribedBy}
          aria-labelledby={hideTimestamp ? usernameId : `${usernameId} ${timestampId}`}
        >
          {hideTimestamp !== true && compact ? (
            <MessageTimestamp
              id={timestampId}
              compact
              timestamp={message.timestamp}
              isVisibleOnlyOnHover={showTimestampOnHover}
              isInline={false}
            />
          ) : null}
          <span
            id={usernameId}
            className={clsx(styles.headerText, { [styles.hasBadges]: systemTag != null || badges.length > 0 })}
          >
            <UserPopoutContainer {...popoutProps} targetElementRef={usernameRef}>
              {({ onClick: togglePopout, ...triggerProps }) => (
                <MessageUsername
                  author={author}
                  compact={compact}
                  systemTag={systemTag}
                  guildTag={
                    <UserGuildTag
                      primaryGuild={
                        user.primary_guild !== undefined ? user.primary_guild : message.author.primary_guild
                      }
                      Component={MessageGuildTagChip}
                      className={styles.clanTagChiplet}
                    />
                  }
                  usernameRef={usernameRef}
                  popoutProps={hasPopout ? triggerProps : undefined}
                  onClick={
                    hasPopout
                      ? (event) => {
                          onClickUsername?.(event);
                          togglePopout(event);
                        }
                      : onClickUsername
                  }
                  onContextMenu={onContextMenu}
                />
              )}
            </UserPopoutContainer>
            {compact ? (
              <>
                <i className={styles.separator}>:</i>{' '}
              </>
            ) : null}
          </span>
          {hideTimestamp !== true && !compact ? (
            <MessageTimestamp id={timestampId} timestamp={message.timestamp} />
          ) : null}
          {badges.length > 0 ? <div className={styles.badgesContainer}>{badges}</div> : null}
        </H>
      </>
    );
  },
);

MessageHeader.displayName = 'MessageHeader';
