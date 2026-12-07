import { useMemo, useState } from 'react';
import {
  Message,
  MessageListItem,
  MessageType,
  UndocumentedMessageType,
  type APIEmbed,
  type APIGuildSpaceData,
  type APIMessage,
  type APIResolvedChannel,
  type APIResolvedGuild,
  type APIUser,
  type MessageActions,
  type MessageResolvers,
} from '@discord-mana/messages';
import type { StoryGroup } from '../../types';
import { BASE_MESSAGE, ChatList } from './message';

interface SystemMessageFixtureData {
  message: Partial<APIMessage> & Pick<APIMessage, 'author'>;
  users?: APIUser[];
  /** The message's channel (a guild text channel by default) and other channels it mentions. */
  channel?: APIResolvedChannel;
  channels?: APIResolvedChannel[];
  guild?: Partial<APIResolvedGuild>;
  current_user_id?: string;
  /** false: the viewer may not send messages. */
  can?: boolean;
  /** Image URLs for emojis, by custom emoji id or unicode emoji (both sides use them). */
  emoji_urls?: Record<string, string>;
  /** Draws the compact message display. */
  compact?: boolean;
}

const fixtureFiles = import.meta.glob<{ story: string; data: SystemMessageFixtureData }>(
  '../../../../../scripts/fixtures/system-message/*.json',
  { eager: true, import: 'default' },
);

const ASSETS = `${window.location.origin}/messages`;
const withAssets = <T,>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll('{{assets}}', ASSETS));

const fixtures = Object.fromEntries(
  Object.entries(fixtureFiles)
    .map(
      ([file, fixture]) =>
        [
          `system-message/${file
            .split('/')
            .pop()!
            .replace(/\.json$/, '')}`,
          withAssets(fixture.data),
        ] as const,
    )
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })),
);

const GUILD_ID = '1100000000000000000';
const CHANNEL: APIResolvedChannel = { id: '1200000000000000000', type: 0, guild_id: GUILD_ID, name: 'general' };
const ME = '1000000000000000099';

/** The stores the reference renderer patches, as resolvers. */
const useFixtureResolvers = (data: SystemMessageFixtureData | undefined) =>
  useMemo<MessageResolvers>(() => {
    const channel = { ...(data?.channel ?? CHANNEL), can_send_messages: data?.can !== false };
    const channels = [channel, ...(data?.channels ?? [])];
    const users = [...(data?.users ?? []), ...(channel.recipients ?? [])];
    return {
      getEmojiURL: ({ id, name }) => {
        const key = id ?? name;
        return key != null ? (data?.emoji_urls?.[key] ?? null) : null;
      },
      resolveUser: (id) => users.find((user) => user.id === id),
      resolveChannel: (id) => channels.find((candidate) => candidate.id === id),
      resolveGuild: (id) =>
        id === channel.guild_id
          ? {
              id,
              name: data?.guild?.name ?? 'Wumpus Hangout',
              system_channel_flags: data?.guild?.system_channel_flags ?? 0,
            }
          : null,
    };
  }, [data]);

const SystemMessageFixture = ({ fixture }: { fixture: string }) => {
  const data = fixtures[fixture];
  const message = useMemo(() => (data == null ? null : { ...BASE_MESSAGE, ...data.message }), [data]);
  const resolvers = useFixtureResolvers(data);
  if (message == null) return null;
  return (
    <ChatList>
      <MessageListItem message={message}>
        <Message
          message={message}
          resolvers={resolvers}
          currentUserId={data?.current_user_id ?? ME}
          compact={data?.compact}
        />
      </MessageListItem>
    </ChatList>
  );
};

SystemMessageFixture.displayName = 'SystemMessageFixture';

const user = (id: string, username: string, globalName: string, avatar: string): APIUser => ({
  id,
  username,
  global_name: globalName,
  avatar: null,
  discriminator: '0',
  avatar_url: `${ASSETS}/${avatar}`,
});

const WUMPUS = user('1000000000000000001', 'wumpus', 'Wumpus', 'avatar.png');
const CLYDE = user('1000000000000000003', 'clyde', 'Clyde', 'avatar.png');
const YOU = user(ME, 'you', 'You', 'small.png');
const HELPER: APIUser = { ...user('1000000000000000002', 'helper', 'helper', 'avatar.png'), bot: true };
const NELLY = user('1000000000000000004', 'nelly', 'Nelly', 'avatar.png');
const USERS = [WUMPUS, CLYDE, NELLY, YOU, HELPER];

const GROUP_DM: APIResolvedChannel = {
  id: '1200000000000000001',
  type: 3,
  name: 'Weekend plans',
  recipients: [WUMPUS],
};
const DM: APIResolvedChannel = { id: '1200000000000000002', type: 1, recipients: [WUMPUS] };
const THREAD: APIResolvedChannel = {
  id: '1200000000000000003',
  type: 11,
  guild_id: GUILD_ID,
  name: 'Release planning',
  parent_id: CHANNEL.id,
};

const VOICE_CHANNEL: APIResolvedChannel = {
  id: '1200000000000000050',
  type: 2,
  guild_id: GUILD_ID,
  name: 'Gaming Lounge',
};
const HELPER_APP = { id: HELPER.id, name: 'Helper', icon: null, bot: HELPER };

/** A message id whose timestamp is `ms` after the Discord epoch (picks the join wording and welcome sticker). */
const snowflakeAt = (ms: number, index = 0) => String((BigInt(ms) << 22n) + BigInt(index));
/** Join variants repeat every 13 ms of the id's timestamp. */
const joinMessageId = (variant: number) => snowflakeAt(1_764_158_400_000 - 1_420_070_400_000 + variant);

/** A message of the given type; without an id of its own, the list numbers it (so it keeps its id across renders). */
const systemMessage = (type: number, overrides: Partial<APIMessage> = {}): APIMessage => ({
  ...BASE_MESSAGE,
  id: '',
  type,
  author: WUMPUS,
  ...overrides,
});

const useStoryActions = () => {
  const [log, setLog] = useState<string | null>(null);
  const actions = useMemo<Partial<MessageActions>>(() => {
    const record =
      (name: string) =>
      (...args: unknown[]) =>
        setLog(
          `${name}(${args
            .filter((arg) => typeof arg !== 'object' || (arg != null && !('nativeEvent' in arg)))
            .map((arg) => JSON.stringify(arg))
            .join(', ')})`,
        );
    return {
      onClickUser: (clicked) => record('onClickUser')(clicked.username),
      onJumpToMessage: record('onJumpToMessage'),
      onOpenPins: record('onOpenPins'),
      onWave: (sticker) => record('onWave')(sticker.name),
      onJoinCall: record('onJoinCall'),
      onOpenThread: record('onOpenThread'),
      onViewThreads: record('onViewThreads'),
      onOpenGuild: record('onOpenGuild'),
      onOpenGuildSettings: record('onOpenGuildSettings'),
      onEditGroup: record('onEditGroup'),
      onClickBoost: record('onClickBoost'),
      onOpenRoleSubscriptions: record('onOpenRoleSubscriptions'),
      onOpenGuildProduct: record('onOpenGuildProduct'),
      onJoinStream: record('onJoinStream'),
      onOpenGuildSpace: record('onOpenGuildSpace'),
    };
  }, []);
  return { actions, log };
};

const resolversFor = (channel: APIResolvedChannel, guild?: Partial<APIResolvedGuild>): MessageResolvers => {
  const channels = [CHANNEL, GROUP_DM, DM, THREAD, VOICE_CHANNEL, channel];
  return {
    resolveUser: (id) => USERS.find((candidate) => candidate.id === id),
    resolveChannel: (id) => channels.find((candidate) => candidate.id === id),
    resolveGuild: (id) => (id === GUILD_ID ? { id, name: 'Wumpus Hangout', ...guild } : null),
    getPlayingActivityName: (id) => (id === WUMPUS.id ? 'Minecraft' : null),
  };
};

/** Renders system messages in a chat-like list, logging what their links and buttons call. */
const SystemMessageList = ({
  messages,
  channel = CHANNEL,
  guild,
}: {
  messages: APIMessage[];
  channel?: APIResolvedChannel;
  guild?: Partial<APIResolvedGuild>;
}) => {
  const { actions, log } = useStoryActions();
  const resolvers = useMemo(() => resolversFor(channel, guild), [channel, guild]);
  return (
    <div style={{ width: '100%', maxWidth: 640 }}>
      <ChatList>
        {messages.map((item, index) => {
          const message = {
            ...item,
            id: item.id || snowflakeAt(1_764_158_400_000 - 1_420_070_400_000, index + 1),
            channel_id: channel.id,
          };
          return (
            <MessageListItem key={message.id} message={message}>
              <Message message={message} resolvers={resolvers} actions={actions} currentUserId={ME} />
            </MessageListItem>
          );
        })}
      </ChatList>
      <pre style={{ color: 'var(--text-muted)', fontSize: 12, minHeight: 16, whiteSpace: 'pre-wrap' }}>{log ?? ''}</pre>
    </div>
  );
};

SystemMessageList.displayName = 'SystemMessageList';

const HOUR = 3_600_000;
const ended = (ms: number) => new Date(Date.parse(BASE_MESSAGE.timestamp) + ms).toISOString();
const CALL_ENDS: Record<string, number | null> = {
  seconds: 20_000,
  minutes: 12 * 60_000,
  hours: 2 * HOUR,
  ongoing: null,
};

const JoinStory = ({ variant, bot, welcome }: { variant: number; bot: boolean; welcome: boolean }) => (
  <SystemMessageList
    guild={{ system_channel_flags: welcome ? 0 : 1 << 3 }}
    messages={[
      bot
        ? systemMessage(MessageType.UserJoin, { author: HELPER, actor: WUMPUS })
        : systemMessage(MessageType.UserJoin, { id: joinMessageId(variant) }),
    ]}
  />
);

JoinStory.displayName = 'JoinStory';

const BOOST_TYPES = [
  MessageType.GuildBoost,
  MessageType.GuildBoostTier1,
  MessageType.GuildBoostTier2,
  MessageType.GuildBoostTier3,
];

const BoostStory = ({ tier, count }: { tier: number; count: number }) => (
  <SystemMessageList messages={[systemMessage(BOOST_TYPES[tier], { content: String(count) })]} />
);

BoostStory.displayName = 'BoostStory';

const CallStory = ({ missed, length }: { missed: boolean; length: string }) => {
  const end = CALL_ENDS[length];
  return (
    <SystemMessageList
      channel={DM}
      messages={[
        systemMessage(MessageType.Call, {
          call: {
            participants: missed && end != null ? [WUMPUS.id] : [WUMPUS.id, ME],
            ended_timestamp: end != null ? ended(end) : null,
          },
        }),
      ]}
    />
  );
};

CallStory.displayName = 'CallStory';

const PinStory = ({ withLink }: { withLink: boolean }) => (
  <SystemMessageList
    messages={[
      systemMessage(MessageType.ChannelPinnedMessage, {
        message_reference: withLink
          ? { type: 0, message_id: '1299999999999999999', channel_id: CHANNEL.id, guild_id: GUILD_ID }
          : undefined,
      }),
    ]}
  />
);

PinStory.displayName = 'PinStory';

const GROUP_KINDS: Record<string, APIResolvedChannel> = { group: GROUP_DM, thread: THREAD };

const RecipientStory = ({ kind, change }: { kind: string; change: string }) => (
  <SystemMessageList
    channel={GROUP_KINDS[kind]}
    messages={[
      systemMessage(change === 'add' ? MessageType.RecipientAdd : MessageType.RecipientRemove, {
        mentions: [change === 'leave' && kind === 'group' ? WUMPUS : CLYDE],
      }),
    ]}
  />
);

RecipientStory.displayName = 'RecipientStory';

const ChannelChangeStory = ({ kind, change }: { kind: string; change: string }) => {
  const group = kind === 'group';
  return (
    <SystemMessageList
      channel={group ? GROUP_DM : CHANNEL}
      messages={[
        group && change === 'icon'
          ? systemMessage(MessageType.ChannelIconChange)
          : systemMessage(MessageType.ChannelNameChange, {
              content: group && change === 'remove' ? '' : group ? 'Weekend plans' : 'announcements',
            }),
      ]}
    />
  );
};

ChannelChangeStory.displayName = 'ChannelChangeStory';

const DISCOVERY_TYPES = {
  disqualified: MessageType.GuildDiscoveryDisqualified,
  requalified: MessageType.GuildDiscoveryRequalified,
  initial: MessageType.GuildDiscoveryGracePeriodInitialWarning,
  final: MessageType.GuildDiscoveryGracePeriodFinalWarning,
};

const DiscoveryStory = ({ kind }: { kind: keyof typeof DISCOVERY_TYPES }) => (
  <SystemMessageList messages={[systemMessage(DISCOVERY_TYPES[kind])]} />
);

DiscoveryStory.displayName = 'DiscoveryStory';

const ThreadStory = ({ kind }: { kind: string }) => (
  <SystemMessageList
    channel={kind === 'created' ? CHANNEL : THREAD}
    messages={[
      kind === 'created'
        ? systemMessage(MessageType.ThreadCreated, {
            content: THREAD.name ?? '',
            message_reference: { channel_id: THREAD.id, guild_id: GUILD_ID },
          })
        : systemMessage(MessageType.ThreadStarterMessage, {
            message_reference: { channel_id: CHANNEL.id, message_id: THREAD.id, guild_id: GUILD_ID },
            referenced_message: kind === 'deleted' ? null : undefined,
          }),
    ]}
  />
);

ThreadStory.displayName = 'ThreadStory';

const STAGE_TYPES = {
  start: MessageType.StageStart,
  end: MessageType.StageEnd,
  speaker: MessageType.StageSpeaker,
  raiseHand: UndocumentedMessageType.StageRaiseHand,
  topic: MessageType.StageTopic,
};

const StageStory = ({ kind }: { kind: keyof typeof STAGE_TYPES }) => (
  <SystemMessageList messages={[systemMessage(STAGE_TYPES[kind], { content: 'Community Q&A' })]} />
);

StageStory.displayName = 'StageStory';

const REPORT_TYPES = {
  ban: UndocumentedMessageType.ReportToModBanUser,
  kick: UndocumentedMessageType.ReportToModKickUser,
  timeout: UndocumentedMessageType.ReportToModTimeoutUser,
  deleted: UndocumentedMessageType.ReportToModDeletedMessage,
  closed: UndocumentedMessageType.ReportToModClosedReport,
};

const ReportToModStory = ({ kind }: { kind: keyof typeof REPORT_TYPES }) => (
  <SystemMessageList messages={[systemMessage(REPORT_TYPES[kind], { mentions: [CLYDE] })]} />
);

ReportToModStory.displayName = 'ReportToModStory';

const FriendRequestStory = ({ byYou, note }: { byYou: boolean; note: string }) => (
  <SystemMessageList
    channel={DM}
    messages={[
      systemMessage(UndocumentedMessageType.FriendRequestAccepted, { author: byYou ? YOU : WUMPUS, content: note }),
    ]}
  />
);

FriendRequestStory.displayName = 'FriendRequestStory';

const OtherStory = ({ kind }: { kind: string }) => {
  const messages: Record<string, APIMessage> = {
    follow: systemMessage(MessageType.ChannelFollowAdd, {
      content: 'Discord Developers #announcements',
      message_reference: { channel_id: '1200000000000000010', guild_id: '1100000000000000010' },
    }),
    premium: systemMessage(MessageType.GuildApplicationPremiumSubscription, {
      application: { id: HELPER.id, name: 'Helper' },
    }),
    joinRequestAccepted: systemMessage(UndocumentedMessageType.GuildJoinRequestAcceptNotification),
    joinRequestRejected: systemMessage(UndocumentedMessageType.GuildJoinRequestRejectNotification),
    joinRequestWithdrawn: systemMessage(UndocumentedMessageType.GuildJoinRequestWithdrawnNotification),
  };
  return <SystemMessageList messages={[messages[kind]]} />;
};

OtherStory.displayName = 'OtherStory';

const pollField = (name: string, value: string) => ({ name, value, inline: false });

const POLL_RESULTS: Record<string, APIEmbed['fields']> = {
  winner: [
    pollField('poll_question_text', 'Which snack should we order for the stream?'),
    pollField('victor_answer_votes', '7'),
    pollField('total_votes', '12'),
    pollField('victor_answer_id', '2'),
    pollField('victor_answer_text', 'Pizza'),
    pollField('victor_answer_emoji_name', '🍕'),
  ],
  tie: [
    pollField('poll_question_text', 'Which snack should we order for the stream?'),
    pollField('victor_answer_votes', '3'),
    pollField('total_votes', '6'),
  ],
  noVotes: [
    pollField('poll_question_text', 'Which snack should we order for the stream?'),
    pollField('victor_answer_votes', '0'),
    pollField('total_votes', '0'),
  ],
};

const pollResult = (kind: string) =>
  systemMessage(MessageType.PollResult, {
    message_reference: { type: 0, message_id: '1299999999999999999', channel_id: CHANNEL.id, guild_id: GUILD_ID },
    embeds: [{ type: 'poll_result', fields: POLL_RESULTS[kind] }],
  });

const PollResultStory = ({ kind }: { kind: string }) => <SystemMessageList messages={[pollResult(kind)]} />;

PollResultStory.displayName = 'PollResultStory';

const roleSubscription = (months: number) =>
  systemMessage(MessageType.RoleSubscriptionPurchase, {
    role_subscription_data: {
      role_subscription_listing_id: '1400000000000000001',
      tier_name: 'Gold',
      total_months_subscribed: months,
      is_renewal: months > 1,
    },
  });

const PRODUCT_PURCHASE = systemMessage(MessageType.PurchaseNotification, {
  purchase_notification: {
    type: 0,
    guild_product_purchase: { listing_id: '1400000000000000000', product_name: 'Wumpus Wallpaper Pack' },
  },
});

const PurchaseStory = ({ kind, months }: { kind: string; months: number }) => (
  <SystemMessageList messages={[kind === 'product' ? PRODUCT_PURCHASE : roleSubscription(months)]} />
);

PurchaseStory.displayName = 'PurchaseStory';

const VOICE_PARTICIPANTS = [WUMPUS.id, CLYDE.id, NELLY.id, YOU.id, HELPER.id];

const voiceMessage = (kind: string, participants: number) => {
  const reference = { channel_id: VOICE_CHANNEL.id, guild_id: GUILD_ID };
  switch (kind) {
    case 'hangoutEnded':
      return systemMessage(UndocumentedMessageType.VoiceSession, {
        message_reference: reference,
        call: { participants: VOICE_PARTICIPANTS.slice(0, participants), ended_timestamp: ended(HOUR) },
      });
    case 'live':
      return systemMessage(UndocumentedMessageType.GuildStream, { message_reference: reference });
    case 'liveEnded':
      return systemMessage(UndocumentedMessageType.GuildStream, {
        message_reference: reference,
        call: { participants: [WUMPUS.id], ended_timestamp: ended(2 * HOUR) },
      });
    default:
      return systemMessage(UndocumentedMessageType.VoiceSession, { message_reference: reference });
  }
};

const VoiceStory = ({ kind, participants }: { kind: string; participants: number }) => (
  <SystemMessageList messages={[voiceMessage(kind, participants)]} />
);

VoiceStory.displayName = 'VoiceStory';

const INCIDENT_TYPES = {
  enabled: MessageType.GuildIncidentAlertModeEnabled,
  disabled: MessageType.GuildIncidentAlertModeDisabled,
  raid: MessageType.GuildIncidentReportRaid,
  falseAlarm: MessageType.GuildIncidentReportFalseAlarm,
};

const incident = (kind: keyof typeof INCIDENT_TYPES) =>
  systemMessage(INCIDENT_TYPES[kind], { content: kind === 'enabled' ? ended(6 * HOUR) : '' });

const IncidentStory = ({ kind }: { kind: keyof typeof INCIDENT_TYPES }) => (
  <SystemMessageList messages={[incident(kind)]} />
);

IncidentStory.displayName = 'IncidentStory';

const lobbyMessage = () =>
  systemMessage(UndocumentedMessageType.ChannelLinkedToLobby, { application: HELPER_APP, application_id: HELPER.id });

const appMessage = (kind: string) =>
  systemMessage(
    kind === 'added'
      ? UndocumentedMessageType.PrivateChannelIntegrationAdded
      : UndocumentedMessageType.PrivateChannelIntegrationRemoved,
    { application: HELPER_APP, application_id: HELPER.id },
  );

const AppStory = ({ kind }: { kind: string }) =>
  kind === 'lobby' ? (
    <SystemMessageList messages={[lobbyMessage()]} />
  ) : (
    <SystemMessageList channel={GROUP_DM} messages={[appMessage(kind)]} />
  );

AppStory.displayName = 'AppStory';

/** Server space updates (GUILD_SPACE_MESSAGE): the gaming leaderboard, Popular Music and the whiteboard. */
const GAME_TIME = 12 * 3_600_000 + 34 * 60_000;
const spaceMessage = (kind: string, event = 1, stat = 1): APIMessage => {
  const author: APIUser = { ...WUMPUS, id: '1000000000000000000', username: 'discord', global_name: 'Discord' };
  const data: APIGuildSpaceData =
    kind === 'leaderboard'
      ? {
          leaderboard: {
            event,
            stat,
            user_id: WUMPUS.id,
            secondary_user_id: event === 3 ? CLYDE.id : null,
            value: stat === 1 ? 0 : 5,
            secondary_value: GAME_TIME,
          },
        }
      : kind === 'music'
        ? { music: { event, track_title: 'Wumpus Groove', artist_name: 'The Clydes', user_id: NELLY.id } }
        : {
            whiteboard_busy: {
              sampled_user_ids: [WUMPUS.id, CLYDE.id, NELLY.id].slice(0, stat),
              connected_user_count: 5,
            },
          };
  return systemMessage(UndocumentedMessageType.GuildSpaceMessage, {
    author: { ...author, system: true },
    guild_space_data: data,
  });
};

const ServerSpaceStory = ({
  kind,
  event,
  stat,
  users,
}: {
  kind: string;
  event: string;
  stat: string;
  users: number;
}) => (
  <SystemMessageList messages={[spaceMessage(kind, Number(event), kind === 'whiteboard' ? users : Number(stat))]} />
);

ServerSpaceStory.displayName = 'ServerSpaceStory';

const PINNED_REFERENCE = { type: 0, message_id: '1299999999999999999', channel_id: CHANNEL.id, guild_id: GUILD_ID };
const FOLLOWED_REFERENCE = { channel_id: '1200000000000000010', guild_id: '1100000000000000010' };

/** Messages people and apps send, for comparison with the system messages around them. */
const userMessages = (): APIMessage[] => [
  systemMessage(MessageType.Default, { content: 'Hey everyone! The stream starts at 8.' }),
  systemMessage(MessageType.Reply, {
    author: CLYDE,
    content: 'See you there!',
    message_reference: { message_id: '1299999999999999999', channel_id: CHANNEL.id, guild_id: GUILD_ID },
    referenced_message: { ...BASE_MESSAGE, id: '1299999999999999999', content: 'Who is joining tonight?' },
  }),
  systemMessage(MessageType.ChatInputCommand, {
    author: HELPER,
    content: 'Pong! 42 ms',
    interaction_metadata: { id: '1500000000000000001', type: 2, user: WUMPUS, name: 'ping', command_type: 1 },
  }),
];

/** A server channel's system messages, in type order. */
const channelMessages = (): APIMessage[] => [
  systemMessage(MessageType.UserJoin, { id: joinMessageId(0) }),
  systemMessage(MessageType.UserJoin, { author: HELPER, actor: WUMPUS }),
  systemMessage(MessageType.ChannelPinnedMessage, { message_reference: PINNED_REFERENCE }),
  systemMessage(MessageType.GuildBoost),
  systemMessage(MessageType.GuildBoostTier1, { content: '2' }),
  systemMessage(MessageType.GuildBoostTier2, { content: '3' }),
  systemMessage(MessageType.GuildBoostTier3, { content: '5' }),
  systemMessage(MessageType.ChannelFollowAdd, {
    content: 'Discord Developers #announcements',
    message_reference: FOLLOWED_REFERENCE,
  }),
  voiceMessage('live', 0),
  voiceMessage('liveEnded', 0),
  systemMessage(MessageType.GuildDiscoveryDisqualified),
  systemMessage(MessageType.GuildDiscoveryRequalified),
  systemMessage(MessageType.GuildDiscoveryGracePeriodInitialWarning),
  systemMessage(MessageType.GuildDiscoveryGracePeriodFinalWarning),
  systemMessage(MessageType.ThreadCreated, {
    content: THREAD.name ?? '',
    message_reference: { channel_id: THREAD.id, guild_id: GUILD_ID },
  }),
  roleSubscription(1),
  roleSubscription(6),
  systemMessage(MessageType.StageStart, { content: 'Community Q&A' }),
  systemMessage(MessageType.StageEnd, { content: 'Community Q&A' }),
  systemMessage(MessageType.StageSpeaker),
  systemMessage(UndocumentedMessageType.StageRaiseHand),
  systemMessage(MessageType.StageTopic, { content: 'Community Q&A' }),
  systemMessage(MessageType.GuildApplicationPremiumSubscription, { application: { id: HELPER.id, name: 'Helper' } }),
  incident('enabled'),
  incident('disabled'),
  incident('raid'),
  incident('falseAlarm'),
  PRODUCT_PURCHASE,
  pollResult('winner'),
  lobbyMessage(),
  systemMessage(UndocumentedMessageType.GuildJoinRequestAcceptNotification),
  systemMessage(UndocumentedMessageType.GuildJoinRequestRejectNotification),
  systemMessage(UndocumentedMessageType.GuildJoinRequestWithdrawnNotification),
  voiceMessage('hangout', 0),
  voiceMessage('hangoutEnded', 3),
  spaceMessage('whiteboard', 1, 2),
  spaceMessage('leaderboard', 1, 1),
  spaceMessage('leaderboard', 2, 2),
  spaceMessage('leaderboard', 3, 3),
  spaceMessage('music', 1),
  spaceMessage('music', 2),
  spaceMessage('music', 3),
];

/** A report's thread: members and the moderators' actions. */
const threadMessages = (): APIMessage[] => [
  systemMessage(MessageType.ThreadStarterMessage, {
    message_reference: { channel_id: CHANNEL.id, message_id: THREAD.id, guild_id: GUILD_ID },
    referenced_message: null,
  }),
  systemMessage(MessageType.RecipientAdd, { mentions: [CLYDE] }),
  systemMessage(MessageType.RecipientRemove, { mentions: [CLYDE] }),
  systemMessage(MessageType.ChannelNameChange, { content: 'Release planning' }),
  ...Object.values(REPORT_TYPES).map((type) => systemMessage(type, { mentions: [CLYDE] })),
];

const groupMessages = (): APIMessage[] => [
  systemMessage(MessageType.RecipientAdd, { mentions: [CLYDE] }),
  systemMessage(MessageType.RecipientRemove, { mentions: [CLYDE] }),
  systemMessage(MessageType.RecipientRemove, { mentions: [WUMPUS] }),
  systemMessage(MessageType.Call, { call: { participants: [WUMPUS.id, ME], ended_timestamp: ended(12 * 60_000) } }),
  systemMessage(MessageType.Call, { call: { participants: [WUMPUS.id], ended_timestamp: ended(20_000) } }),
  systemMessage(MessageType.Call, { call: { participants: [WUMPUS.id], ended_timestamp: null } }),
  systemMessage(MessageType.ChannelNameChange, { content: 'Weekend plans' }),
  systemMessage(MessageType.ChannelNameChange, { content: '' }),
  systemMessage(MessageType.ChannelIconChange),
  appMessage('added'),
  appMessage('removed'),
];

const dmMessages = (): APIMessage[] => [
  systemMessage(UndocumentedMessageType.FriendRequestAccepted, { content: 'We met at the game night.' }),
  systemMessage(UndocumentedMessageType.FriendRequestAccepted, { author: YOU }),
];

const ListHeading = ({ children }: { children: string }) => (
  <h3 style={{ color: 'var(--text-muted)', font: '600 12px var(--font-primary)', margin: '16px 16px 4px' }}>
    {children}
  </h3>
);

ListHeading.displayName = 'ListHeading';

/** One message of every type, the way they'd scroll by in a server channel, a thread, a group DM and a DM. */
const AllMessageTypesStory = () => {
  const lists = useMemo(
    () => [
      { title: 'Server channel', channel: CHANNEL, messages: [...userMessages(), ...channelMessages()] },
      { title: 'Thread', channel: THREAD, messages: threadMessages() },
      { title: 'Group DM', channel: GROUP_DM, messages: groupMessages() },
      { title: 'Direct message', channel: DM, messages: dmMessages() },
    ],
    [],
  );
  return (
    <div>
      {lists.map(({ title, channel, messages }) => (
        <div key={title}>
          <ListHeading>{title}</ListHeading>
          <SystemMessageList channel={channel} messages={messages} />
        </div>
      ))}
    </div>
  );
};

AllMessageTypesStory.displayName = 'AllMessageTypesStory';

const options = (values: Record<string, string>) => Object.entries(values).map(([value, label]) => ({ label, value }));

const LEADERBOARD_EVENTS = options({ 1: 'Competition ended', 2: 'Competition started', 3: 'New leader' });
const MUSIC_EVENTS = options({ 1: 'New top song', 2: 'New top artist', 3: 'New top listener' });

const systemMessages: StoryGroup = {
  title: 'System messages',
  stories: [
    {
      name: 'All message types',
      id: 'system-messages',
      component: AllMessageTypesStory,
      docs: 'One message of every type, in a server channel, a thread, a group DM and a direct message.',
    },
    {
      name: 'Join',
      id: 'system-message-join',
      component: JoinStory,
      docs: 'Someone joins the server, or an app is added. The welcome line comes from the message id, and the sticker from the viewer’s and the message’s ids.',
      controls: {
        bot: { label: 'An app was added', type: 'boolean', defaultValue: false },
        variant: {
          label: 'Welcome line',
          type: 'slider',
          minValue: 0,
          maxValue: 12,
          defaultValue: 0,
          isVisible: ({ bot }) => bot !== true,
        },
        welcome: {
          label: 'Sticker reply ("Wave to say hi!")',
          type: 'boolean',
          defaultValue: true,
          isVisible: ({ bot }) => bot !== true,
        },
      },
    },
    {
      name: 'Boost',
      id: 'system-message-boost',
      component: BoostStory,
      docs: 'Someone boosts the server, and maybe unlocks a new level. The message content is the number of boosts.',
      controls: {
        tier: {
          label: 'Level reached',
          type: 'select',
          defaultValue: 0,
          options: [
            { label: 'None', value: 0 },
            { label: 'Level 1', value: 1 },
            { label: 'Level 2', value: 2 },
            { label: 'Level 3', value: 3 },
          ],
        },
        count: { label: 'Boosts', type: 'slider', minValue: 1, maxValue: 10, defaultValue: 1 },
      },
    },
    {
      name: 'Call',
      id: 'system-message-call',
      component: CallStory,
      docs: 'A call in a DM: missed when the viewer didn’t join it, with "Join the call" while it’s ongoing.',
      controls: {
        length: {
          label: 'Length',
          type: 'select',
          defaultValue: 'minutes',
          options: options({ seconds: 'A few seconds', minutes: '12 minutes', hours: '2 hours', ongoing: 'Ongoing' }),
        },
        // A call is only missed once it has ended.
        missed: {
          label: 'Missed',
          type: 'boolean',
          defaultValue: false,
          isVisible: ({ length }) => length !== 'ongoing',
        },
      },
    },
    {
      name: 'Pin',
      id: 'system-message-pin',
      component: PinStory,
      docs: 'Someone pins a message; "a message" jumps to it (onJumpToMessage).',
      controls: { withLink: { label: 'Links the message', type: 'boolean', defaultValue: true } },
    },
    {
      name: 'Members',
      id: 'system-message-recipients',
      component: RecipientStory,
      docs: 'People added to or removed from a group DM or a thread, or leaving a group DM.',
      controls: {
        kind: {
          label: 'Channel',
          type: 'select',
          defaultValue: 'group',
          options: options({ group: 'Group DM', thread: 'Thread' }),
        },
        // Leaving a thread doesn't post a message.
        change: {
          label: 'Change',
          type: 'select',
          defaultValue: 'add',
          options: options({ add: 'Added', remove: 'Removed', leave: 'Left' }),
          getOptions: ({ kind }) =>
            options(
              kind === 'thread'
                ? { add: 'Added', remove: 'Removed' }
                : { add: 'Added', remove: 'Removed', leave: 'Left' },
            ),
        },
      },
    },
    {
      name: 'Name and icon',
      id: 'system-message-channel-change',
      component: ChannelChangeStory,
      docs: 'A channel’s or group DM’s new name, and a group DM’s new icon.',
      controls: {
        kind: {
          label: 'Channel',
          type: 'select',
          defaultValue: 'channel',
          options: options({ channel: 'Server channel', group: 'Group DM' }),
        },
        // Only a group DM can lose its name or have an icon.
        change: {
          label: 'Change',
          type: 'select',
          defaultValue: 'name',
          options: options({ name: 'Name', remove: 'Name removed', icon: 'Icon' }),
          isVisible: ({ kind }) => kind === 'group',
        },
      },
    },
    {
      name: 'Discovery',
      id: 'system-message-discovery',
      component: DiscoveryStory,
      docs: 'Server Discovery notices: removed, eligible again, and the activity warnings.',
      controls: {
        kind: {
          label: 'Kind',
          type: 'select',
          defaultValue: 'disqualified',
          options: options({
            disqualified: 'Disqualified',
            requalified: 'Requalified',
            initial: 'Initial warning',
            final: 'Final warning',
          }),
        },
      },
    },
    {
      name: 'Threads',
      id: 'system-message-thread',
      component: ThreadStory,
      docs: 'A new thread, and a thread’s first message when it was deleted or isn’t loaded.',
      controls: {
        kind: {
          label: 'Kind',
          type: 'select',
          defaultValue: 'created',
          options: options({ created: 'Thread created', deleted: 'Starter deleted', notLoaded: 'Starter not loaded' }),
        },
      },
    },
    {
      name: 'Stage',
      id: 'system-message-stage',
      component: StageStory,
      docs: 'Stage events: started, ended, a new speaker, a raised hand and a topic change.',
      controls: {
        kind: {
          label: 'Kind',
          type: 'select',
          defaultValue: 'start',
          options: options({
            start: 'Start',
            end: 'End',
            speaker: 'Speaker',
            raiseHand: 'Raised hand',
            topic: 'Topic',
          }),
        },
      },
    },
    {
      name: 'Reports',
      id: 'system-message-report-to-mod',
      component: ReportToModStory,
      docs: 'Moderators’ actions in a report’s thread: ban, kick, timeout, deleted message and resolved.',
      controls: {
        kind: {
          label: 'Action',
          type: 'select',
          defaultValue: 'ban',
          options: options({
            ban: 'Ban',
            kick: 'Kick',
            timeout: 'Timeout',
            deleted: 'Deleted message',
            closed: 'Resolved',
          }),
        },
      },
    },
    {
      name: 'Friend request',
      id: 'system-message-friend-request',
      component: FriendRequestStory,
      docs: 'A friend request accepted, shown in the DM.',
      controls: {
        byYou: { label: 'Accepted by you', type: 'boolean', defaultValue: false },
        note: { label: 'Note', type: 'text', defaultValue: '' },
      },
    },
    {
      name: 'Other',
      id: 'system-message-other',
      component: OtherStory,
      docs: 'A followed announcement channel, an app upgraded to premium, and join request notifications.',
      controls: {
        kind: {
          label: 'Type',
          type: 'select',
          defaultValue: 'follow',
          options: options({
            follow: 'Channel followed',
            premium: 'App upgraded',
            joinRequestAccepted: 'Join request accepted',
            joinRequestRejected: 'Join request rejected',
            joinRequestWithdrawn: 'Join request withdrawn',
          }),
        },
      },
    },
    {
      name: 'Poll result',
      id: 'system-message-poll-result',
      component: PollResultStory,
      docs: 'A poll has closed: its winner, a tie or no votes. The title and "View Poll" jump to the poll.',
      controls: {
        kind: {
          label: 'Result',
          type: 'select',
          defaultValue: 'winner',
          options: options({ winner: 'Winner', tie: 'Tie', noVotes: 'No votes' }),
        },
      },
    },
    {
      name: 'Purchases',
      id: 'system-message-purchase',
      component: PurchaseStory,
      docs: 'A server subscription (a welcome card the first month, then a renewal line) and a server shop purchase.',
      controls: {
        kind: {
          label: 'Purchase',
          type: 'select',
          defaultValue: 'subscription',
          options: options({ subscription: 'Role subscription', product: 'Server product' }),
        },
        months: {
          label: 'Months subscribed',
          type: 'slider',
          minValue: 1,
          maxValue: 24,
          defaultValue: 1,
          isVisible: ({ kind }) => kind === 'subscription',
        },
      },
    },
    {
      name: 'Voice and streams',
      id: 'system-message-voice',
      component: VoiceStory,
      docs: 'Voice hangouts (started, and who hung out for how long) and live streams (live now, and ended).',
      controls: {
        kind: {
          label: 'Kind',
          type: 'select',
          defaultValue: 'hangout',
          options: options({
            hangout: 'Hangout started',
            hangoutEnded: 'Hangout ended',
            live: 'Live',
            liveEnded: 'Stream ended',
          }),
        },
        participants: {
          label: 'Hangout participants',
          type: 'slider',
          minValue: 1,
          maxValue: 5,
          defaultValue: 3,
          isVisible: ({ kind }) => kind === 'hangoutEnded',
        },
      },
    },
    {
      name: 'Safety alerts',
      id: 'system-message-incident',
      component: IncidentStory,
      docs: 'Safety alerts from AutoMod: security actions turned on or off, a raid reported and a false alarm.',
      controls: {
        kind: {
          label: 'Kind',
          type: 'select',
          defaultValue: 'enabled',
          options: options({
            enabled: 'Security actions enabled',
            disabled: 'Security actions disabled',
            raid: 'Raid reported',
            falseAlarm: 'False alarm',
          }),
        },
      },
    },
    {
      name: 'Server space',
      id: 'system-message-server-space',
      component: ServerSpaceStory,
      docs: 'Updates from a server’s space: the weekly gaming leaderboard (a competition started, a new leader, a winner with a crown), Popular Music’s new top song, artist or listener, and who is on the whiteboard. Their links call onOpenGuildSpace.',
      controls: {
        kind: {
          label: 'Kind',
          type: 'select',
          defaultValue: 'leaderboard',
          options: options({ leaderboard: 'Leaderboard', music: 'Popular Music', whiteboard: 'Whiteboard' }),
        },
        event: {
          label: 'Event',
          type: 'select',
          defaultValue: '1',
          options: LEADERBOARD_EVENTS,
          getOptions: ({ kind }) => (kind === 'music' ? MUSIC_EVENTS : LEADERBOARD_EVENTS),
          isVisible: ({ kind }) => kind !== 'whiteboard',
        },
        stat: {
          label: 'Ranked by',
          type: 'select',
          defaultValue: '1',
          options: options({ 1: 'Hours played', 2: 'Days played', 3: 'Unique games played' }),
          isVisible: ({ kind }) => kind === 'leaderboard',
        },
        users: {
          label: 'Named users',
          type: 'slider',
          minValue: 0,
          maxValue: 2,
          defaultValue: 2,
          isVisible: ({ kind }) => kind === 'whiteboard',
        },
      },
    },
    {
      name: 'Apps',
      id: 'system-message-app',
      component: AppStory,
      docs: 'An app added to or removed from a group DM, and a lobby linked to a channel.',
      controls: {
        kind: {
          label: 'Change',
          type: 'select',
          defaultValue: 'added',
          options: options({ added: 'Added to a group DM', removed: 'Removed from a group DM', lobby: 'Lobby linked' }),
        },
      },
    },
    {
      name: 'Fixtures',
      id: 'system-message-fixtures',
      component: SystemMessageFixture,
      docs: 'The payloads scripts/compare-messages.mjs renders with Discord’s modules.',
      controls: {
        fixture: {
          label: 'Fixture',
          type: 'select',
          defaultValue: Object.keys(fixtures)[0],
          options: Object.keys(fixtures).map((name) => ({ label: name, value: name })),
        },
      },
    },
  ],
};

export default systemMessages;
