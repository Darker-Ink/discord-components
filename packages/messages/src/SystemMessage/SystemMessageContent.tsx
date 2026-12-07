import { Fragment, useMemo, type MouseEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  Anchor,
  Avatar,
  AvatarSizes,
  Badge,
  Button,
  Clickable,
  Text,
  tokens,
  useManaContext,
} from '@discord-mana/components';
import {
  BoostGemIcon,
  CheckmarkSmallIcon,
  CircleCheckIcon,
  CircleErrorIcon,
  ClockWarningIcon,
  HammerIcon,
  HandRequestSpeakIcon,
  MicrophoneArrowRightIcon,
  MusicIcon,
  PaintbrushThinIcon,
  PencilIcon,
  PinIcon,
  PollsIcon,
  RefreshIcon,
  ScreenXIcon,
  StageIcon,
  ThreadIcon,
  TicketIcon,
  TrashIcon,
  TrophyIcon,
  UserCheckIcon,
  UserMinusIcon,
  VoiceNormalIcon,
} from '@discord-mana/icons';
import { useMessageActions } from '../MessageComponents/MessageActions';
import {
  createResolver,
  useMessageResolvers,
  type APIResolvedChannel,
  type APIResolvedGuild,
  type MessageResolvers,
  type Resolver,
} from '../MessageComponents/resolvers';
import { Emoji } from '../Emoji/Emoji';
// Before the per-type styles, so they override the base system message styles as in the client.
import { SystemMessage } from './SystemMessage';
import markupStyles from '../markup/markup.module.css';
import { BotTag, BotTagTypes } from '../Message/BotTag';
import { MessageTimestamp } from '../Message/MessageTimestamp';
import { getBotTagType, getMessageAuthor, getMessageTimestampId, type MessageAuthor } from '../Message/MessageHeader';
import { getSnowflakeTimestamp } from '../Message/MessageContent';
import { MessageType, UndocumentedMessageType, type APIMessage, type APIUser } from '../Message/types';
import type { SystemMessageActions } from './SystemMessageActions';
// Before the layout's styles: in the client the layout's rules win over these (the Stage text color, the incident
// icon container's height).
import stageStyles from './StageSystemMessage.module.css';
import incidentStyles from './Incident.module.css';
import liveStyles from './LiveIndicator.module.css';
import lobbyStyles from './LobbyLink.module.css';
import { SystemMessageUsername } from './SystemMessageUsername';
import { useSystemMessageI18n, type Hook, type SystemMessageI18n } from './systemMessageI18n';
import { humanizeDuration } from './duration';
import { ROLE_SUBSCRIPTION_STICKERS, WELCOME_STICKERS, WelcomeSticker } from './WelcomeSticker';
import { cardNameHook, ThankYouCard, WelcomeCard } from './PurchaseCards';
import callIcon from './assets/call.svg';
import callMissedIcon from './assets/call-missed.svg';
import discoveryDisqualifiedIcon from './assets/discovery-disqualified.svg';
import discoveryRequalifiedIcon from './assets/discovery-requalified.svg';
import autoModAvatar from './assets/automod-avatar.png';
import joinIcon from './assets/join.svg';
import leaveIcon from './assets/leave.svg';
import headerStyles from '../Message/Message.module.css';
import illustrationStyles from '../media/Image/Illustration.module.css';
import boostStyles from './GuildBoost.module.css';
import ctaStyles from './CTAMessage.module.css';
import autoModAvatarStyles from './AutoModAvatar.module.css';
import discoveryStyles from './GuildDiscovery.module.css';
import pollStyles from './PollResult.module.css';
import pollMarkupStyles from './PollMarkup.module.css';
import threadIconStyles from './ThreadIcon.module.css';
import ticketIconStyles from './TicketIcon.module.css';
import welcomeStyles from './WelcomeCTA.module.css';

const ChannelTypes = { DM: 1, GROUP_DM: 3, ANNOUNCEMENT_THREAD: 10, PUBLIC_THREAD: 11, PRIVATE_THREAD: 12 } as const;
const FORUM_CHANNEL_TYPES = new Set([15, 16]);
const THREAD_CHANNEL_TYPES = new Set<number>([
  ChannelTypes.ANNOUNCEMENT_THREAD,
  ChannelTypes.PUBLIC_THREAD,
  ChannelTypes.PRIVATE_THREAD,
]);
/** The guild's system channel flag that turns off the sticker replies under joins. */
const SUPPRESS_JOIN_NOTIFICATION_REPLIES = 1 << 3;

/** Everything a system message renderer reads: the message, its channel and server, and the app's hooks. */
interface RendererProps {
  message: APIMessage;
  author: MessageAuthor;
  channel: APIResolvedChannel | null;
  guildId: string | null;
  guild: APIResolvedGuild | null;
  currentUserId: string | undefined;
  compact: boolean;
  resolver: Resolver;
  resolvers: MessageResolvers;
  actions: SystemMessageActions;
  i18n: SystemMessageI18n;
}

/** The client's username hook: the name as a profile link, in the member's role color. */
const usernameHook = (
  user: APIUser | null | undefined,
  author: MessageAuthor | null,
  actions: SystemMessageActions,
  displayInline = false,
): Hook => {
  const renderUsername: Hook = (children, key) => (
    <SystemMessageUsername
      key={key}
      user={user}
      colorString={author?.colorString}
      onClick={actions.onClickUser}
      displayInline={displayInline}
    >
      {children}
    </SystemMessageUsername>
  );
  return renderUsername;
};

const linkHook = (onClick?: (event: MouseEvent<HTMLElement>) => void): Hook => {
  const renderLink: Hook = (children, key) => (
    <Anchor key={key} onClick={(event) => onClick?.(event)}>
      {children}
    </Anchor>
  );
  return renderLink;
};

const resolveUser = (resolver: Resolver, user: APIUser | null | undefined) =>
  user == null ? null : ((resolver.user(user.id) as APIUser | null) ?? user);

const authorHook = ({ message, author, actions }: RendererProps) => usernameHook(message.author, author, actions);

const RecipientAdd = (props: RendererProps) => {
  const { message, author, channel, resolver, actions, i18n, compact } = props;
  const target = resolveUser(resolver, message.mentions?.[0]);
  const targetAuthor = target != null ? getMessageAuthor(target, resolver) : null;
  if (channel != null && THREAD_CHANNEL_TYPES.has(channel.type))
    return (
      <SystemMessage icon={joinIcon} timestamp={message.timestamp} compact={compact}>
        {i18n.THREAD_MEMBER_ADD({
          actorName: author.nick,
          actorHook: authorHook(props),
          targetName: targetAuthor?.nick,
          targetHook: usernameHook(target, targetAuthor, actions),
        })}
      </SystemMessage>
    );
  return (
    <SystemMessage icon={joinIcon} timestamp={message.timestamp} compact={compact}>
      {i18n.RECIPIENT_ADD({
        username: author.nick,
        usernameHook: authorHook(props),
        otherUsername: targetAuthor?.nick ?? '',
        otherUsernameHook: usernameHook(target, targetAuthor, actions),
      })}
    </SystemMessage>
  );
};

RecipientAdd.displayName = 'RecipientAdd';

const RecipientRemove = (props: RendererProps) => {
  const { message, author, channel, resolver, actions, i18n, compact } = props;
  const target = resolveUser(resolver, message.mentions?.[0]);
  const targetAuthor = target != null ? getMessageAuthor(target, resolver) : null;
  let text: ReactNode;
  if (channel != null && THREAD_CHANNEL_TYPES.has(channel.type))
    text = i18n.THREAD_MEMBER_REMOVE({
      actorName: author.nick,
      actorHook: authorHook(props),
      targetName: targetAuthor?.nick,
      targetHook: usernameHook(target, targetAuthor, actions),
    });
  else if (target != null && targetAuthor != null && target.id !== message.author.id)
    text = i18n.RECIPIENT_REMOVE({
      username: author.nick,
      usernameHook: authorHook(props),
      otherUsername: targetAuthor.nick,
      otherUsernameHook: usernameHook(target, targetAuthor, actions),
    });
  else text = i18n.RECIPIENT_LEFT({ username: author.nick, usernameHook: authorHook(props) });
  return (
    <SystemMessage icon={leaveIcon} timestamp={message.timestamp} compact={compact}>
      {text}
    </SystemMessage>
  );
};

RecipientRemove.displayName = 'RecipientRemove';

const Call = (props: RendererProps) => {
  const { message, author, currentUserId, actions, i18n, compact } = props;
  const { call } = message;
  // The API marks an ongoing call with no end; a call the viewer didn't join is missed once it ended.
  const isActive = call != null && call.ended_timestamp == null;
  const missed = !isActive && call != null && currentUserId != null && !call.participants.includes(currentUserId);
  const callDuration =
    call?.ended_timestamp != null
      ? humanizeDuration(Date.parse(call.ended_timestamp) - Date.parse(message.timestamp), i18n.DURATION)
      : null;
  const user = { username: author.nick, usernameHook: authorHook(props) };
  if (missed)
    return (
      <SystemMessage icon={callMissedIcon} timestamp={message.timestamp} compact={compact}>
        {callDuration != null ? i18n.CALL_MISSED_WITH_DURATION({ ...user, callDuration }) : i18n.CALL_MISSED(user)}
      </SystemMessage>
    );
  return (
    <SystemMessage icon={callIcon} timestamp={message.timestamp} compact={compact}>
      {callDuration != null ? i18n.CALL_STARTED_WITH_DURATION({ ...user, callDuration }) : i18n.CALL_STARTED(user)}
      {isActive ? (
        <SystemMessage.Action onClick={() => actions.onJoinCall?.(message.channel_id)}>
          {i18n.JOIN_CALL}
        </SystemMessage.Action>
      ) : null}
    </SystemMessage>
  );
};

Call.displayName = 'Call';

const EditGroupLink = ({ message, actions, i18n }: RendererProps) => (
  <Anchor key={`edit-group-${message.id}`} onClick={() => actions.onEditGroup?.(message.channel_id)}>
    <Text tag="span" variant="body-md/medium" color="text-link">
      {i18n.EDIT_GROUP}
    </Text>
  </Anchor>
);

EditGroupLink.displayName = 'EditGroupLink';

const ChannelNameChange = (props: RendererProps) => {
  const { message, author, channel, resolver, i18n, compact } = props;
  const user = { username: author.nick, usernameHook: authorHook(props) };
  const parent = channel?.parent_id != null ? resolver.channel(channel.parent_id) : null;
  const isForumPost =
    channel != null && THREAD_CHANNEL_TYPES.has(channel.type) && parent != null && FORUM_CHANNEL_TYPES.has(parent.type);
  let text: ReactNode;
  if (channel?.type === ChannelTypes.GROUP_DM) {
    const editGroupLink = EditGroupLink(props);
    text =
      message.content === ''
        ? i18n.GROUP_NAME_REMOVE({ ...user, editGroupLink })
        : i18n.GROUP_NAME_CHANGE({
            ...user,
            editGroupLink,
            channelName: (
              <Text key={`group-name-${message.id}`} tag="span" variant="body-md/medium" color="text-strong">
                {message.content}
              </Text>
            ),
          });
  } else
    text = (isForumPost ? i18n.POST_TITLE_CHANGE : i18n.CHANNEL_NAME_CHANGE)({
      ...user,
      channelName: message.content,
    });
  return (
    <SystemMessage
      compact={compact}
      iconNode={<PencilIcon size="xs" color="currentColor" />}
      timestamp={message.timestamp}
    >
      {text}
    </SystemMessage>
  );
};

ChannelNameChange.displayName = 'ChannelNameChange';

const ChannelIconChange = (props: RendererProps) => {
  const { message, author, i18n, compact } = props;
  return (
    <SystemMessage
      iconNode={<PencilIcon size="xs" color="currentColor" />}
      timestamp={message.timestamp}
      compact={compact}
    >
      {i18n.GROUP_ICON_CHANGE({
        username: author.nick,
        usernameHook: authorHook(props),
        editGroupLink: EditGroupLink(props),
      })}
    </SystemMessage>
  );
};

ChannelIconChange.displayName = 'ChannelIconChange';

const PinnedMessage = (props: RendererProps) => {
  const { message, author, actions, i18n, compact } = props;
  const reference = message.message_reference;
  const user = { username: author.nick, usernameHook: authorHook(props) };
  const pinsLink = linkHook(() => actions.onOpenPins?.(message.channel_id));
  return (
    <SystemMessage
      iconNode={<PinIcon size="sm" color="currentColor" />}
      timestamp={message.timestamp}
      compact={compact}
    >
      {reference != null
        ? i18n.PINNED_MESSAGE_WITH_LINK_AND_PINS({
            ...user,
            pinsLink,
            messageLink: linkHook((event) => actions.onJumpToMessage?.(reference, event)),
          })
        : i18n.PINNED_MESSAGE_WITH_PINS({ ...user, pinsLink })}
    </SystemMessage>
  );
};

PinnedMessage.displayName = 'PinnedMessage';

/** "Wave to say hi!": replies to the join with a sticker the client picks from the viewer's and message's ids. */
const WelcomeCTA = ({ message, currentUserId, actions, i18n, label }: RendererProps & { label?: string }) => {
  // Without a viewer the client counts their id as 0.
  const index =
    ((currentUserId != null ? getSnowflakeTimestamp(currentUserId) : 0) + getSnowflakeTimestamp(message.id)) %
    WELCOME_STICKERS.length;
  const sticker = WELCOME_STICKERS[index];
  return (
    <div className={welcomeStyles.welcomeCTA}>
      <Button
        icon={{ type: 'sticker', asset: sticker, component: WelcomeSticker }}
        text={label ?? i18n.WAVE_TO_SAY_HI}
        onClick={() => actions.onWave?.(sticker, message)}
        variant="secondary"
      />
    </div>
  );
};

WelcomeCTA.displayName = 'WelcomeCTA';

const UserJoin = (props: RendererProps) => {
  const { message, author, channel, guildId, guild, resolver, actions, i18n, compact } = props;
  if (message.author.bot) {
    const actor = resolveUser(resolver, message.actor);
    const actorAuthor = actor != null ? getMessageAuthor(actor, resolver) : null;
    const nameHook = usernameHook(message.author, author, actions);
    const tagType = getBotTagType(message);
    const appNameHook: Hook = (children, key) => [
      nameHook(children, `${key}-name`),
      tagType != null ? (
        <BotTag
          key={`${key}-tag`}
          className={clsx(headerStyles.botTagCozy, headerStyles.botTag)}
          type={tagType}
          useRemSizes
        />
      ) : null,
    ];
    return (
      <SystemMessage icon={joinIcon} timestamp={message.timestamp} compact={compact}>
        {actor != null && actorAuthor != null
          ? i18n.BOT_JOIN_BY_USER({
              username: actorAuthor.nick,
              usernameHook: usernameHook(actor, actorAuthor, actions),
              appName: author.nick,
              appNameHook,
            })
          : i18n.BOT_JOIN({ appName: author.nick, appNameHook })}
      </SystemMessage>
    );
  }
  const variants = i18n.USER_JOIN;
  const variant = variants[getSnowflakeTimestamp(message.id) % variants.length];
  // The client offers the sticker reply to viewers who may send messages, unless the server turned it off.
  const showWelcome =
    guildId != null &&
    channel?.can_send_messages !== false &&
    ((guild?.system_channel_flags ?? 0) & SUPPRESS_JOIN_NOTIFICATION_REPLIES) === 0;
  return (
    <>
      <SystemMessage icon={joinIcon} timestamp={message.timestamp} compact={compact}>
        {variant({ username: author.nick, usernameHook: authorHook(props) })}
      </SystemMessage>
      {showWelcome ? <WelcomeCTA {...props} /> : null}
    </>
  );
};

UserJoin.displayName = 'UserJoin';

const BOOST_TIERS: Record<number, number> = {
  [MessageType.GuildBoostTier1]: 1,
  [MessageType.GuildBoostTier2]: 2,
  [MessageType.GuildBoostTier3]: 3,
};

const GuildBoost = (props: RendererProps) => {
  const { message, author, guildId, guild, actions, i18n, compact } = props;
  const tier = BOOST_TIERS[message.type] ?? null;
  // The content is the number of boosts (one when empty).
  const count = Number(message.content);
  const numSubscriptions = Number.isNaN(count) || count === 0 ? 1 : count;
  const user = { username: author.nick, usernameHook: authorHook(props) };
  let text: ReactNode;
  if (tier == null || guild == null)
    text = numSubscriptions > 1 ? i18n.GUILD_BOOST_MULTIPLE({ ...user, numSubscriptions }) : i18n.GUILD_BOOST(user);
  else {
    const tierProps = { ...user, guildName: guild.name, newTierName: i18n.BOOST_TIER_NAMES[tier] };
    text =
      numSubscriptions > 1
        ? i18n.GUILD_BOOST_TIER_MULTIPLE({ ...tierProps, numSubscriptions })
        : i18n.GUILD_BOOST_TIER(tierProps);
  }
  const onClick = () => {
    if (guildId != null) actions.onClickBoost?.(guildId);
  };
  return (
    <SystemMessage
      iconNode={
        <Clickable className={boostStyles.iconWrapper} onClick={onClick}>
          <BoostGemIcon color="var(--guild-boosting-pink)" className={boostStyles.icon} />
        </Clickable>
      }
      timestamp={message.timestamp}
      compact={compact}
    >
      <div
        onClick={(event) => {
          if (event.target === event.currentTarget) onClick();
        }}
        className={boostStyles.message}
      >
        {text}
      </div>
    </SystemMessage>
  );
};

GuildBoost.displayName = 'GuildBoost';

const ChannelFollowAdd = (props: RendererProps) => {
  const { message, author, actions, i18n, compact } = props;
  const guildId = message.message_reference?.guild_id;
  return (
    <SystemMessage icon={joinIcon} timestamp={message.timestamp} compact={compact}>
      {i18n.CHANNEL_FOLLOW_ADD({
        username: author.nick,
        usernameHook: authorHook(props),
        webhookName: message.content,
        webhookNameHook: linkHook((event) => {
          if (guildId != null) actions.onOpenGuild?.(guildId, event);
        }),
      })}
    </SystemMessage>
  );
};

ChannelFollowAdd.displayName = 'ChannelFollowAdd';

const discoveryGuild = ({ guildId, guild, actions, i18n }: RendererProps) => ({
  guildName: guild?.name ?? i18n.THIS_SERVER,
  guildLink: linkHook((event) => {
    if (guildId != null) actions.onOpenGuild?.(guildId, event);
  }),
});

const DiscoveryAlertIcon = () => (
  <CircleErrorIcon size="custom" width={20} height={20} color="currentColor" className={discoveryStyles.alertIcon} />
);

DiscoveryAlertIcon.displayName = 'DiscoveryAlertIcon';

const GuildDiscovery = (props: RendererProps) => {
  const { message, guildId, actions, i18n, compact } = props;
  const common = { timestamp: message.timestamp, compact, contentClassName: discoveryStyles.messageContent };
  switch (message.type) {
    case MessageType.GuildDiscoveryDisqualified:
      return (
        <SystemMessage icon={discoveryDisqualifiedIcon} {...common}>
          {i18n.GUILD_DISCOVERY_DISQUALIFIED({
            ...discoveryGuild(props),
            settingsLink: linkHook(() => {
              if (guildId != null) actions.onOpenGuildSettings?.(guildId);
            }),
          })}
        </SystemMessage>
      );
    case MessageType.GuildDiscoveryRequalified:
      return (
        <SystemMessage icon={discoveryRequalifiedIcon} {...common}>
          {i18n.GUILD_DISCOVERY_REQUALIFIED}
        </SystemMessage>
      );
    case MessageType.GuildDiscoveryGracePeriodInitialWarning:
      return (
        <SystemMessage iconNode={<DiscoveryAlertIcon />} {...common}>
          {i18n.GUILD_DISCOVERY_GRACE_PERIOD_INITIAL_WARNING(discoveryGuild(props))}
        </SystemMessage>
      );
    default:
      return (
        <SystemMessage iconNode={<DiscoveryAlertIcon />} {...common}>
          {i18n.GUILD_DISCOVERY_GRACE_PERIOD_FINAL_WARNING(discoveryGuild(props))}
        </SystemMessage>
      );
  }
};

GuildDiscovery.displayName = 'GuildDiscovery';

const ThreadCreated = (props: RendererProps) => {
  const { message, author, resolver, actions, i18n, compact } = props;
  const threadId = message.message_reference?.channel_id;
  const thread = threadId != null ? resolver.channel(threadId) : null;
  return (
    <SystemMessage
      iconNode={<ThreadIcon size="md" color="currentColor" className={threadIconStyles.icon} />}
      timestamp={message.timestamp}
      compact={compact}
    >
      {i18n.THREAD_CREATED({
        actorName: author.nick,
        actorHook: authorHook(props),
        threadName: thread?.name ?? message.content,
        threadLink: linkHook((event) => {
          if (threadId != null) actions.onOpenThread?.(threadId, event);
        }),
        threadsLink: linkHook(() => actions.onViewThreads?.(message.channel_id)),
      })}
    </SystemMessage>
  );
};

ThreadCreated.displayName = 'ThreadCreated';

const ThreadStarterMessage = ({ message, i18n, compact }: RendererProps) => (
  <SystemMessage
    iconNode={<ThreadIcon size="md" color="currentColor" className={threadIconStyles.icon} />}
    timestamp={message.timestamp}
    compact={compact}
  >
    {message.referenced_message === null ? i18n.THREAD_STARTER_MESSAGE_DELETED : i18n.THREAD_STARTER_MESSAGE_NOT_LOADED}
  </SystemMessage>
);

ThreadStarterMessage.displayName = 'ThreadStarterMessage';

const StageMessage = (props: RendererProps) => {
  const { message, author, i18n, compact } = props;
  const user = { username: author.nick, usernameHook: authorHook(props) };
  const topic = message.content;
  let icon: ReactNode = <StageIcon size="md" color="currentColor" />;
  let text: ReactNode;
  switch (message.type) {
    case MessageType.StageStart:
      icon = <StageIcon size="md" color="var(--green-360)" />;
      text = i18n.STAGE_START({ ...user, topic });
      break;
    case MessageType.StageEnd:
      text = i18n.STAGE_END({ ...user, topic });
      break;
    case MessageType.StageSpeaker:
      icon = <MicrophoneArrowRightIcon size="md" color="currentColor" />;
      text = i18n.STAGE_SPEAKER(user);
      break;
    case UndocumentedMessageType.StageRaiseHand:
      icon = <HandRequestSpeakIcon size="md" color="currentColor" />;
      text = i18n.STAGE_RAISE_HAND(user);
      break;
    default:
      text = i18n.STAGE_TOPIC({ ...user, topic });
  }
  return (
    <SystemMessage
      className={stageStyles.stageSystemMessage}
      iconNode={icon}
      iconContainerClassName={stageStyles.iconContainer}
      timestamp={message.timestamp}
      compact={compact}
    >
      {text}
    </SystemMessage>
  );
};

StageMessage.displayName = 'StageMessage';

const GuildApplicationPremiumSubscription = (props: RendererProps) => {
  const { message, author, i18n, compact } = props;
  const user = { username: author.nick, usernameHook: authorHook(props) };
  const applicationName = message.application?.name;
  return (
    <SystemMessage
      iconNode={<TicketIcon size="md" color="currentColor" className={ticketIconStyles.ticketIcon} />}
      timestamp={message.timestamp}
      compact={compact}
    >
      {applicationName != null
        ? i18n.GUILD_APPLICATION_PREMIUM_SUBSCRIPTION({ ...user, applicationName })
        : i18n.GUILD_APPLICATION_PREMIUM_SUBSCRIPTION_DELETED(user)}
    </SystemMessage>
  );
};

GuildApplicationPremiumSubscription.displayName = 'GuildApplicationPremiumSubscription';

const REPORT_TO_MOD_ICONS: Record<number, typeof HammerIcon> = {
  [UndocumentedMessageType.ReportToModBanUser]: HammerIcon,
  [UndocumentedMessageType.ReportToModKickUser]: UserMinusIcon,
  [UndocumentedMessageType.ReportToModTimeoutUser]: ClockWarningIcon,
  [UndocumentedMessageType.ReportToModDeletedMessage]: TrashIcon,
  [UndocumentedMessageType.ReportToModClosedReport]: CheckmarkSmallIcon,
};

const ReportToMod = (props: RendererProps) => {
  const { message, author, resolver, actions, i18n, compact } = props;
  const Icon = REPORT_TO_MOD_ICONS[message.type];
  const actor = { actorName: author.nick, actorHook: authorHook(props) };
  let text: ReactNode;
  switch (message.type) {
    case UndocumentedMessageType.ReportToModBanUser:
    case UndocumentedMessageType.ReportToModKickUser:
    case UndocumentedMessageType.ReportToModTimeoutUser: {
      const target = resolveUser(resolver, message.mentions?.[0]);
      const targetAuthor = target != null ? getMessageAuthor(target, resolver) : null;
      const format =
        message.type === UndocumentedMessageType.ReportToModBanUser
          ? i18n.REPORT_TO_MOD_BAN_USER
          : message.type === UndocumentedMessageType.ReportToModKickUser
            ? i18n.REPORT_TO_MOD_KICK_USER
            : i18n.REPORT_TO_MOD_TIMEOUT_USER;
      text = format({
        ...actor,
        targetName: targetAuthor?.nick,
        targetHook: usernameHook(target, targetAuthor, actions),
      });
      break;
    }
    case UndocumentedMessageType.ReportToModDeletedMessage:
      text = i18n.REPORT_TO_MOD_DELETED_MESSAGE(actor);
      break;
    default:
      text = i18n.REPORT_TO_MOD_CLOSED_REPORT(actor);
  }
  return (
    <SystemMessage
      iconNode={<Icon size="refresh_sm" color="currentColor" />}
      timestamp={message.timestamp}
      compact={compact}
    >
      {text}
    </SystemMessage>
  );
};

ReportToMod.displayName = 'ReportToMod';

const FriendRequestAccepted = ({
  message,
  channel,
  resolver,
  currentUserId,
  actions,
  i18n,
  compact,
}: RendererProps) => {
  // The other person of the DM; the API lists them as the channel's recipient.
  const recipientId = channel?.recipients?.[0]?.id;
  const recipient =
    recipientId != null ? ((resolver.user(recipientId) ?? channel?.recipients?.[0]) as APIUser | null) : null;
  if (channel?.type !== ChannelTypes.DM || recipient == null || currentUserId == null) return null;
  const name = getMessageAuthor(recipient, resolver);
  const user = { username: name.nick, usernameHook: usernameHook(recipient, name, actions) };
  const byYou = message.author.id === currentUserId;
  let text: ReactNode;
  if (message.content != null && message.content !== '') {
    const note = (
      <Text key={`note-${message.id}`} tag="span" variant="body-md/medium" color="text-strong">
        {message.content}
      </Text>
    );
    text = byYou
      ? i18n.FRIEND_REQUEST_ACCEPTED_BY_YOU_WITH_NOTE({ ...user, note })
      : i18n.FRIEND_REQUEST_ACCEPTED_BY_THEM_WITH_NOTE({ ...user, note });
  } else text = byYou ? i18n.FRIEND_REQUEST_ACCEPTED_BY_YOU(user) : i18n.FRIEND_REQUEST_ACCEPTED_BY_THEM(user);
  return (
    <SystemMessage
      iconNode={<UserCheckIcon size="sm" color="var(--status-positive)" />}
      timestamp={message.timestamp}
      compact={compact}
    >
      {text}
    </SystemMessage>
  );
};

FriendRequestAccepted.displayName = 'FriendRequestAccepted';

const GuildJoinRequestNotification = ({ message, i18n, compact }: RendererProps) => {
  // The client reads the application from its join request store; without it, it falls back to a generic line.
  const accepted = message.type === UndocumentedMessageType.GuildJoinRequestAcceptNotification;
  const rejected = message.type === UndocumentedMessageType.GuildJoinRequestRejectNotification;
  return (
    <SystemMessage icon={accepted ? joinIcon : leaveIcon} timestamp={message.timestamp} compact={compact}>
      {accepted
        ? i18n.GUILD_JOIN_REQUEST_ACCEPTED_FALLBACK
        : rejected
          ? i18n.GUILD_JOIN_REQUEST_REJECTED_FALLBACK
          : i18n.GUILD_JOIN_REQUEST_WITHDRAWN_FALLBACK}
    </SystemMessage>
  );
};

GuildJoinRequestNotification.displayName = 'GuildJoinRequestNotification';

/** Discord's help center article on apps in group DMs. */
const PRIVATE_CHANNEL_INTEGRATIONS_ARTICLE = 'https://support.discord.com/hc/en-us/articles/15104189280151';

const PrivateChannelIntegration = (props: RendererProps) => {
  const { message, author, actions, i18n, compact } = props;
  const application = message.application;
  const added = message.type === UndocumentedMessageType.PrivateChannelIntegrationAdded;
  const user = { username: author.nick, usernameHook: authorHook(props) };
  const helpCenterLink: Hook = (children, key) => (
    <Anchor key={key} href={PRIVATE_CHANNEL_INTEGRATIONS_ARTICLE}>
      {children}
    </Anchor>
  );
  // The app's name opens its bot user's profile.
  const bot = application?.bot;
  const otherUsernameHook: Hook = (children, key) =>
    bot == null ? (
      children
    ) : (
      <Anchor key={key} aria-expanded={false} onClick={(event) => actions.onClickUser?.(bot, event)}>
        {children}
      </Anchor>
    );
  let text: ReactNode;
  if (application?.name != null) {
    const app = { ...user, otherUsername: application.name, otherUsernameHook, helpCenterLink };
    text = added ? i18n.PRIVATE_CHANNEL_INTEGRATION_ADDED(app) : i18n.PRIVATE_CHANNEL_INTEGRATION_REMOVED(app);
  } else
    text = added
      ? i18n.PRIVATE_CHANNEL_INTEGRATION_ADDED_DELETED({ ...user, helpCenterLink })
      : i18n.PRIVATE_CHANNEL_INTEGRATION_REMOVED_DELETED({ ...user, helpCenterLink });
  return (
    <SystemMessage icon={added ? joinIcon : leaveIcon} timestamp={message.timestamp} compact={compact}>
      {text}
    </SystemMessage>
  );
};

PrivateChannelIntegration.displayName = 'PrivateChannelIntegration';

/** "is live! Now streaming" while a server member streams, "was live for" once the stream ended. */
const GuildStream = (props: RendererProps) => {
  const { message, author, resolver, resolvers, actions, i18n, compact } = props;
  const reference = message.message_reference;
  const streamChannel = reference?.channel_id != null ? resolver.channel(reference.channel_id) : null;
  const guildId = reference?.guild_id;
  if (streamChannel == null || guildId == null) return null;
  const user = { username: author.nick, usernameHook: authorHook(props) };
  const endedTimestamp = message.call?.ended_timestamp;
  if (endedTimestamp != null)
    return (
      <SystemMessage
        iconNode={<ScreenXIcon size="custom" color="currentColor" width={20} height={20} />}
        timestamp={message.timestamp}
        compact={compact}
      >
        {i18n.GUILD_STREAM_ENDED({
          ...user,
          duration: humanizeDuration(Date.parse(endedTimestamp) - Date.parse(message.timestamp), i18n.DURATION),
          channelName: streamChannel.name ?? '',
        })}
      </SystemMessage>
    );
  return (
    <SystemMessage
      iconNode={
        <span className={liveStyles.badgeWrapper}>
          <Badge type={{ text: i18n.LIVE }} variant="notification" />
        </span>
      }
      timestamp={message.timestamp}
      compact={compact}
    >
      {i18n.GUILD_STREAM_LIVE({
        ...user,
        activityName: resolvers.getPlayingActivityName?.(message.author.id) ?? i18n.UNKNOWN_ACTIVITY,
        joinLink: linkHook(() =>
          actions.onJoinStream?.({ ownerId: message.author.id, channelId: streamChannel.id, guildId }),
        ),
      })}
    </SystemMessage>
  );
};

GuildStream.displayName = 'GuildStream';

/** "has linked this channel to {app}": a game lobby's messages sync with the channel. */
const ChannelLinkedToLobby = (props: RendererProps) => {
  const { message, i18n, compact } = props;
  const { application } = message;
  if (application?.name == null) return null;
  const applicationName = application.name;
  return (
    <SystemMessage
      iconNode={<RefreshIcon size="sm" color="var(--status-positive)" />}
      timestamp={message.timestamp}
      compact={compact}
      contentClassName={lobbyStyles.systemMessage}
    >
      {i18n.CHANNEL_LINKED_TO_LOBBY({
        username: message.author.username,
        usernameHook: authorHook(props),
        applicationName,
        applicationNameHook: (_children, key) => (
          <Text key={key} className={lobbyStyles.applicationName} variant="body-md/semibold" color="text-strong">
            {applicationName}
          </Text>
        ),
        learnMoreLink: (children, key) => (
          <Anchor key={key} href="#">
            {children}
          </Anchor>
        ),
      })}
    </SystemMessage>
  );
};

ChannelLinkedToLobby.displayName = 'ChannelLinkedToLobby';

const VoiceSession = (props: RendererProps) => {
  const { message, author, resolver, actions, i18n, compact } = props;
  const { call } = message;
  const callDuration =
    call?.ended_timestamp != null
      ? humanizeDuration(Date.parse(call.ended_timestamp) - Date.parse(message.timestamp), i18n.DURATION)
      : null;
  const voiceChannelId = message.message_reference?.channel_id;
  const voiceChannel = voiceChannelId != null ? resolver.channel(voiceChannelId) : null;
  const participants = (call?.participants ?? [])
    .map((id) => resolver.user(id) as APIUser | null)
    .filter((user): user is APIUser => user != null && user.id !== message.author.id);
  const user = { username: author.nick, usernameHook: authorHook(props) };
  let text: ReactNode;
  if (callDuration == null)
    text = i18n.VOICE_SESSION_STARTED({
      ...user,
      channelHook: (children, key) =>
        voiceChannel == null ? (
          children
        ) : (
          <Clickable key={key} tag="a" onClick={() => actions.onJoinCall?.(voiceChannel.id)}>
            {children}
          </Clickable>
        ),
    });
  else {
    const names = participants.map((participant) => {
      const name = getMessageAuthor(participant, resolver);
      return { name: name.nick, hook: usernameHook(participant, name, actions) };
    });
    text = i18n.VOICE_SESSION_ENDED({
      ...user,
      others: names,
      // The client lists everyone in a popout; here the link does nothing.
      othersHook: (children, key) => (
        <Clickable key={key} tag="a" aria-expanded={false} style={{ display: 'inline' }}>
          {children}
        </Clickable>
      ),
      duration: callDuration,
    });
  }
  return (
    <SystemMessage
      iconNode={<VoiceNormalIcon size="md" color="var(--status-positive)" />}
      timestamp={message.timestamp}
      compact={compact}
    >
      {text}
    </SystemMessage>
  );
};

VoiceSession.displayName = 'VoiceSession';

interface PollResultData {
  questionText?: string;
  victorAnswerId?: string;
  victorAnswerText?: string;
  victorAnswerVotes?: number;
  totalVotes?: number;
  victorEmoji?: { id?: string; name: string; animated: boolean };
}

/** Reads a closed poll from the result embed's fields (the API sends them as name/value pairs). */
const getPollResultData = (message: APIMessage): PollResultData | null => {
  const fields = message.embeds?.[0]?.fields;
  if (fields == null) return null;
  const data: PollResultData = {};
  const emoji: { id?: string; name?: string; animated?: boolean } = {};
  for (const { name, value } of fields)
    switch (name) {
      case 'poll_question_text':
        data.questionText = value;
        break;
      case 'victor_answer_id':
        data.victorAnswerId = value;
        break;
      case 'victor_answer_text':
        data.victorAnswerText = value;
        break;
      case 'victor_answer_votes':
        data.victorAnswerVotes = parseInt(value, 10);
        break;
      case 'total_votes':
        data.totalVotes = parseInt(value, 10);
        break;
      case 'victor_answer_emoji_id':
        emoji.id = value;
        break;
      case 'victor_answer_emoji_name':
        emoji.name = value;
        break;
      case 'victor_answer_emoji_animated':
        emoji.animated = value === 'true';
    }
  if (emoji.name != null) data.victorEmoji = { id: emoji.id, name: emoji.name, animated: emoji.animated ?? false };
  return data;
};

/** Shortens text to `length` characters with an ellipsis, without splitting emoji. */
const truncateText = (text: string, length: number, ellipsis = '\u2026') => {
  if (text.length <= length) return text;
  const head = /[\uD800-\uDFFF]/.test(text)
    ? [...text].slice(0, length - ellipsis.length).join('')
    : text.substring(0, length - ellipsis.length);
  return `${head.replace(/[\s.]+$/, '')}${ellipsis}`;
};

const NoVotesIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="var(--interactive-text-default)" aria-hidden>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 23C18.0751 23 23 18.0751 23 12C23 5.92487 18.0751 1 12 1C5.92487 1 1 5.92487 1 12C1 18.0751 5.92487 23 12 23ZM5.70711 9.29289C5.31658 8.90237 4.68342 8.90237 4.29289 9.29289C3.90237 9.68342 3.90237 10.3166 4.29289 10.7071L5.08579 11.5L4.29289 12.2929C3.90237 12.6834 3.90237 13.3166 4.29289 13.7071C4.68342 14.0976 5.31658 14.0976 5.70711 13.7071L6.5 12.9142L7.29289 13.7071C7.68342 14.0976 8.31658 14.0976 8.70711 13.7071C9.09763 13.3166 9.09763 12.6834 8.70711 12.2929L7.91421 11.5L8.70711 10.7071C9.09763 10.3166 9.09763 9.68342 8.70711 9.29289C8.31658 8.90237 7.68342 8.90237 7.29289 9.29289L6.5 10.0858L5.70711 9.29289ZM15.2929 9.29289C15.6834 8.90237 16.3166 8.90237 16.7071 9.29289L17.5 10.0858L18.2929 9.29289C18.6834 8.90237 19.3166 8.90237 19.7071 9.29289C20.0976 9.68342 20.0976 10.3166 19.7071 10.7071L18.9142 11.5L19.7071 12.2929C20.0976 12.6834 20.0976 13.3166 19.7071 13.7071C19.3166 14.0976 18.6834 14.0976 18.2929 13.7071L17.5 12.9142L16.7071 13.7071C16.3166 14.0976 15.6834 14.0976 15.2929 13.7071C14.9024 13.3166 14.9024 12.6834 15.2929 12.2929L16.0858 11.5L15.2929 10.7071C14.9024 10.3166 14.9024 9.68342 15.2929 9.29289ZM9.08869 17.5563C8.78148 18.0152 8.16038 18.1382 7.70142 17.831C7.24247 17.5238 7.11947 16.9027 7.42669 16.4437C8.41166 14.9723 10.092 14 11.9999 14C13.9078 14 15.5881 14.9723 16.5731 16.4437C16.8803 16.9027 16.7573 17.5238 16.2984 17.831C15.8394 18.1382 15.2183 18.0152 14.9111 17.5563C14.2815 16.6158 13.2124 16 11.9999 16C10.7874 16 9.71825 16.6158 9.08869 17.5563Z"
      fill="currentColor"
    />
  </svg>
);

NoVotesIcon.displayName = 'NoVotesIcon';

/** The card under a closed poll: the winning answer (or a tie, or no votes) and "View Poll". */
const PollResultEmbed = ({
  data,
  i18n,
  onClickPollLink,
}: {
  data: PollResultData;
  i18n: SystemMessageI18n;
  onClickPollLink?: (event: MouseEvent<HTMLElement>) => void;
}) => {
  const totalVotes = data.totalVotes ?? 0;
  const noVotes = totalVotes === 0;
  const percentage = totalVotes > 0 ? Math.round(((data.victorAnswerVotes ?? 0) / totalVotes) * 100) : 0;
  const hasImage = data.victorEmoji != null || noVotes;
  let image: ReactNode = null;
  if (noVotes) image = <NoVotesIcon />;
  else if (data.victorEmoji != null)
    image = (
      <Emoji emojiId={data.victorEmoji.id} emojiName={data.victorEmoji.name} animated={data.victorEmoji.animated} />
    );
  let description: ReactNode;
  if (noVotes)
    description = (
      <Text variant="body-sm/semibold" color="text-default" scaleFontToUserSetting>
        {i18n.POLL_RESULT_NO_WINNER}
      </Text>
    );
  else if (data.victorAnswerId != null)
    description = (
      <>
        <div className={pollStyles.victorAnswer}>
          <Text
            variant="body-sm/semibold"
            color="text-default"
            className={pollStyles.victorAnswerText}
            scaleFontToUserSetting
          >
            <span className={clsx(markupStyles.markup, pollMarkupStyles.pollMarkup)}>
              <span>{data.victorAnswerText}</span>
            </span>
          </Text>
          <CircleCheckIcon
            size="custom"
            width={16}
            height={16}
            className={pollStyles.victorIcon}
            color="var(--control-connected-background-default)"
            secondaryColor="var(--white)"
            aria-hidden
          />
        </div>
        <Text variant="body-xs/medium" color="text-muted" scaleFontToUserSetting>
          {i18n.POLL_RESULT_WINNING_ANSWER} {'\u2022'} {percentage}%
        </Text>
      </>
    );
  else
    description = (
      <>
        <Text variant="body-sm/semibold" color="text-default" scaleFontToUserSetting>
          {i18n.POLL_RESULT_TIED}
        </Text>
        <Text variant="body-xs/medium" color="text-muted" scaleFontToUserSetting>
          {percentage}%
        </Text>
      </>
    );
  return (
    <div className={clsx(pollStyles.container, { [pollStyles.containerWithImage]: hasImage }, pollStyles.embed)}>
      {image != null ? <div className={pollStyles.imageContainer}>{image}</div> : null}
      <div className={pollStyles.description}>{description}</div>
      {onClickPollLink != null ? (
        <Button size="sm" onClick={onClickPollLink} variant="secondary" text={i18n.VIEW_POLL} />
      ) : null}
    </div>
  );
};

PollResultEmbed.displayName = 'PollResultEmbed';

const PollResult = (props: RendererProps) => {
  const { message, author, actions, i18n, compact } = props;
  const data = useMemo(() => getPollResultData(message), [message]);
  if (data == null) return null;
  const reference = message.message_reference;
  const jumpToPoll = (event: MouseEvent<HTMLElement>) => {
    if (reference != null) actions.onJumpToMessage?.(reference, event);
  };
  return (
    <>
      <SystemMessage iconNode={<PollsIcon size="xs" />} timestamp={message.timestamp} compact={compact}>
        {i18n.POLL_RESULT({
          username: author.nick,
          usernameHook: usernameHook(message.author, author, actions, true),
          title: truncateText(data.questionText ?? '', 50),
          titleLink: linkHook(jumpToPoll),
        })}
      </SystemMessage>
      <PollResultEmbed data={data} i18n={i18n} onClickPollLink={jumpToPoll} />
    </>
  );
};

PollResult.displayName = 'PollResult';

/** The guild's system channel flag that turns off the sticker replies under role subscription purchases. */
const SUPPRESS_ROLE_SUBSCRIPTION_PURCHASE_NOTIFICATION_REPLIES = 1 << 5;

/** Picks from `items` by the viewer's and the message's ids, like the client's sticker replies. */
const pickForViewer = <T,>(items: T[], currentUserId: string, message: APIMessage) =>
  items[(getSnowflakeTimestamp(currentUserId) + getSnowflakeTimestamp(message.id)) % items.length];

const RoleSubscriptionPurchase = (props: RendererProps) => {
  const { message, author, channel, guildId, guild, currentUserId, resolver, actions, i18n, compact } = props;
  const data = message.role_subscription_data;
  if (data == null) return null;
  const months = data.total_months_subscribed ?? 0;
  const subscription = {
    username: author.nick,
    usernameHook: authorHook(props),
    tierName: data.tier_name,
    guildName: guild?.name,
    guildLink: linkHook(() => {
      if (guildId != null) actions.onOpenRoleSubscriptions?.(guildId, data.role_subscription_listing_id ?? null);
    }),
  };
  let text: ReactNode;
  if (months > 0)
    text = data.is_renewal
      ? i18n.ROLE_SUBSCRIPTION_RENEWED_WITH_DURATION({ ...subscription, months })
      : i18n.ROLE_SUBSCRIPTION_JOINED_WITH_DURATION({ ...subscription, months });
  else
    text = data.is_renewal ? i18n.ROLE_SUBSCRIPTION_RENEWED(subscription) : i18n.ROLE_SUBSCRIPTION_JOINED(subscription);
  const showCTA =
    currentUserId != null &&
    guildId != null &&
    channel?.can_send_messages !== false &&
    !message.author.bot &&
    ((guild?.system_channel_flags ?? 0) & SUPPRESS_ROLE_SUBSCRIPTION_PURCHASE_NOTIFICATION_REPLIES) === 0;
  const sticker = currentUserId != null ? pickForViewer(ROLE_SUBSCRIPTION_STICKERS, currentUserId, message) : null;
  const labels = data.is_renewal ? i18n.ROLE_SUBSCRIPTION_RENEWAL_CTA : i18n.ROLE_SUBSCRIPTION_CTA;
  return (
    <>
      <SystemMessage icon={joinIcon} timestamp={message.timestamp} compact={compact}>
        {text}
      </SystemMessage>
      {data.total_months_subscribed != null && data.total_months_subscribed <= 1 ? (
        <WelcomeCard avatar={resolver.avatarURL(message.author, 56)} label={i18n.WELCOME_CARD_LABEL(author.nick)}>
          {i18n.WELCOME_CARD({ username: author.nick, usernameHook: cardNameHook })}
        </WelcomeCard>
      ) : null}
      {showCTA && sticker != null ? (
        <div className={ctaStyles.CTAMessage}>
          <Button
            icon={{ type: 'sticker', asset: sticker, component: WelcomeSticker }}
            text={pickForViewer(labels, currentUserId, message)}
            onClick={() => actions.onWave?.(sticker, message)}
            variant="secondary"
          />
        </div>
      ) : null}
    </>
  );
};

RoleSubscriptionPurchase.displayName = 'RoleSubscriptionPurchase';

/** Purchase notification types: a server shop product. */
const PURCHASE_TYPE_GUILD_PRODUCT = 0;

const PurchaseNotification = (props: RendererProps) => {
  const { message, author, guildId, resolver, actions, i18n, compact } = props;
  const purchase = message.purchase_notification;
  if (purchase?.type !== PURCHASE_TYPE_GUILD_PRODUCT) return null;
  const product = purchase.guild_product_purchase;
  return (
    <>
      <SystemMessage icon={joinIcon} timestamp={message.timestamp} compact={compact}>
        {i18n.PURCHASE_NOTIFICATION({
          username: author.nick,
          usernameHook: authorHook(props),
          productName: product?.product_name ?? '',
          productLink: linkHook(() => {
            if (guildId != null) actions.onOpenGuildProduct?.(guildId, product?.listing_id ?? '');
          }),
        })}
      </SystemMessage>
      <ThankYouCard avatar={resolver.avatarURL(message.author, 56)} label={i18n.WELCOME_CARD_LABEL(author.nick)}>
        {i18n.THANK_YOU_CARD({ username: author.nick, usernameHook: cardNameHook })}
      </ThankYouCard>
    </>
  );
};

PurchaseNotification.displayName = 'PurchaseNotification';

/** An incident notice (raid alerts, security actions): sent by AutoMod, with its avatar and header. */
const IncidentMessage = (props: RendererProps) => {
  const { message, author, guild, i18n, compact } = props;
  const { locale } = useManaContext();
  const user = { username: author.nick, usernameHook: authorHook(props) };
  let text: ReactNode;
  switch (message.type) {
    case MessageType.GuildIncidentAlertModeEnabled: {
      const time =
        message.content !== ''
          ? new Date(message.content).toLocaleString(locale, {
              hour: 'numeric',
              minute: '2-digit',
              month: '2-digit',
              day: '2-digit',
              year: 'numeric',
            })
          : '';
      text = i18n.INCIDENT_ALERT_MODE_ENABLED({ ...user, time });
      break;
    }
    case MessageType.GuildIncidentAlertModeDisabled:
      text = i18n.INCIDENT_ALERT_MODE_DISABLED(user);
      break;
    case MessageType.GuildIncidentReportRaid:
      text = i18n.INCIDENT_REPORT_RAID({ ...user, guildName: guild?.name ?? '' });
      break;
    default:
      text = i18n.INCIDENT_REPORT_FALSE_ALARM(user);
  }
  return (
    <div>
      <SystemMessage
        className={clsx(incidentStyles.mainContainer, { [incidentStyles.compact]: compact })}
        iconNode={
          compact ? null : (
            <div className={autoModAvatarStyles.avatarContainer}>
              <Avatar src={autoModAvatar} size={AvatarSizes.SIZE_40} aria-label={i18n.AUTOMOD} />
            </div>
          )
        }
        iconContainerClassName={incidentStyles.iconContainer}
        compact={compact}
      >
        <div className={clsx(incidentStyles.content, { [incidentStyles.compact]: compact })}>
          <h2
            className={clsx(headerStyles.header, incidentStyles.usernameContainer, incidentStyles.spanCorrection, {
              [incidentStyles.compact]: compact,
            })}
          >
            <span>
              <div className={incidentStyles.spanCorrection}>
                <Text variant="body-md/normal" color="text-brand" tag="span" className={incidentStyles.username}>
                  {i18n.AUTOMOD}
                </Text>
                <BotTag type={BotTagTypes.SYSTEM_DM} className={incidentStyles.systemTag} />
              </div>
            </span>
            <MessageTimestamp
              id={getMessageTimestampId(message)}
              timestamp={message.timestamp}
              className={incidentStyles.spanCorrection}
            />
          </h2>
          <div className={clsx({ [incidentStyles.compact]: compact })}>{text}</div>
        </div>
      </SystemMessage>
    </div>
  );
};

IncidentMessage.displayName = 'IncidentMessage';

const LeaderboardEvents = { COMPETITION_ENDED: 1, COMPETITION_STARTED: 2, LEADER_CHANGED: 3 } as const;
const LeaderboardStats = { HOURS_PLAYED: 1, DAYS_PLAYED: 2, UNIQUE_GAMES_PLAYED: 3 } as const;
const MusicEvents = { TOP_SONG_CHANGED: 1, TOP_ARTIST_CHANGED: 2, TOP_LISTENER_CHANGED: 3 } as const;

// The crown after the winner of a finished competition.
const CROWN_URL =
  'https://cdn.discordapp.com/assets/content/e3ff12ce9ff6af64661e245a86c558e608cffbcb918af93a1114fe79804d7861.png';
const CROWN_SRC_SET = `${CROWN_URL} 1x, https://cdn.discordapp.com/assets/content/8f5f221111fa3615d69d879043b508468a28555a8f79f1d8c2c72c02d341f6cd.png 2x, https://cdn.discordapp.com/assets/content/7932e36c4b8669c5e63659892d67e50374cd334d7d34026d428db30055172f4a.png 3x`;

const LEADERBOARD_MESSAGES = {
  [LeaderboardEvents.COMPETITION_ENDED]: {
    [LeaderboardStats.HOURS_PLAYED]: 'LEADERBOARD_ENDED_HOURS',
    [LeaderboardStats.DAYS_PLAYED]: 'LEADERBOARD_ENDED_DAYS',
    [LeaderboardStats.UNIQUE_GAMES_PLAYED]: 'LEADERBOARD_ENDED_GAMES',
  },
  [LeaderboardEvents.COMPETITION_STARTED]: {
    [LeaderboardStats.HOURS_PLAYED]: 'LEADERBOARD_STARTED_HOURS',
    [LeaderboardStats.DAYS_PLAYED]: 'LEADERBOARD_STARTED_DAYS',
    [LeaderboardStats.UNIQUE_GAMES_PLAYED]: 'LEADERBOARD_STARTED_GAMES',
  },
  [LeaderboardEvents.LEADER_CHANGED]: {
    [LeaderboardStats.HOURS_PLAYED]: 'LEADERBOARD_LEADER_CHANGED_HOURS',
    [LeaderboardStats.DAYS_PLAYED]: 'LEADERBOARD_LEADER_CHANGED_DAYS',
    [LeaderboardStats.UNIQUE_GAMES_PLAYED]: 'LEADERBOARD_LEADER_CHANGED_GAMES',
  },
} as const;

const isKnown = <T extends Record<string, number>>(value: number | null | undefined, values: T): value is T[keyof T] =>
  value != null && Object.values(values).includes(value);

/** "{user} won this week’s competition…", "A new leaderboard begins!…" or "{user} took 1st Place from…". */
const GuildSpaceLeaderboard = (props: RendererProps) => {
  const { message, guildId, resolver, actions, i18n, compact } = props;
  const leaderboard = message.guild_space_data?.leaderboard;
  if (
    leaderboard == null ||
    leaderboard.user_id == null ||
    leaderboard.value == null ||
    !isKnown(leaderboard.event, LeaderboardEvents) ||
    !isKnown(leaderboard.stat, LeaderboardStats) ||
    guildId == null
  )
    return null;
  const subjectUser = resolver.user(leaderboard.user_id) as APIUser | null;
  const previousLeader =
    leaderboard.secondary_user_id != null ? (resolver.user(leaderboard.secondary_user_id) as APIUser | null) : null;
  const subjectAuthor = getMessageAuthor(subjectUser, resolver);
  const previousAuthor = getMessageAuthor(previousLeader, resolver);
  const secondaryValue =
    leaderboard.secondary_value != null && leaderboard.secondary_value > 0
      ? leaderboard.secondary_value
      : leaderboard.value;
  const minutes = Math.floor(Math.max(secondaryValue, 0) / 60000);
  const hours = Math.floor(minutes / 60);
  const gameTime =
    hours === 0 ? i18n.LEADERBOARD_GAME_TIME_MINUTES(minutes % 60) : i18n.LEADERBOARD_GAME_TIME(hours, minutes % 60);
  const subjectHook = usernameHook(subjectUser, subjectAuthor, actions);
  const ended = leaderboard.event === LeaderboardEvents.COMPETITION_ENDED;
  const text = i18n[LEADERBOARD_MESSAGES[leaderboard.event][leaderboard.stat]]({
    username: subjectUser != null ? subjectAuthor.nick : i18n.UNKNOWN_USER,
    usernameHook: ended
      ? (children: ReactNode, key: string) => (
          <Fragment key={key}>
            {subjectHook(children, key)}
            <span className={headerStyles.roleIcon}>
              <img
                style={{ width: 16, height: 16 }}
                src={CROWN_URL}
                srcSet={CROWN_SRC_SET}
                className={illustrationStyles.contain}
                alt=""
                aria-hidden
                role="img"
              />
            </span>
          </Fragment>
        )
      : subjectHook,
    previousUsername:
      leaderboard.event === LeaderboardEvents.LEADER_CHANGED
        ? previousLeader != null
          ? previousAuthor.nick
          : i18n.UNKNOWN_USER
        : '',
    previousUsernameHook: usernameHook(previousLeader, previousAuthor, actions),
    value: leaderboard.value,
    gameTime,
  });
  return (
    <SystemMessage
      iconNode={<TrophyIcon size="sm" color={tokens.colors.ICON_MUTED} />}
      timestamp={message.timestamp}
      compact={compact}
    >
      {text}
      <SystemMessage.Action onClick={() => actions.onOpenGuildSpace?.(guildId)}>
        {i18n.SEE_THE_LEADERBOARD}
      </SystemMessage.Action>
    </SystemMessage>
  );
};

GuildSpaceLeaderboard.displayName = 'GuildSpaceLeaderboard';

/** "{song} is the new top song!" and the other Popular Music updates. */
const GuildSpaceMusic = (props: RendererProps) => {
  const { message, guildId, resolver, actions, i18n, compact } = props;
  const music = message.guild_space_data?.music;
  if (music == null || !isKnown(music.event, MusicEvents) || guildId == null) return null;
  const trackTitle = music.track_title != null && music.track_title.length > 0 ? music.track_title : null;
  const artistName = music.artist_name != null && music.artist_name.length > 0 ? music.artist_name : null;
  const user = music.user_id != null ? (resolver.user(music.user_id) as APIUser | null) : null;
  const author = getMessageAuthor(user, resolver);
  const username = user != null ? author.nick : null;
  let text: ReactNode;
  if (music.event === MusicEvents.TOP_SONG_CHANGED)
    text = trackTitle != null ? i18n.MUSIC_TOP_SONG({ trackTitle }) : i18n.MUSIC_NEW_TOP_SONG;
  else if (music.event === MusicEvents.TOP_ARTIST_CHANGED)
    text = artistName != null ? i18n.MUSIC_TOP_ARTIST({ artistName }) : i18n.MUSIC_NEW_TOP_ARTIST;
  else
    text =
      username != null && username.length > 0
        ? i18n.MUSIC_TOP_LISTENER({ username, usernameHook: usernameHook(user, author, actions) })
        : i18n.MUSIC_NEW_TOP_LISTENER;
  return (
    <SystemMessage iconNode={<MusicIcon size="xs" />} timestamp={message.timestamp} compact={compact}>
      {text}
      <SystemMessage.Action onClick={() => actions.onOpenGuildSpace?.(guildId)}>
        {i18n.CHECK_IT_OUT}
      </SystemMessage.Action>
    </SystemMessage>
  );
};

GuildSpaceMusic.displayName = 'GuildSpaceMusic';

/** "{user}, {user} and 3 others are using the whiteboard." */
const GuildSpaceWhiteboard = (props: RendererProps) => {
  const { message, guildId, resolver, actions, i18n, compact } = props;
  const whiteboard = message.guild_space_data?.whiteboard_busy;
  if (whiteboard == null) return null;
  const users = whiteboard.sampled_user_ids
    .map((id) => resolver.user(id) as APIUser | null)
    .filter((user): user is APIUser => user != null)
    .slice(0, 2);
  const [first, second] = users;
  const firstAuthor = getMessageAuthor(first, resolver);
  const secondAuthor = getMessageAuthor(second, resolver);
  const additionalCount = whiteboard.connected_user_count - users.length;
  return (
    <SystemMessage iconNode={<PaintbrushThinIcon size="xs" />} timestamp={message.timestamp} compact={compact}>
      {users.length === 0 || additionalCount <= 0
        ? i18n.WHITEBOARD_ACTIVE
        : i18n.WHITEBOARD_USERS({
            displayCount: users.length,
            username: firstAuthor.nick,
            usernameHook: usernameHook(first, firstAuthor, actions),
            username2: secondAuthor.nick,
            username2Hook: usernameHook(second, secondAuthor, actions),
            additionalCount,
          })}
      {guildId != null ? (
        <SystemMessage.Action onClick={() => actions.onOpenGuildSpace?.(guildId)}>
          {i18n.CHECK_IT_OUT}
        </SystemMessage.Action>
      ) : null}
    </SystemMessage>
  );
};

GuildSpaceWhiteboard.displayName = 'GuildSpaceWhiteboard';

/** A server space update: who is on the whiteboard, the gaming leaderboard, or Popular Music. */
const GuildSpaceMessage = (props: RendererProps) => {
  const data = props.message.guild_space_data;
  if (data?.whiteboard_busy != null) return <GuildSpaceWhiteboard {...props} />;
  if (data?.leaderboard != null) return <GuildSpaceLeaderboard {...props} />;
  if (data?.music != null) return <GuildSpaceMusic {...props} />;
  return null;
};

GuildSpaceMessage.displayName = 'GuildSpaceMessage';

const RENDERERS: Partial<Record<number, (props: RendererProps) => ReactNode>> = {
  [MessageType.RecipientAdd]: RecipientAdd,
  [MessageType.RecipientRemove]: RecipientRemove,
  [MessageType.Call]: Call,
  [MessageType.ChannelNameChange]: ChannelNameChange,
  [MessageType.ChannelIconChange]: ChannelIconChange,
  [MessageType.ChannelPinnedMessage]: PinnedMessage,
  [MessageType.UserJoin]: UserJoin,
  [MessageType.GuildBoost]: GuildBoost,
  [MessageType.GuildBoostTier1]: GuildBoost,
  [MessageType.GuildBoostTier2]: GuildBoost,
  [MessageType.GuildBoostTier3]: GuildBoost,
  [MessageType.ChannelFollowAdd]: ChannelFollowAdd,
  [UndocumentedMessageType.GuildStream]: GuildStream,
  [MessageType.GuildDiscoveryDisqualified]: GuildDiscovery,
  [MessageType.GuildDiscoveryRequalified]: GuildDiscovery,
  [MessageType.GuildDiscoveryGracePeriodInitialWarning]: GuildDiscovery,
  [MessageType.GuildDiscoveryGracePeriodFinalWarning]: GuildDiscovery,
  [MessageType.ThreadCreated]: ThreadCreated,
  [MessageType.ThreadStarterMessage]: ThreadStarterMessage,
  [MessageType.StageStart]: StageMessage,
  [MessageType.StageEnd]: StageMessage,
  [MessageType.StageSpeaker]: StageMessage,
  [UndocumentedMessageType.StageRaiseHand]: StageMessage,
  [MessageType.StageTopic]: StageMessage,
  [MessageType.GuildApplicationPremiumSubscription]: GuildApplicationPremiumSubscription,
  [UndocumentedMessageType.ChannelLinkedToLobby]: ChannelLinkedToLobby,
  [UndocumentedMessageType.GuildJoinRequestAcceptNotification]: GuildJoinRequestNotification,
  [UndocumentedMessageType.GuildJoinRequestRejectNotification]: GuildJoinRequestNotification,
  [UndocumentedMessageType.GuildJoinRequestWithdrawnNotification]: GuildJoinRequestNotification,
  [UndocumentedMessageType.ReportToModDeletedMessage]: ReportToMod,
  [UndocumentedMessageType.ReportToModTimeoutUser]: ReportToMod,
  [UndocumentedMessageType.ReportToModKickUser]: ReportToMod,
  [UndocumentedMessageType.ReportToModBanUser]: ReportToMod,
  [UndocumentedMessageType.ReportToModClosedReport]: ReportToMod,
  [UndocumentedMessageType.FriendRequestAccepted]: FriendRequestAccepted,
  [UndocumentedMessageType.PrivateChannelIntegrationAdded]: PrivateChannelIntegration,
  [UndocumentedMessageType.PrivateChannelIntegrationRemoved]: PrivateChannelIntegration,
  [UndocumentedMessageType.VoiceSession]: VoiceSession,
  [MessageType.PollResult]: PollResult,
  [MessageType.RoleSubscriptionPurchase]: RoleSubscriptionPurchase,
  [MessageType.PurchaseNotification]: PurchaseNotification,
  [MessageType.GuildIncidentAlertModeEnabled]: IncidentMessage,
  [MessageType.GuildIncidentAlertModeDisabled]: IncidentMessage,
  [MessageType.GuildIncidentReportRaid]: IncidentMessage,
  [MessageType.GuildIncidentReportFalseAlarm]: IncidentMessage,
  [UndocumentedMessageType.GuildSpaceMessage]: GuildSpaceMessage,
};

/** Whether `<Message>` draws this type as a system message (others render nothing, like the client). */
export const hasSystemMessageRenderer = (message: Pick<APIMessage, 'type'>) => RENDERERS[message.type] != null;

export interface SystemMessageContentProps {
  message: APIMessage;
  /** The viewer: decides missed calls, the welcome sticker and friend request wording. */
  currentUserId?: string;
  compact?: boolean;
}

/** A system message's body (joins, pins, boosts, calls…), the way the client renders each type. */
export const SystemMessageContent = ({ message, currentUserId, compact = false }: SystemMessageContentProps) => {
  const resolvers = useMessageResolvers();
  const actions = useMessageActions();
  const i18n = useSystemMessageI18n();
  const resolver = createResolver(resolvers, message.resolved);
  const Renderer = RENDERERS[message.type];
  if (Renderer == null) return null;
  const author = getMessageAuthor(
    (resolver.user(message.author.id) as APIUser | null) ?? message.author,
    resolver,
    message.member,
  );
  const channel = resolver.channel(message.channel_id);
  const guildId = channel?.guild_id ?? message.guild_id ?? null;
  const guild = guildId != null ? (resolvers.resolveGuild?.(guildId) ?? null) : null;
  return (
    <Renderer
      message={message}
      author={author}
      channel={channel}
      guildId={guildId}
      guild={guild}
      currentUserId={currentUserId}
      compact={compact}
      resolver={resolver}
      resolvers={resolvers}
      actions={actions}
      i18n={i18n}
    />
  );
};

SystemMessageContent.displayName = 'SystemMessageContent';
