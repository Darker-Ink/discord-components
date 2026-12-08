import { useRef, useState, type ReactNode } from 'react';
import { Anchor, AvatarSizes, Button, Clickable, StackedAvatars, Text, Tooltip } from '@discord-mana/components';
import { CircleInformationIcon } from '@discord-mana/icons';
import { getDefaultAvatarURL, useMessageResolvers, type APIResolvedUser } from '../MessageComponents/resolvers';
import { RelationshipTypes } from '../UserProfile/types';
import { OverflowTooltipText } from '../UserProfile/OverflowTooltipText';
import { GuildHeaderBadge } from '../GuildProfile/GuildBadge';
import { GuildProfilePopoutContainer } from '../GuildProfile/GuildProfilePopout';
import { useGuildProfileViewerState } from '../GuildProfile/GuildProfileCTA';
import { GuildPremiumTiers } from '../GuildProfile/types';
import { useLinkEmbedI18n, type LinkEmbedI18n } from '../CodedLinks/linkEmbedI18n';
import { InviteFlags, type APIInvite, type APIInviteRecipient } from '../CodedLinks/types';
import { InviteButton } from './InviteButton';
import { InviteResolving } from './InviteStates';
import styles from './InviteEmbed.module.css';

const CHANNEL_TYPES = {
  GUILD_VOICE: 2,
  GROUP_DM: 3,
  ANNOUNCEMENT_THREAD: 10,
  PUBLIC_THREAD: 11,
  PRIVATE_THREAD: 12,
  GUILD_STAGE_VOICE: 13,
};
const GUILD_HUB = 'HUB';

const isVoiceOrThread = (type: number) =>
  type === CHANNEL_TYPES.GUILD_VOICE ||
  type === CHANNEL_TYPES.GUILD_STAGE_VOICE ||
  type === CHANNEL_TYPES.ANNOUNCEMENT_THREAD ||
  type === CHANNEL_TYPES.PUBLIC_THREAD ||
  type === CHANNEL_TYPES.PRIVATE_THREAD;

/** The client's user tag: the username, with `#discriminator` for legacy accounts. */
const getUserTag = (user: APIResolvedUser) =>
  user.discriminator != null && user.discriminator !== '0' ? `${user.username}#${user.discriminator}` : user.username;

export interface FriendInviteProps {
  invite: APIInvite;
  /** The viewer's id: their own link has a disabled button. */
  currentUserId?: string | null;
  /** The inviter is already a friend (defaults to the `getRelationshipType` resolver). */
  isFriend?: boolean;
  submitting?: boolean;
  /** Add Friend. */
  onAcceptInvite?: () => unknown;
  /** Send a Message, when the inviter is already a friend. */
  onOpenPrivateChannel?: () => unknown;
}

/** A friend link: the inviter's avatar and name with Add Friend (or Send a Message for friends). */
export const FriendInvite = ({
  invite,
  currentUserId,
  isFriend: isFriendProp,
  submitting = false,
  onAcceptInvite,
  onOpenPrivateChannel,
}: FriendInviteProps) => {
  const i18n = useLinkEmbedI18n();
  const resolvers = useMessageResolvers();
  const inviter = invite.inviter;
  const isOwn = inviter != null && inviter.id === currentUserId;
  const isFriend =
    isFriendProp ?? (inviter != null && resolvers.getRelationshipType?.(inviter.id) === RelationshipTypes.FRIEND);
  if (inviter == null) return null;
  const onClick = isFriend ? onOpenPrivateChannel : onAcceptInvite;
  let text = i18n.ADD_FRIEND;
  let variant: 'active' | 'secondary' = 'active';
  if (isFriend) {
    text = i18n.SEND_A_MESSAGE;
    variant = 'secondary';
  } else if (isOwn) variant = 'secondary';
  const onClickInfo = isFriend && onClick != null ? () => void onClick() : undefined;
  return (
    <InviteButton>
      <InviteButton.Header text={isOwn ? i18n.FRIEND_INVITE_HEADER_OWN : i18n.FRIEND_INVITE_HEADER} />
      <InviteButton.Body>
        <div className={styles.headerLine}>
          <InviteButton.Icon user={inviter} onClick={onClickInfo} />
          <InviteButton.Info title={inviter.username} onClick={onClickInfo}>
            {getUserTag(inviter)}
          </InviteButton.Info>
        </div>
        {onClick != null && (
          <Button onClick={() => void onClick()} text={text} loading={submitting} disabled={isOwn} variant={variant} />
        )}
      </InviteButton.Body>
    </InviteButton>
  );
};

FriendInvite.displayName = 'FriendInvite';

const getRecipientName = (recipient: APIResolvedUser) =>
  recipient.global_name != null && recipient.global_name !== '' ? recipient.global_name : recipient.username;

const getGroupName = (i18n: LinkEmbedI18n, names: string[]) => {
  const named = names.filter((name) => name !== '');
  if (named.length === 0) return i18n.UNNAMED;
  if (named.length === 1) return named[0]!;
  if (named.length === 2) return i18n.TWO_NAMES(named[0]!, named[1]!);
  if (named.length === 3) return i18n.THREE_NAMES(named[0]!, named[1]!, named[2]!);
  return i18n.NAMES_AND_OTHERS(named[0]!, named[1]!);
};

export interface GroupDMInviteProps {
  invite: APIInvite;
  /** The viewer sent the invite. */
  isOwnInvite?: boolean;
  /** The viewer is already in the group (defaults to `resolveChannel` knowing the channel). */
  isMember?: boolean;
  submitting?: boolean;
  /** Join Group DM. */
  onAcceptInvite?: () => unknown;
  /** Clicking the group's icon or name when the viewer is already in it. */
  onTransitionToInviteChannel?: () => unknown;
}

/** A group DM invite: the group's icon, name, member count and avatars, with Join Group DM (or Joined). */
export const GroupDMInvite = ({
  invite,
  isOwnInvite = false,
  isMember: isMemberProp,
  submitting = false,
  onAcceptInvite,
  onTransitionToInviteChannel,
}: GroupDMInviteProps) => {
  const i18n = useLinkEmbedI18n();
  const resolvers = useMessageResolvers();
  const channel = invite.channel;
  const knownChannel = channel != null ? resolvers.resolveChannel?.(channel.id) : null;
  const isMember = isMemberProp ?? knownChannel != null;
  if (channel == null) return <InviteResolving />;
  // Like the client: members of a group the viewer is in come from the user store (with the viewer last); the
  // invite's own list only has usernames, so users the store doesn't know show those.
  const currentUser = resolvers.getCurrentUser?.();
  const recipients: APIResolvedUser[] =
    knownChannel != null
      ? [
          ...(knownChannel.recipients ?? []).map((recipient) => resolvers.resolveUser?.(recipient.id) ?? recipient),
          ...(currentUser != null ? [currentUser] : []),
        ]
      : (channel.recipients ?? []).map(
          (recipient: APIInviteRecipient): APIResolvedUser =>
            (recipient.id != null ? resolvers.resolveUser?.(recipient.id) : null) ?? {
              id: recipient.id ?? '0',
              username: recipient.username,
              avatar: recipient.avatar ?? null,
            },
        );
  const title =
    channel.name != null && channel.name !== ''
      ? channel.name
      : getGroupName(
          i18n,
          recipients.map((recipient) => getRecipientName(recipient)),
        );
  const onClick = isMember ? onTransitionToInviteChannel : onAcceptInvite;
  const onClickJoined = isMember && onClick != null ? () => void onClick() : undefined;
  const users = recipients.map((user) => ({
    ...user,
    getAvatarURL: (_guildId: string | null | undefined, size: number) =>
      resolvers.getAvatarURL?.(user, size) ?? getDefaultAvatarURL(user, size),
  }));
  const memberCount = i18n.MEMBERS(recipients.length);
  return (
    <InviteButton className={styles.inviteEmbed}>
      <Text variant="body-sm/medium" color="text-muted" className={styles.inviteEmbedTitle} lineClamp={1}>
        {isOwnInvite ? i18n.GROUP_DM_INVITE_HEADER_OWN : i18n.GROUP_DM_INVITE_HEADER}
      </Text>
      <InviteButton.Body>
        <div className={`${styles.headerLine} ${styles.inviteEmbedHeaderLine}`}>
          {channel.icon != null && (
            <InviteButton.Icon channel={channel} onClick={onClickJoined} channelIconSize={AvatarSizes.SIZE_48} />
          )}
          <InviteButton.Info
            title={<OverflowTooltipText>{title}</OverflowTooltipText>}
            onClick={onClickJoined}
            titleVariant="heading-sm/medium"
            detailVariant="body-sm/medium"
          >
            <div className={styles.inviteMemberRow}>
              {users.length > 0 ? (
                <Clickable className={styles.inviteMemberCount}>{memberCount}</Clickable>
              ) : (
                memberCount
              )}
            </div>
          </InviteButton.Info>
          {users.length > 0 && (
            <StackedAvatars
              className={styles.inviteEmbedAvatars}
              users={users}
              maxUsers={3}
              size={AvatarSizes.SIZE_32}
              channelId={channel.id}
            />
          )}
        </div>
        {onClick != null && (
          <Button
            onClick={() => void onClick()}
            loading={submitting}
            disabled={isMember}
            variant={isMember ? 'secondary' : 'active'}
            text={isMember ? i18n.JOINED : i18n.JOIN_GROUP_DM}
            fullWidth
          />
        )}
      </InviteButton.Body>
    </InviteButton>
  );
};

GroupDMInvite.displayName = 'GroupDMInvite';

const getGuildInviteHeader = (
  i18n: LinkEmbedI18n,
  {
    isVoiceChannel,
    isHubGuild,
    isOwnInvite,
    isGuest,
    isStage,
  }: { isVoiceChannel: boolean; isHubGuild: boolean; isOwnInvite: boolean; isGuest: boolean; isStage: boolean },
) => {
  if (isVoiceChannel) {
    if (isOwnInvite)
      return isStage
        ? i18n.INVITE_HEADER_STAGE_OWN
        : isGuest
          ? i18n.INVITE_HEADER_VOICE_GUEST_OWN
          : i18n.INVITE_HEADER_VOICE_OWN;
    return isStage ? i18n.INVITE_HEADER_STAGE : isGuest ? i18n.INVITE_HEADER_VOICE_GUEST : i18n.INVITE_HEADER_VOICE;
  }
  if (isHubGuild) return isOwnInvite ? i18n.INVITE_HEADER_HUB_OWN : i18n.INVITE_HEADER_HUB;
  return isOwnInvite ? i18n.INVITE_HEADER_SERVER_OWN : i18n.INVITE_HEADER_SERVER;
};

export interface GuildInviteProps {
  invite: APIInvite;
  isOwnInvite?: boolean;
  /** The viewer is a member of the server (defaults to the `getGuildViewerState` resolver). */
  isMember?: boolean;
  submitting?: boolean;
  /** Join, Join Voice and Join Stage. */
  onAcceptInvite?: () => unknown;
  /** Joined: the viewer is already a member. */
  onTransitionToInviteChannel?: () => unknown;
  /** "Join here" under a Hub invite. */
  onJoinHub?: () => void;
}

/**
 * The compact server invite the client keeps for Hubs and voice channels: splash, header, icon, name (which opens
 * the server's profile), member counts or channel, and the Join button.
 */
export const GuildInvite = ({
  invite,
  isOwnInvite = false,
  isMember: isMemberProp,
  submitting = false,
  onAcceptInvite,
  onTransitionToInviteChannel,
  onJoinHub,
}: GuildInviteProps) => {
  const i18n = useLinkEmbedI18n();
  const viewerState = useGuildProfileViewerState(invite.guild?.id ?? '', undefined);
  const nameRef = useRef<HTMLDivElement>(null);
  const [showProfile, setShowProfile] = useState(false);
  const guild = invite.guild;
  if (guild == null) return <InviteResolving />;
  const isMember = isMemberProp ?? viewerState?.isMember === true;
  const channel = invite.channel ?? null;
  const isStage = channel?.type === CHANNEL_TYPES.GUILD_STAGE_VOICE;
  const isGuest = ((invite.flags ?? 0) & InviteFlags.IS_GUEST_INVITE) !== 0;
  const isVoice = channel != null && isVoiceOrThread(channel.type);
  const isHub = guild.features?.includes(GUILD_HUB) === true;
  const badgeGuild = {
    id: guild.id,
    features: guild.features ?? [],
    premiumTier: guild.premium_tier ?? GuildPremiumTiers.NONE,
    premiumSubscriberCount: guild.premium_subscription_count ?? 0,
  };
  const header = getGuildInviteHeader(i18n, {
    isVoiceChannel: isVoice,
    isOwnInvite,
    isGuest,
    // The client reads this before it falls back to the invite's server, so only members see "a Hub".
    isHubGuild: isHub && isMember,
    isStage,
  });
  let title: ReactNode = (
    <span className={styles.infoTitle}>
      <GuildProfilePopoutContainer
        guildId={guild.id}
        name={guild.name}
        shouldShow={showProfile}
        onRequestClose={() => setShowProfile(false)}
        targetElementRef={nameRef}
      >
        {() => <InviteButton.GuildName guild={guild} ref={nameRef} />}
      </GuildProfilePopoutContainer>
      <span className={styles.infoBadge}>
        <GuildHeaderBadge guild={badgeGuild} disableBoostClick />
      </span>
    </span>
  );
  let detail: ReactNode = null;
  const memberCount = invite.approximate_member_count;
  const presenceCount = invite.approximate_presence_count;
  if (isVoice) {
    title = <InviteButton.Channel channel={channel} />;
    detail = (
      <span className={styles.infoTitle}>
        {i18n.IN_GUILD(guild.name)}
        <span className={styles.infoBadge}>
          <GuildHeaderBadge guild={badgeGuild} />
        </span>
      </span>
    );
  } else if ((memberCount != null && memberCount >= 5) || (presenceCount != null && presenceCount > 0))
    detail = <InviteButton.Data members={memberCount} membersOnline={presenceCount} />;
  else if (channel != null) detail = <InviteButton.Channel channel={channel} guild={guild} />;
  const onClick = isMember ? onTransitionToInviteChannel : onAcceptInvite;
  return (
    <InviteButton>
      <InviteButton.GuildSplash guild={guild} />
      <InviteButton.Header
        text={header}
        extra={
          isGuest ? (
            <Tooltip asContainer text={i18n.GUEST_INVITE_INFO}>
              <CircleInformationIcon size="md" color="currentColor" className={styles.infoIcon} />
            </Tooltip>
          ) : undefined
        }
      />
      <InviteButton.Body>
        <div className={styles.headerLine}>
          <InviteButton.Icon guild={guild} />
          <InviteButton.Info title={title} onClick={() => setShowProfile(true)}>
            {detail}
          </InviteButton.Info>
        </div>
        {onClick != null && (
          <div className={styles.buttonContainer}>
            <Button
              onClick={() => void onClick()}
              loading={submitting}
              variant="active"
              fullWidth={isVoice}
              text={isVoice ? (isStage ? i18n.JOIN_STAGE : i18n.JOIN_VOICE) : isMember ? i18n.JOINED : i18n.JOIN}
            />
          </div>
        )}
      </InviteButton.Body>
      {isHub && (
        <>
          <div className={styles.separator} />
          <Text variant="body-sm/normal" color="text-default">
            {i18n.HUB_JOIN_DIFFERENT_SCHOOL}
            {onJoinHub != null && (
              <>
                {' '}
                <Anchor onClick={onJoinHub}>{i18n.HUB_JOIN_HERE}</Anchor>
              </>
            )}
          </Text>
        </>
      )}
    </InviteButton>
  );
};

GuildInvite.displayName = 'GuildInvite';
