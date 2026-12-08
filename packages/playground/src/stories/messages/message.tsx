import { useMemo, useState } from 'react';
import {
  MediaContextProvider,
  MediaViewerProvider,
  Message,
  MessageHoverBarButtons,
  type HoverBarEmoji,
  MessageListItem,
  MessageFlags,
  MessageType,
  type APIMessage,
  type APIMessageComponentInteractionData,
  type APIResolvedChannel,
  type APIResolvedGuild,
  type APIThreadChannel,
  type APIUser,
  type MessageResolvers,
} from '@discord-mana/messages';
import { renderEmbedMarkdown, renderMessageMarkdown } from '@discord-mana/markdown';
import type { StoryGroup } from '../../types';
import {
  DisplayNameStylesStoryContext,
  displayNameStylesFromProps,
  getDisplayNameStylesControls,
} from './display-name-styles';

interface MessageFixtureData {
  message: Partial<APIMessage> & Pick<APIMessage, 'author'>;
  /** Users the client would have in its user store (resolved for selects' default values). */
  users?: APIUser[];
  /** The message's channel (a server's text channel by default; `type: 1` for a DM). */
  channel?: APIResolvedChannel;
  /** Other channels and servers the client knows, e.g. a forwarded message's origin. */
  channels?: APIResolvedChannel[];
  guilds?: APIResolvedGuild[];
  /** Image URLs for emojis, by custom emoji id or unicode emoji (both sides use them). */
  emoji_urls?: Record<string, string>;
  /** Shortcodes of unicode emojis (the client's emoji database), for reaction labels. */
  emoji_names?: Record<string, string>;
  /** The last message of the message's `thread`, for the thread card. */
  thread_most_recent_message?: APIMessage;
  props?: {
    isInteracting?: boolean;
    selected?: boolean;
    replying?: boolean;
    compact?: boolean;
    isGroupStart?: boolean;
  };
  /** The hover bar's buttons (shown on hover); popouts render a plain box of `popout` [width, height]. */
  hover_bar?: {
    quick_reactions?: HoverBarEmoji[];
    react?: boolean;
    reply?: boolean;
    edit?: boolean;
    forward?: boolean;
    thread?: boolean;
    more?: boolean;
    popout?: [number, number];
  };
  /** Renders content, replies, embeds and Text Displays with @discord-mana/markdown (the reference with the client's). */
  markdown?: boolean;
}

const fixtureFiles = import.meta.glob<{ story: string; data: MessageFixtureData }>(
  '../../../../../scripts/fixtures/message/*.json',
  { eager: true, import: 'default' },
);

const ASSETS = `${window.location.origin}/messages`;
const withAssets = <T,>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll('{{assets}}', ASSETS));

export const BASE_MESSAGE: APIMessage = {
  id: '1300000000000000000',
  channel_id: '1200000000000000000',
  type: 0,
  content: '',
  timestamp: '2026-11-26T12:00:00.000Z',
  edited_timestamp: null,
  flags: 0,
  attachments: [],
  embeds: [],
  components: [],
  mentions: [],
  mention_roles: [],
  pinned: false,
  mention_everyone: false,
  tts: false,
  author: { id: '1000000000000000001', username: 'wumpus', global_name: 'Wumpus', avatar: null, discriminator: '0' },
};

const fixtures = Object.fromEntries(
  Object.entries(fixtureFiles)
    .map(
      ([file, fixture]) =>
        [
          `message/${file
            .split('/')
            .pop()!
            .replace(/\.json$/, '')}`,
          withAssets(fixture.data),
        ] as const,
    )
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })),
);

/** Renders like the chat: the message's `li` inside a list without bullets. */
export const ChatList = ({ children }: { children: React.ReactNode }) => (
  <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>{children}</ol>
);

const FixturePopout = ({ size }: { size?: [number, number] }) => (
  <div
    style={{
      width: size?.[0] ?? 200,
      height: size?.[1] ?? 120,
      background: 'var(--background-surface-higher)',
      borderRadius: 8,
    }}
  />
);

FixturePopout.displayName = 'FixturePopout';

const MessageFixture = ({ fixture }: { fixture: string }) => {
  const data = fixtures[fixture];
  const message = useMemo(() => (data == null ? null : { ...BASE_MESSAGE, ...data.message }), [data]);
  const resolvers = useMemo<MessageResolvers>(
    () => ({
      getEmojiURL: ({ id, name }) => {
        const key = id ?? name;
        return key != null ? (data?.emoji_urls?.[key] ?? null) : null;
      },
      resolveUser: (id) => data?.users?.find((user) => user.id === id),
      resolveChannel: (id) =>
        (data?.channel?.id === id ? data.channel : undefined) ?? data?.channels?.find((channel) => channel.id === id),
      resolveGuild: (id) => data?.guilds?.find((guild) => guild.id === id),
      searchUsers: (query) =>
        (data?.users ?? []).filter((user) => user.id !== data?.message.author.id && user.username.includes(query)),
      getEmojiName: ({ name }) => (name != null ? (data?.emoji_names?.[name] ?? name) : null),
      getThreadMostRecentMessage: () => data?.thread_most_recent_message,
    }),
    [data],
  );
  if (message == null) return null;
  return (
    // The reference renderer has no window store, so the client considers its window unfocused.
    <MediaContextProvider isWindowFocused={false}>
      <MediaViewerProvider>
        <ChatList>
          <MessageListItem message={message}>
            <Message
              message={message}
              resolvers={resolvers}
              renderMarkdown={data?.markdown ? renderMessageMarkdown : undefined}
              renderEmbedMarkdown={data?.markdown ? renderEmbedMarkdown : undefined}
              selected={data?.props?.selected}
              replying={data?.props?.replying}
              compact={data?.props?.compact}
              isGroupStart={data?.props?.isGroupStart}
              hoverBar={
                data?.hover_bar != null ? (
                  <MessageHoverBarButtons
                    canReact={data.hover_bar.react === true}
                    quickReactions={data.hover_bar.quick_reactions ?? []}
                    renderEmojiPicker={() => <FixturePopout size={data.hover_bar?.popout} />}
                    onReply={data.hover_bar.reply ? () => {} : undefined}
                    onEdit={data.hover_bar.edit ? () => {} : undefined}
                    onForward={data.hover_bar.forward ? () => {} : undefined}
                    onCreateThread={data.hover_bar.thread ? () => {} : undefined}
                    renderMoreMenu={
                      data.hover_bar.more ? () => <FixturePopout size={data.hover_bar?.popout} /> : undefined
                    }
                  />
                ) : undefined
              }
            />
          </MessageListItem>
        </ChatList>
      </MediaViewerProvider>
    </MediaContextProvider>
  );
};

MessageFixture.displayName = 'MessageFixture';

const AUTHOR = {
  id: '1000000000000000001',
  username: 'wumpus',
  global_name: 'Wumpus',
  avatar: null,
  discriminator: '0',
};
const DECORATED_AUTHOR = {
  ...AUTHOR,
  avatar_decoration_data: { asset: 'a_decoration', sku_id: '1144308439720394944' },
};
const APP = {
  id: '1000000000000000002',
  username: 'helper',
  global_name: null,
  avatar: null,
  discriminator: '0',
  bot: true,
};

/** The last interaction the message sent, shown under it (what your bot would receive). */
export const InteractionLog = ({ data }: { data: APIMessageComponentInteractionData | null }) =>
  data == null ? null : (
    <pre style={{ marginTop: 16, color: 'var(--text-muted)', fontSize: 12, whiteSpace: 'pre-wrap' }}>
      {JSON.stringify(data, null, 2)}
    </pre>
  );

InteractionLog.displayName = 'InteractionLog';

interface MessageStoryProps {
  content: string;
  bot: boolean;
  edited: boolean;
  ephemeral: boolean;
  loading: boolean;
  silent: boolean;
  withButtons: boolean;
  reply: boolean;
  reactions: boolean;
  markdown: boolean;
  avatarDecoration: boolean;
  compact: boolean;
  inDM: boolean;
  [displayNameStylesControl: `displayName${string}`]: unknown;
}

const DM_CHANNEL: APIResolvedChannel = { id: BASE_MESSAGE.channel_id, type: 1 };

const MessageStory = ({
  content,
  bot,
  edited,
  ephemeral,
  loading,
  silent,
  withButtons,
  reply,
  reactions,
  markdown,
  avatarDecoration,
  compact,
  inDM,
  ...props
}: MessageStoryProps) => {
  const [interaction, setInteraction] = useState<APIMessageComponentInteractionData | null>(null);
  // A recent id, so the "thinking" message hasn't timed out yet.
  const [now] = useState(() => Date.now());
  // Controls hidden for the other choices keep their values; only the combinations a message can have apply.
  const thinking = bot && loading;
  const isEphemeral = bot && ephemeral;
  const isReply = reply && !thinking && !isEphemeral;
  const message: APIMessage = {
    ...BASE_MESSAGE,
    id: thinking ? `${(BigInt(now - 1420070400000) << 22n).toString()}` : BASE_MESSAGE.id,
    type: isReply ? MessageType.Reply : thinking ? MessageType.ChatInputCommand : MessageType.Default,
    content: thinking ? '' : content,
    timestamp: new Date(now).toISOString(),
    edited_timestamp: edited && !thinking ? new Date(now).toISOString() : null,
    author: bot
      ? APP
      : { ...(avatarDecoration ? DECORATED_AUTHOR : AUTHOR), display_name_styles: displayNameStylesFromProps(props) },
    flags:
      (isEphemeral ? MessageFlags.Ephemeral : 0) |
      (thinking ? MessageFlags.Loading : 0) |
      (silent && !thinking && !isEphemeral ? MessageFlags.SuppressNotifications : 0),
    interaction: thinking || isEphemeral ? { id: '1', type: 2, name: 'ping', user: AUTHOR } : undefined,
    message_reference: isReply ? { message_id: '1299999999999999999', channel_id: BASE_MESSAGE.channel_id } : undefined,
    referenced_message: isReply
      ? { ...BASE_MESSAGE, id: '1299999999999999999', content: 'The message being replied to', author: APP }
      : undefined,
    reactions:
      reactions && !thinking && !isEphemeral
        ? [
            { emoji: { id: null, name: '👍' }, count: 3, count_details: { burst: 0, normal: 3 }, me: true },
            { emoji: { id: null, name: '🎉' }, count: 1, count_details: { burst: 0, normal: 1 }, me: false },
          ]
        : [],
    components:
      withButtons && bot && !thinking
        ? [
            {
              type: 1,
              components: [
                { type: 2, style: 1, label: 'Accept', custom_id: 'accept' },
                { type: 2, style: 2, label: 'Later', custom_id: 'later' },
                { type: 2, style: 5, label: 'Docs', url: 'https://discord.com/developers/docs' },
              ],
            },
          ]
        : [],
  };
  return (
    <div style={{ width: '100%', maxWidth: 640 }}>
      <DisplayNameStylesStoryContext enabled={props.displayNameStylesEnabled}>
        <ChatList>
          <MessageListItem message={message}>
            <Message
              message={message}
              resolvers={inDM ? { resolveChannel: (id) => (id === DM_CHANNEL.id ? DM_CHANNEL : undefined) } : undefined}
              renderMarkdown={markdown ? renderMessageMarkdown : undefined}
              renderEmbedMarkdown={markdown ? renderEmbedMarkdown : undefined}
              compact={compact || undefined}
              onInteraction={({ data }) => {
                setInteraction(data);
                return new Promise((resolve) => setTimeout(resolve, 1000));
              }}
            />
          </MessageListItem>
        </ChatList>
      </DisplayNameStylesStoryContext>
      <InteractionLog data={interaction} />
    </div>
  );
};

MessageStory.displayName = 'MessageStory';

const THREAD_STATES = {
  active: 'Active',
  archived: 'Archived',
  locked: 'Locked',
  private: 'Private',
};

interface ThreadStoryProps {
  state: keyof typeof THREAD_STATES;
  name: string;
  messageCount: number;
  lastMessage: boolean;
  lastMessageContent: string;
}

const ThreadStory = ({ state, name, messageCount, lastMessage, lastMessageContent }: ThreadStoryProps) => {
  const [opened, setOpened] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const id = `${(BigInt(now - 3_600_000 - 1420070400000) << 22n).toString()}`;
  const lastMessageId = `${(BigInt(now - 5 * 60_000 - 1420070400000) << 22n).toString()}`;
  const thread: APIThreadChannel = {
    id,
    type: state === 'private' ? 12 : 11,
    guild_id: '1100000000000000000',
    parent_id: BASE_MESSAGE.channel_id,
    owner_id: AUTHOR.id,
    name,
    last_message_id: messageCount > 0 ? lastMessageId : null,
    message_count: messageCount,
    member_count: 3,
    total_message_sent: messageCount,
    thread_metadata: {
      archived: state === 'archived',
      auto_archive_duration: 1440,
      archive_timestamp: new Date(now).toISOString(),
      locked: state === 'locked',
      invitable: state === 'private' ? false : undefined,
      create_timestamp: new Date(now - 3_600_000).toISOString(),
    },
  };
  const message: APIMessage = {
    ...BASE_MESSAGE,
    id,
    content: 'Should we release the new renderer today?',
    timestamp: new Date(now - 3_600_000).toISOString(),
    author: AUTHOR,
    flags: MessageFlags.HasThread,
    thread,
  };
  const mostRecentMessage: APIMessage | null = lastMessage
    ? {
        ...BASE_MESSAGE,
        id: lastMessageId,
        channel_id: id,
        content: lastMessageContent,
        timestamp: new Date(now - 5 * 60_000).toISOString(),
        author: APP,
      }
    : null;
  return (
    <div style={{ width: '100%', maxWidth: 640 }}>
      <ChatList>
        <MessageListItem message={message}>
          <Message
            message={message}
            threadMostRecentMessage={mostRecentMessage}
            actions={{
              onOpenThread: (threadId, event) =>
                setOpened(`onOpenThread("${threadId}"${event.shiftKey ? ', shift' : ''})`),
            }}
          />
        </MessageListItem>
      </ChatList>
      {opened != null ? (
        <pre style={{ color: 'var(--text-muted)', font: '12px var(--font-code)', margin: 16 }}>{opened}</pre>
      ) : null}
    </div>
  );
};

ThreadStory.displayName = 'ThreadStory';

const FORWARD_ASSETS = `${window.location.origin}/messages`;

const FORWARD_ORIGINS = {
  channel: { channel_id: '1200000000000000005', guild_id: '1100000000000000000' },
  server: { channel_id: '1200000000000000077', guild_id: '1100000000000000099' },
  none: { channel_id: '1200000000000000088', guild_id: '1100000000000000088' },
};

const FORWARD_RESOLVERS: MessageResolvers = {
  resolveChannel: (id) =>
    id === FORWARD_ORIGINS.channel.channel_id
      ? { id, type: 0, guild_id: FORWARD_ORIGINS.channel.guild_id, name: 'announcements' }
      : null,
  resolveGuild: (id) => (id === FORWARD_ORIGINS.server.guild_id ? { id, name: 'Wumpus Fan Club', icon: null } : null),
};

interface ForwardedStoryProps {
  content: string;
  attachments: number;
  withEmbed: boolean;
  origin: keyof typeof FORWARD_ORIGINS;
}

const ForwardedStory = ({ content, attachments, withEmbed, origin }: ForwardedStoryProps) => {
  const [jumped, setJumped] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const message: APIMessage = {
    ...BASE_MESSAGE,
    timestamp: new Date(now).toISOString(),
    content: '',
    author: AUTHOR,
    flags: MessageFlags.HasSnapshot,
    message_reference: { type: 1, message_id: '1299000000000000000', ...FORWARD_ORIGINS[origin] },
    message_snapshots: [
      {
        message: {
          type: MessageType.Default,
          content,
          timestamp: '2026-11-25T09:15:00.000Z',
          edited_timestamp: null,
          flags: 0,
          mentions: [],
          mention_roles: [],
          components: [],
          attachments: Array.from({ length: attachments }, (_, index) => ({
            id: `100000000000000001${index}`,
            filename: `photo-${index + 1}.jpg`,
            size: 21000,
            url: `${FORWARD_ASSETS}/attachments/photo-${index + 1}.jpg`,
            proxy_url: `${FORWARD_ASSETS}/attachments/photo-${index + 1}.jpg`,
            width: index === 0 ? 1600 : 900,
            height: index === 0 ? 900 : 1200,
            content_type: 'image/jpeg',
          })),
          embeds: withEmbed
            ? [
                {
                  type: 'rich',
                  url: 'https://discord.com',
                  title: 'Release notes',
                  description: 'Faster uploads, a new emoji picker and **lots** of fixes.',
                  color: 5793266,
                  footer: { text: 'Changelog' },
                },
              ]
            : [],
        },
      },
    ],
  };
  return (
    <div style={{ width: '100%', maxWidth: 640 }}>
      <ChatList>
        <MessageListItem message={message}>
          <Message
            message={message}
            resolvers={FORWARD_RESOLVERS}
            renderMarkdown={renderMessageMarkdown}
            renderEmbedMarkdown={renderEmbedMarkdown}
            actions={{
              onJumpToMessage: (reference) =>
                setJumped(`onJumpToMessage(${reference.guild_id}/${reference.channel_id}/${reference.message_id})`),
            }}
          />
        </MessageListItem>
      </ChatList>
      {jumped != null ? (
        <pre style={{ color: 'var(--text-muted)', font: '12px var(--font-code)', margin: 16 }}>{jumped}</pre>
      ) : null}
    </div>
  );
};

ForwardedStory.displayName = 'ForwardedStory';

const message: StoryGroup = {
  title: 'Message',
  stories: [
    {
      name: 'Message',
      id: 'message',
      component: MessageStory,
      docs: 'A message from its API object. Clicking a button calls onInteraction; returning a promise shows the loading state until it settles.',
      controls: {
        content: {
          label: 'Content',
          type: 'text',
          defaultValue: 'Hello from the **message** renderer! It speaks `markdown`, ||spoilers|| and :tada:',
          isVisible: ({ bot, loading }) => !(bot && loading),
        },
        markdown: {
          label: 'Markdown',
          type: 'boolean',
          defaultValue: true,
          isVisible: ({ bot, loading }) => !(bot && loading),
        },
        bot: { label: 'Sent by an app', type: 'boolean', defaultValue: true },
        compact: {
          label: 'Compact',
          type: 'boolean',
          defaultValue: false,
          hint: 'The compact message display: time, name and content on one line, no avatar. Off follows the Message display setting.',
        },
        loading: {
          label: 'Loading (thinking)',
          type: 'boolean',
          defaultValue: false,
          isVisible: ({ bot }) => bot === true,
        },
        ephemeral: {
          label: 'Ephemeral',
          type: 'boolean',
          defaultValue: false,
          isVisible: ({ bot }) => bot === true,
        },
        avatarDecoration: {
          label: 'Avatar decoration',
          type: 'boolean',
          defaultValue: false,
          isVisible: ({ bot }) => bot !== true,
        },
        withButtons: {
          label: 'Buttons',
          type: 'boolean',
          defaultValue: true,
          isVisible: ({ bot, loading }) => bot === true && loading !== true,
        },
        edited: {
          label: 'Edited',
          type: 'boolean',
          defaultValue: false,
          isVisible: ({ bot, loading }) => !(bot && loading),
        },
        reply: {
          label: 'Reply',
          type: 'boolean',
          defaultValue: false,
          isVisible: ({ bot, loading, ephemeral }) => !(bot && (loading || ephemeral)),
        },
        reactions: {
          label: 'Reactions',
          type: 'boolean',
          defaultValue: false,
          isVisible: ({ bot, loading, ephemeral }) => !(bot && (loading || ephemeral)),
        },
        silent: {
          label: 'Silent (@silent)',
          type: 'boolean',
          defaultValue: false,
          isVisible: ({ bot, loading, ephemeral }) => !(bot && (loading || ephemeral)),
        },
        inDM: {
          label: 'In a DM',
          type: 'boolean',
          defaultValue: false,
          hint: 'Display name styles show their effect in DMs; in servers only the font.',
        },
        ...Object.fromEntries(
          Object.entries(getDisplayNameStylesControls()).map(([key, control]) => [
            key,
            {
              ...control,
              isVisible: (props: Record<string, unknown>) => props.bot !== true && (control.isVisible?.(props) ?? true),
            },
          ]),
        ),
      },
    },
    {
      name: 'Thread',
      id: 'message-thread',
      component: ThreadStory,
      docs: 'A message that started a thread, with the thread card under it: the thread’s name and message count, then its last message and how long ago, or a notice when the thread is archived or empty. The card takes the API’s message.thread (or the thread prop) and the last message from threadMostRecentMessage or the getThreadMostRecentMessage resolver; clicking it calls onOpenThread. Locked and private threads look the same as active ones.',
      controls: {
        state: {
          label: 'Thread',
          type: 'select',
          defaultValue: 'active',
          options: Object.entries(THREAD_STATES).map(([value, label]) => ({ label, value })),
        },
        name: { label: 'Name', type: 'text', defaultValue: 'Release planning' },
        messageCount: { label: 'Messages', type: 'slider', minValue: 0, maxValue: 2000, defaultValue: 12 },
        lastMessage: {
          label: 'Last message',
          type: 'boolean',
          defaultValue: true,
          isVisible: ({ state, messageCount }) => state !== 'archived' && Number(messageCount) > 0,
        },
        lastMessageContent: {
          label: 'Last message text',
          type: 'text',
          defaultValue: 'Sounds good, I will cut the release after lunch.',
          isVisible: ({ state, messageCount, lastMessage }) =>
            state !== 'archived' && Number(messageCount) > 0 && lastMessage === true,
        },
      },
    },
    {
      name: 'Forwarded Message',
      id: 'message-forwarded',
      component: ForwardedStory,
      docs: 'A message with message_snapshots: the forwarded message quoted under a "Forwarded" header with its own attachments and embeds. The footer names where it came from when the resolvers know the channel (resolveChannel) or, for another server, the server (resolveGuild); clicking it calls onJumpToMessage.',
      controls: {
        content: { label: 'Content', type: 'text', defaultValue: 'This message was forwarded from another channel.' },
        attachments: {
          label: 'Attachments',
          type: 'select',
          defaultValue: 1,
          options: [
            { label: 'None', value: 0 },
            { label: 'One image', value: 1 },
            { label: 'Two images', value: 2 },
          ],
        },
        withEmbed: { label: 'Embed', type: 'boolean', defaultValue: true },
        origin: {
          label: 'Forwarded from',
          type: 'select',
          defaultValue: 'channel',
          options: [
            { label: 'A channel in this server', value: 'channel' },
            { label: 'Another server', value: 'server' },
            { label: 'Unknown (no footer)', value: 'none' },
          ],
        },
      },
    },
    {
      name: 'Fixtures',
      id: 'message-fixtures',
      component: MessageFixture,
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

export default message;
