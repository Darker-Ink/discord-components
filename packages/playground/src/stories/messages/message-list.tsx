import { useMemo, useState, type ReactNode } from 'react';
import { Menu, MenuGroup, MenuItem, MenuSeparator } from '@discord-mana/components';
import { CopyIcon, IdIcon, LinkIcon, PinIcon, ReactionIcon, TrashIcon } from '@discord-mana/icons';
import {
  ChannelWelcome,
  ChannelWelcomeChannelTypes,
  EmojiIntention,
  EmojiPicker,
  formatDate,
  HoverBarAddReactionButton,
  HoverBarButton,
  HoverBarCreateThreadButton,
  HoverBarEditButton,
  HoverBarForwardButton,
  HoverBarMoreButton,
  HoverBarQuickReactions,
  HoverBarReplyButton,
  HoverBarSeparator,
  JumpToPresentBar,
  JumpToPresentBarTypes,
  Message,
  MessageDisplayCompactContext,
  MessageDivider,
  MessageType,
  MessageListItem,
  MessageResolversContext,
  MessagesErrorBar,
  MessagesWrapper,
  NewMessagesBar,
  useMessageResolvers,
  ThreadWelcome,
  type APIMessage,
  type APIReaction,
  type HoverBarEmoji,
  type MessageResolvers,
} from '@discord-mana/messages';
import { Markdown, renderMessageMarkdown } from '@discord-mana/markdown';
import type { StoryGroup } from '../../types';
import { BASE_MESSAGE, ChatList } from './message';

interface ListItem {
  type: 'divider' | 'welcome' | 'thread-welcome';
  content?: string;
  isUnread?: boolean;
  isBeforeGroup?: boolean;
  channel?: { id: string; name: string; type: number; topic?: string | null };
  private?: boolean;
  edit?: boolean;
  add_members?: boolean;
  started_by?: string;
}

const fixtureFiles = import.meta.glob<{ story: string; data: { items: ListItem[] } }>(
  '../../../../../scripts/fixtures/message-list/*.json',
  { eager: true, import: 'default' },
);

const fixtures = Object.fromEntries(
  Object.entries(fixtureFiles)
    .map(
      ([file, fixture]) =>
        [
          `message-list/${file
            .split('/')
            .pop()!
            .replace(/\.json$/, '')}`,
          fixture.data,
        ] as const,
    )
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })),
);

const noop = () => {};

const FixtureItem = ({ item }: { item: ListItem }) => {
  if (item.type === 'divider')
    return (
      <MessageDivider isUnread={item.isUnread ?? false} isBeforeGroup={item.isBeforeGroup ?? false}>
        {item.content}
      </MessageDivider>
    );
  if (item.channel == null) return null;
  if (item.type === 'thread-welcome')
    return (
      <ThreadWelcome
        channel={item.channel}
        startedBy={item.started_by != null ? <span>{item.started_by}</span> : undefined}
      />
    );
  return (
    <ChannelWelcome
      channel={item.channel}
      isPrivate={item.private}
      onEditChannel={item.edit ? noop : undefined}
      onAddMembers={item.add_members ? noop : undefined}
    />
  );
};

FixtureItem.displayName = 'FixtureItem';

const MessageListFixture = ({ fixture }: { fixture: string }) => (
  <ol style={{ listStyle: 'none', margin: 0, padding: 0, width: 640 }}>
    {(fixtures[fixture]?.items ?? []).map((item, index) => (
      <FixtureItem key={index} item={item} />
    ))}
  </ol>
);

MessageListFixture.displayName = 'MessageListFixture';

const ASSETS = `${window.location.origin}/messages`;

const STORY_RESOLVERS: MessageResolvers = {
  getAvatarURL: (user) => user.avatar_url ?? `${ASSETS}/avatar.png`,
};

/** Adds the stories' avatars to the collection's resolvers (which draw unicode emoji with Twemoji). */
const StoryResolvers = ({ children }: { children: ReactNode }) => {
  const parent = useMessageResolvers();
  const value = useMemo(() => ({ ...parent, ...STORY_RESOLVERS }), [parent]);
  return <MessageResolversContext.Provider value={value}>{children}</MessageResolversContext.Provider>;
};

StoryResolvers.displayName = 'StoryResolvers';

const toggleReaction = (reactions: APIReaction[], surrogates: string, type: 'add' | 'remove') => {
  const existing = reactions.find((reaction) => reaction.emoji.id == null && reaction.emoji.name === surrogates);
  if (type === 'add') {
    if (existing?.me) return reactions;
    if (existing == null)
      return [
        ...reactions,
        { emoji: { id: null, name: surrogates }, count: 1, count_details: { burst: 0, normal: 1 }, me: true },
      ];
    return reactions.map((reaction) =>
      reaction === existing ? { ...reaction, count: reaction.count + 1, me: true } : reaction,
    );
  }
  if (existing == null || !existing.me) return reactions;
  if (existing.count <= 1) return reactions.filter((reaction) => reaction !== existing);
  return reactions.map((reaction) =>
    reaction === existing ? { ...reaction, count: reaction.count - 1, me: false } : reaction,
  );
};

interface HoverBarStoryProps {
  quickReactions: boolean;
  addReaction: boolean;
  replyOrEdit: 'reply' | 'edit' | 'none';
  forward: boolean;
  thread: boolean;
  more: boolean;
  customItems: boolean;
  selected: boolean;
}

const HoverBarStory = ({
  quickReactions,
  addReaction,
  replyOrEdit,
  forward,
  thread,
  more,
  customItems,
  selected,
}: HoverBarStoryProps) => {
  const [reactions, setReactions] = useState<APIReaction[]>([]);
  const [pinned, setPinned] = useState(false);
  const [log, setLog] = useState<string | null>(null);
  const message: APIMessage = {
    ...BASE_MESSAGE,
    content: 'Hover this message to see its buttons.',
    pinned,
    reactions,
    author: { ...BASE_MESSAGE.author, avatar_url: `${ASSETS}/avatar.png` },
  };
  const react = (emoji: HoverBarEmoji | string, type: 'add' | 'remove' = 'add') => {
    const surrogates = typeof emoji === 'string' ? emoji : (emoji.surrogates ?? emoji.name);
    setReactions((previous) => toggleReaction(previous, surrogates, type));
    setLog(`${type === 'add' ? 'Reacted with' : 'Removed'} ${surrogates}`);
  };
  const hoverBar = (
    <>
      {quickReactions ? (
        <>
          <HoverBarQuickReactions onReact={react} />
          <HoverBarSeparator />
        </>
      ) : null}
      {addReaction ? (
        <HoverBarAddReactionButton
          renderEmojiPicker={({ closePopout }) => (
            <EmojiPicker
              pickerIntention={EmojiIntention.REACTION}
              onSelectEmoji={({ emoji }) => react(emoji.name)}
              closePopout={closePopout}
            />
          )}
        />
      ) : null}
      {customItems ? (
        <>
          <HoverBarButton
            label={pinned ? 'Unpin Message' : 'Pin Message'}
            icon={PinIcon}
            selected={pinned}
            onClick={() => {
              setPinned((value) => !value);
              setLog(pinned ? 'Unpinned' : 'Pinned');
            }}
          />
          <HoverBarButton label="Copy Message Link" icon={LinkIcon} onClick={() => setLog('Copied the link')} />
        </>
      ) : null}
      {replyOrEdit === 'reply' ? <HoverBarReplyButton onClick={() => setLog('Reply')} /> : null}
      {replyOrEdit === 'edit' ? <HoverBarEditButton onClick={() => setLog('Edit')} /> : null}
      {forward ? <HoverBarForwardButton onClick={() => setLog('Forward')} /> : null}
      {thread && !forward ? <HoverBarCreateThreadButton onClick={() => setLog('Create Thread')} /> : null}
      {more ? (
        <HoverBarMoreButton
          renderPopout={({ closePopout }) => (
            <Menu navId="message-actions" aria-label="Message Actions" onClose={closePopout}>
              <MenuGroup>
                <MenuItem id="add-reaction" label="Add Reaction" icon={ReactionIcon} action={() => react('🎉')} />
                <MenuItem id="copy-text" label="Copy Text" icon={CopyIcon} action={() => setLog('Copied the text')} />
                <MenuItem
                  id="pin"
                  label={pinned ? 'Unpin Message' : 'Pin Message'}
                  icon={PinIcon}
                  action={() => setPinned((value) => !value)}
                />
                <MenuItem
                  id="delete"
                  label="Delete Message"
                  icon={TrashIcon}
                  color="danger"
                  action={() => setLog('Delete')}
                />
              </MenuGroup>
              <MenuSeparator />
              <MenuItem id="copy-id" label="Copy Message ID" icon={IdIcon} action={() => setLog('Copied the ID')} />
            </Menu>
          )}
        />
      ) : null}
    </>
  );
  return (
    <StoryResolvers>
      <div style={{ width: '100%', maxWidth: 640, paddingTop: 24 }}>
        <ChatList>
          <MessageListItem message={message}>
            <Message message={message} renderMarkdown={renderMessageMarkdown} hoverBar={hoverBar} selected={selected} />
          </MessageListItem>
        </ChatList>
        {log != null ? (
          <div style={{ marginTop: 16, color: 'var(--text-muted)', fontSize: 12 }}>Last action: {log}</div>
        ) : null}
      </div>
    </StoryResolvers>
  );
};

HoverBarStory.displayName = 'HoverBarStory';

const AUTHORS = [
  { id: '1000000000000000001', username: 'wumpus', global_name: 'Wumpus', avatar: null, discriminator: '0' },
  { id: '1000000000000000003', username: 'clyde', global_name: 'Clyde', avatar: null, discriminator: '0' },
];

const AVATARS: Record<string, string> = {
  '1000000000000000001': `${ASSETS}/avatar.png`,
  '1000000000000000003': `${ASSETS}/square.png`,
};

const LIST_MESSAGES: { author: number; content: string; at: string }[] = [
  { author: 0, content: 'Anyone around for the release tomorrow?', at: '2026-11-25T21:12:00.000Z' },
  { author: 1, content: 'I will be. Morning works best for me.', at: '2026-11-25T21:15:00.000Z' },
  { author: 0, content: 'Good morning! Starting the release now.', at: '2026-11-26T09:02:00.000Z' },
  { author: 0, content: 'Build is green.', at: '2026-11-26T09:04:00.000Z' },
  { author: 1, content: 'Nice, deploying to staging.', at: '2026-11-26T09:20:00.000Z' },
  { author: 1, content: 'Staging looks good, shipping it.', at: '2026-11-26T09:41:00.000Z' },
];

interface DividersStoryProps {
  dates: boolean;
  unread: 'none' | 'within-day' | 'at-day-change';
}

const DividersStory = ({ dates, unread }: DividersStoryProps) => {
  const unreadIndex = unread === 'within-day' ? 4 : unread === 'at-day-change' ? 2 : -1;
  const items: ReactNode[] = [];
  LIST_MESSAGES.forEach((entry, index) => {
    const previous = LIST_MESSAGES[index - 1];
    const day = formatDate(new Date(entry.at), 'LL', 'en-US');
    const dayChanged = previous == null || formatDate(new Date(previous.at), 'LL', 'en-US') !== day;
    const showDate = dates && dayChanged;
    const isUnread = index === unreadIndex;
    const isGroupStart = previous == null || previous.author !== entry.author || dayChanged || isUnread;
    if (showDate || isUnread)
      items.push(
        <MessageDivider key={`divider-${index}`} isUnread={isUnread} isBeforeGroup={!showDate && isGroupStart}>
          {showDate ? day : undefined}
        </MessageDivider>,
      );
    const author = AUTHORS[entry.author];
    const message: APIMessage = {
      ...BASE_MESSAGE,
      id: `13000000000000000${index}0`,
      content: entry.content,
      timestamp: entry.at,
      author: { ...author, avatar_url: AVATARS[author.id] },
    };
    items.push(
      <MessageListItem key={message.id} message={message}>
        <Message message={message} isGroupStart={isGroupStart} now={new Date('2026-11-26T12:00:00.000Z')} />
      </MessageListItem>,
    );
  });
  return (
    <StoryResolvers>
      {/* The chat's scroller sets the space between groups (Appearance > Space between message groups). */}
      <div className="group-spacing-16" style={{ width: '100%', maxWidth: 640 }}>
        <ChatList>{items}</ChatList>
      </div>
    </StoryResolvers>
  );
};

DividersStory.displayName = 'DividersStory';

const BOT = {
  id: '1000000000000000002',
  username: 'helper',
  global_name: null,
  avatar: null,
  discriminator: '0',
  bot: true,
};

const COMPACT_LIST: (Partial<APIMessage> & Pick<APIMessage, 'author' | 'timestamp'>)[] = [
  { author: AUTHORS[0], content: 'Morning! Who is around today?', timestamp: '2026-11-26T09:02:00.000Z' },
  { author: AUTHORS[0], content: 'The release is at noon.', timestamp: '2026-11-26T09:03:00.000Z' },
  {
    author: AUTHORS[1],
    type: MessageType.Reply,
    content: 'I am, ping me when it starts.',
    timestamp: '2026-11-26T09:15:00.000Z',
    message_reference: { message_id: '1300000000000000010', channel_id: BASE_MESSAGE.channel_id },
    referenced_message: {
      ...BASE_MESSAGE,
      id: '1300000000000000010',
      author: AUTHORS[0],
      content: 'The release is at noon.',
    },
  },
  { author: AUTHORS[1], type: MessageType.UserJoin, content: '', timestamp: '2026-11-26T09:40:00.000Z' },
  {
    author: BOT,
    content: 'Deploy finished in 4 minutes.',
    timestamp: '2026-11-26T12:04:00.000Z',
    edited_timestamp: '2026-11-26T12:05:00.000Z',
    components: [
      {
        type: 1,
        components: [
          { type: 2, style: 1, label: 'View logs', custom_id: 'logs' },
          { type: 2, style: 5, label: 'Changelog', url: 'https://discord.com' },
        ],
      },
    ],
  },
];

const CompactListStory = ({ compact }: { compact: boolean }) => {
  const items: ReactNode[] = [];
  COMPACT_LIST.forEach((entry, index) => {
    const previous = COMPACT_LIST[index - 1];
    const message: APIMessage = {
      ...BASE_MESSAGE,
      ...entry,
      id: `13000000000000000${index + 1}0`,
      author: { ...entry.author, avatar_url: AVATARS[entry.author.id] },
    };
    const isGroupStart =
      previous == null ||
      previous.author.id !== entry.author.id ||
      previous.type === MessageType.UserJoin ||
      entry.type === MessageType.UserJoin;
    if (index === 4) items.push(<MessageDivider key="new" isUnread isBeforeGroup />);
    items.push(
      <MessageListItem key={message.id} message={message}>
        <Message message={message} isGroupStart={isGroupStart} now={new Date('2026-11-26T12:30:00.000Z')} />
      </MessageListItem>,
    );
  });
  return (
    <StoryResolvers>
      <MessageDisplayCompactContext.Provider value={compact}>
        <div className="group-spacing-16" style={{ width: '100%', maxWidth: 640 }}>
          <ChatList>
            <MessageDivider>{formatDate(new Date('2026-11-26T09:02:00.000Z'), 'LL', 'en-US')}</MessageDivider>
            {items}
          </ChatList>
        </div>
      </MessageDisplayCompactContext.Provider>
    </StoryResolvers>
  );
};

CompactListStory.displayName = 'CompactListStory';

const { GUILD_TEXT, GUILD_VOICE, GUILD_ANNOUNCEMENT, GUILD_APP, PUBLIC_THREAD, PRIVATE_THREAD } =
  ChannelWelcomeChannelTypes;

const CHANNEL_KINDS = {
  text: { type: GUILD_TEXT, private: false },
  announcement: { type: GUILD_ANNOUNCEMENT, private: false },
  private: { type: GUILD_TEXT, private: true },
  voice: { type: GUILD_VOICE, private: false },
  app: { type: GUILD_APP, private: false },
  thread: { type: PUBLIC_THREAD, private: false },
  'private-thread': { type: PRIVATE_THREAD, private: false },
} as const;

interface ChannelWelcomeStoryProps {
  kind: keyof typeof CHANNEL_KINDS;
  name: string;
  topic: string;
  editChannel: boolean;
  startedBy: string;
}

const ChannelWelcomeStory = ({ kind, name, topic, editChannel, startedBy }: ChannelWelcomeStoryProps) => {
  const { type, private: isPrivate } = CHANNEL_KINDS[kind];
  const channel = useMemo(() => ({ id: '1200000000000000000', name, type, topic }), [name, type, topic]);
  const isThread = type === PUBLIC_THREAD || type === PRIVATE_THREAD;
  return (
    <div style={{ width: '100%', maxWidth: 640 }}>
      {isThread ? (
        <ThreadWelcome
          channel={channel}
          startedBy={
            startedBy !== '' ? <strong style={{ color: 'var(--text-strong)' }}>{startedBy}</strong> : undefined
          }
        />
      ) : (
        <ChannelWelcome
          channel={channel}
          isPrivate={isPrivate}
          onEditChannel={editChannel ? noop : undefined}
          onAddMembers={editChannel && isPrivate ? noop : undefined}
          renderTopic={(text) => <Markdown content={text} preset="channelTopic" />}
        />
      )}
    </div>
  );
};

ChannelWelcomeStory.displayName = 'ChannelWelcomeStory';

interface BarsFixtureData {
  bar: 'new-messages' | 'jump-to-present' | 'error';
  count?: number;
  since?: string;
  estimated?: boolean;
  type?: 0 | 1;
  loading?: boolean;
}

const barsFixtureFiles = import.meta.glob<{ story: string; data: BarsFixtureData }>(
  '../../../../../scripts/fixtures/message-list-bars/*.json',
  { eager: true, import: 'default' },
);

const barsFixtures = Object.fromEntries(
  Object.entries(barsFixtureFiles)
    .map(
      ([file, fixture]) =>
        [
          `message-list-bars/${file
            .split('/')
            .pop()!
            .replace(/\.json$/, '')}`,
          fixture.data,
        ] as const,
    )
    .sort(([a], [b]) => a.localeCompare(b)),
);

const FixtureBar = ({ data }: { data: BarsFixtureData }) => {
  if (data.bar === 'new-messages')
    return (
      <NewMessagesBar
        count={data.count}
        since={data.since}
        estimated={data.estimated}
        onJumpToUnread={noop}
        onMarkAsRead={noop}
      />
    );
  if (data.bar === 'jump-to-present')
    return <JumpToPresentBar type={data.type} onClick={data.loading ? undefined : noop} />;
  return <MessagesErrorBar loading={data.loading ?? false} onClick={noop} />;
};

FixtureBar.displayName = 'FixtureBar';

const MessageListBarsFixture = ({ fixture }: { fixture: string }) => {
  const data = barsFixtures[fixture];
  if (data == null) return null;
  const top = data.bar === 'new-messages';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: 640, height: 200 }}>
      <MessagesWrapper
        newMessagesBar={top ? <FixtureBar data={data} /> : undefined}
        jumpToPresentBar={top ? undefined : <FixtureBar data={data} />}
      />
    </div>
  );
};

MessageListBarsFixture.displayName = 'MessageListBarsFixture';

const barMessages = (now: Date) =>
  Array.from({ length: 12 }, (_, index): APIMessage => {
    const author = AUTHORS[index % 3 === 2 ? 1 : 0];
    return {
      ...BASE_MESSAGE,
      id: `13100000000000000${String(index).padStart(2, '0')}`,
      content: LIST_MESSAGES[index % LIST_MESSAGES.length].content,
      timestamp: new Date(now.getTime() - (12 - index) * 4 * 60_000).toISOString(),
      author: { ...author, avatar_url: AVATARS[author.id] },
    };
  });

interface MessageListBarsStoryProps {
  newMessages: boolean;
  count: number;
  since: 'today' | 'earlier';
  estimated: boolean;
  jumpToUnread: boolean;
  markAsRead: boolean;
  bottomBar: 'none' | 'older' | 'reply' | 'error';
  loading: boolean;
  bottomAction: boolean;
}

const MessageListBarsStory = ({
  newMessages,
  count,
  since,
  estimated,
  jumpToUnread,
  markAsRead,
  bottomBar,
  loading,
  bottomAction,
}: MessageListBarsStoryProps) => {
  const [log, setLog] = useState<string | null>(null);
  const [now] = useState(() => new Date());
  const messages = useMemo(() => barMessages(now), [now]);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const sinceDate =
    since === 'today'
      ? new Date(Math.max(now.getTime() - 50 * 60_000, startOfToday.getTime()))
      : new Date(startOfToday.getTime() - 5 * 86_400_000 + 17.75 * 3_600_000);
  const bottomClick = bottomAction && !loading ? () => setLog(bottomBar === 'error' ? 'Try Again' : 'Jump') : undefined;
  return (
    <StoryResolvers>
      <div style={{ width: '100%', maxWidth: 640 }}>
        <div style={{ display: 'flex', flexDirection: 'column', height: 420 }}>
          <MessagesWrapper
            newMessagesBar={
              newMessages ? (
                <NewMessagesBar
                  count={count}
                  since={sinceDate}
                  estimated={estimated}
                  now={now}
                  onJumpToUnread={jumpToUnread ? () => setLog('Jump to the oldest unread message') : undefined}
                  onMarkAsRead={markAsRead ? () => setLog('Mark As Read') : undefined}
                />
              ) : undefined
            }
            jumpToPresentBar={
              bottomBar === 'error' ? (
                <MessagesErrorBar loading={loading} onClick={bottomClick} />
              ) : bottomBar !== 'none' ? (
                <JumpToPresentBar
                  type={bottomBar === 'reply' ? JumpToPresentBarTypes.REPLY : JumpToPresentBarTypes.OLD_MESSAGES}
                  onClick={bottomClick}
                />
              ) : undefined
            }
          >
            <div style={{ position: 'absolute', inset: 0, overflowY: 'auto' }}>
              <ChatList>
                {messages.map((message, index) => (
                  <MessageListItem key={message.id} message={message}>
                    <Message
                      message={message}
                      isGroupStart={index === 0 || messages[index - 1].author.id !== message.author.id}
                      now={now}
                    />
                  </MessageListItem>
                ))}
              </ChatList>
              <div style={{ height: 120 }} />
            </div>
          </MessagesWrapper>
        </div>
        {log != null ? (
          <div style={{ marginTop: 16, color: 'var(--text-muted)', fontSize: 12 }}>Last action: {log}</div>
        ) : null}
      </div>
    </StoryResolvers>
  );
};

MessageListBarsStory.displayName = 'MessageListBarsStory';

const messageList: StoryGroup = {
  title: 'Message List',
  stories: [
    {
      name: 'Hover Bar',
      id: 'hover-bar',
      component: HoverBarStory,
      docs: 'The buttons over a hovered message. Pass any items as `hoverBar`: the built-in buttons, or HoverBarButton for your own.',
      controls: {
        quickReactions: { label: 'Quick reactions', type: 'boolean', defaultValue: true },
        addReaction: { label: 'Add Reaction', type: 'boolean', defaultValue: true },
        replyOrEdit: {
          label: 'Reply or Edit',
          type: 'select',
          defaultValue: 'reply',
          options: [
            { label: 'Reply', value: 'reply' },
            { label: 'Edit (own message)', value: 'edit' },
            { label: 'Neither', value: 'none' },
          ],
        },
        forward: { label: 'Forward', type: 'boolean', defaultValue: true },
        thread: {
          label: 'Create Thread',
          type: 'boolean',
          defaultValue: false,
          hint: 'Shown only without Forward, like the client.',
        },
        more: { label: 'More', type: 'boolean', defaultValue: true },
        customItems: { label: 'Custom items (Pin, Copy Link)', type: 'boolean', defaultValue: false },
        selected: {
          label: 'Selected',
          type: 'boolean',
          defaultValue: false,
          hint: 'Keeps the message highlighted and its bar visible, as while it is being edited.',
        },
      },
    },
    {
      name: 'Dividers',
      id: 'message-dividers',
      component: DividersStory,
      docs: 'Date dividers between days and the red "new" divider before the first unread message.',
      controls: {
        dates: { label: 'Date dividers', type: 'boolean', defaultValue: true },
        unread: {
          label: 'New messages',
          type: 'select',
          defaultValue: 'within-day',
          options: [
            { label: 'None', value: 'none' },
            { label: 'Within a day', value: 'within-day' },
            { label: 'At a day change', value: 'at-day-change' },
          ],
        },
      },
    },
    {
      name: 'Compact Message List',
      id: 'compact-message-list',
      component: CompactListStory,
      docs: 'MessageDisplayCompactContext switches every message below it to the compact display; Message also takes `compact`.',
      controls: {
        compact: { label: 'Compact', type: 'boolean', defaultValue: true },
      },
    },
    {
      name: 'Channel Welcome',
      id: 'channel-welcome',
      component: ChannelWelcomeStory,
      docs: 'The top of an empty or fully scrolled-up channel. Thread kinds show the thread welcome.',
      controls: {
        kind: {
          label: 'Channel',
          type: 'select',
          defaultValue: 'text',
          options: [
            { label: 'Text', value: 'text' },
            { label: 'Announcement', value: 'announcement' },
            { label: 'Private', value: 'private' },
            { label: 'Voice', value: 'voice' },
            { label: 'App', value: 'app' },
            { label: 'Thread', value: 'thread' },
            { label: 'Private thread', value: 'private-thread' },
          ],
        },
        name: { label: 'Name', type: 'text', defaultValue: 'info' },
        topic: {
          label: 'Topic',
          type: 'text',
          defaultValue: 'Server rules and **announcements**. Read before posting!',
          isVisible: ({ kind }) => kind !== 'thread' && kind !== 'private-thread',
        },
        editChannel: {
          label: 'Can manage the channel',
          type: 'boolean',
          defaultValue: true,
          isVisible: ({ kind }) => kind !== 'thread' && kind !== 'private-thread',
        },
        startedBy: {
          label: 'Started by',
          type: 'text',
          defaultValue: 'Wumpus',
          isVisible: ({ kind }) => kind === 'thread' || kind === 'private-thread',
        },
      },
    },
    {
      name: 'Message List Bars',
      id: 'message-list-bars',
      component: MessageListBarsStory,
      docs: 'The bars over the chat: NewMessagesBar at the top, JumpToPresentBar or MessagesErrorBar at the bottom. MessagesWrapper positions them over the list. Each button shows only when its handler is passed.',
      controls: {
        newMessages: { label: 'New messages bar', type: 'boolean', defaultValue: true },
        count: {
          label: 'Unread messages',
          type: 'number',
          defaultValue: 12,
          minValue: 1,
          isVisible: ({ newMessages }) => newMessages === true,
        },
        since: {
          label: 'Oldest unread',
          type: 'select',
          defaultValue: 'today',
          options: [
            { label: 'Today', value: 'today' },
            { label: 'An earlier day', value: 'earlier' },
          ],
          isVisible: ({ newMessages }) => newMessages === true,
        },
        estimated: {
          label: 'Estimated count',
          type: 'boolean',
          defaultValue: false,
          hint: 'Not every unread message is loaded: "50+ new messages".',
          isVisible: ({ newMessages }) => newMessages === true,
        },
        jumpToUnread: {
          label: 'Jump to unread',
          type: 'boolean',
          defaultValue: true,
          isVisible: ({ newMessages }) => newMessages === true,
        },
        markAsRead: {
          label: 'Mark As Read',
          type: 'boolean',
          defaultValue: true,
          isVisible: ({ newMessages }) => newMessages === true,
        },
        bottomBar: {
          label: 'Bottom bar',
          type: 'select',
          defaultValue: 'older',
          options: [
            { label: 'None', value: 'none' },
            { label: 'Viewing older messages', value: 'older' },
            { label: 'Viewing a reply', value: 'reply' },
            { label: 'Failed to load', value: 'error' },
          ],
        },
        loading: {
          label: 'Loading',
          type: 'boolean',
          defaultValue: false,
          isVisible: ({ bottomBar }) => bottomBar !== 'none',
        },
        bottomAction: {
          label: 'Jump or retry handler',
          type: 'boolean',
          defaultValue: true,
          isVisible: ({ bottomBar, loading }) => bottomBar !== 'none' && loading !== true,
        },
      },
    },
    {
      name: 'Fixtures',
      id: 'message-list-fixtures',
      component: MessageListFixture,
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
    {
      name: 'Bar Fixtures',
      id: 'message-list-bars-fixtures',
      component: MessageListBarsFixture,
      docs: 'The payloads scripts/compare-messages.mjs renders with Discord’s modules.',
      controls: {
        fixture: {
          label: 'Fixture',
          type: 'select',
          defaultValue: Object.keys(barsFixtures)[0],
          options: Object.keys(barsFixtures).map((name) => ({ label: name, value: name })),
        },
      },
    },
  ],
};

export default messageList;
