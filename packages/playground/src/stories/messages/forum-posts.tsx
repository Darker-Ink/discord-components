import { useMemo, useState, type ReactNode } from 'react';
import {
  DEFAULT_MESSAGE_ACTIONS,
  ForumPost,
  ForumPostGridCard,
  ForumTag,
  ForumTagSizes,
  MediaContextProvider,
  MessageActionsContext,
  MessageMarkdownRendererContext,
  MessageResolversContext,
  type APIAttachment,
  type APIForumChannel,
  type APIForumTag,
  type APIMessage,
  type APIReaction,
  type APIResolvedMember,
  type APIResolvedRole,
  type APIThreadChannel,
  type APIUser,
  type ForumPostReadState,
  type ForumSortOrder,
  type MessageActions,
  type MessageResolvers,
  useMessageResolvers,
} from '@discord-mana/messages';
import { renderMessageMarkdown } from '@discord-mana/markdown';
import type { StoryGroup } from '../../types';

const ASSETS = `${window.location.origin}/messages`;
const withAssets = <T,>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll('{{assets}}', ASSETS));

const GUILD_ID = '1100000000000000000';
const FORUM_ID = '1200000000000000001';
const MEDIA_CHANNEL_ID = '1200000000000000002';
// Posted 2026-12-07 08:00 UTC, last active two hours before the stories' "now".
const POST_ID = '1579407114240000000';
const NOW = new Date('2026-12-08T12:00:00.000Z');

const TAGS: APIForumTag[] = [
  { id: '1500000000000000001', name: 'Question', moderated: false, emoji_id: null, emoji_name: '❓' },
  { id: '1500000000000000002', name: 'Bug', moderated: false, emoji_id: null, emoji_name: '🐛' },
  { id: '1500000000000000003', name: 'Solved', moderated: true, emoji_id: null, emoji_name: '✅' },
  { id: '1500000000000000004', name: 'Feature request', moderated: false, emoji_id: null, emoji_name: '💡' },
  { id: '1500000000000000005', name: 'Discussion', moderated: false, emoji_id: null, emoji_name: null },
];

const forumChannel = (type: number, defaultReaction: boolean, sortOrder: ForumSortOrder): APIForumChannel => ({
  id: type === 16 ? MEDIA_CHANNEL_ID : FORUM_ID,
  type,
  guild_id: GUILD_ID,
  name: type === 16 ? 'showcase' : 'help',
  available_tags: TAGS,
  default_reaction_emoji: defaultReaction ? { emoji_id: null, emoji_name: '👍' } : null,
  default_sort_order: sortOrder,
});

const AUTHOR: APIUser = {
  id: '300000000000000001',
  username: 'wumpus',
  global_name: 'Wumpus',
  avatar: null,
  discriminator: '0',
};

const MEMBER: APIResolvedMember = { nick: null, roles: ['1600000000000000001'] };

const ROLE: APIResolvedRole = { id: '1600000000000000001', name: 'Helper', color: 0x3ba55c, position: 1 };

const IMAGES: Pick<APIAttachment, 'filename' | 'width' | 'height'>[] = [
  { filename: 'landscape.png', width: 1280, height: 720 },
  { filename: 'portrait.png', width: 600, height: 900 },
  { filename: 'square.png', width: 512, height: 512 },
  { filename: 'wide.png', width: 1600, height: 400 },
  { filename: 'small.png', width: 240, height: 160 },
  { filename: 'thumbnail.png', width: 160, height: 160 },
];

const attachment = (index: number, spoiler: boolean): APIAttachment => {
  const image = IMAGES[index % IMAGES.length]!;
  const filename = spoiler ? `SPOILER_${image.filename}` : image.filename;
  return {
    id: `14600000000000000${10 + index}`,
    filename,
    size: 1000,
    url: `${ASSETS}/${image.filename}`,
    proxy_url: `${ASSETS}/${image.filename}`,
    width: image.width,
    height: image.height,
    content_type: 'image/png',
    flags: spoiler ? 1 << 3 : 0,
  };
};

const reactionsFor = (kind: string): APIReaction[] => {
  if (kind === 'top')
    return [
      { emoji: { id: null, name: '🔥' }, count: 12, count_details: { normal: 12, burst: 0 }, me: true },
      { emoji: { id: null, name: '👍' }, count: 4, count_details: { normal: 4, burst: 0 }, me: false },
    ];
  return [];
};

interface PostOptions {
  title: string;
  content: string;
  deleted: boolean;
  tagCount: number;
  pinned: boolean;
  locked: boolean;
  messageCount: number;
  mediaCount: number;
  spoiler: boolean;
  reactions: string;
  parent: APIForumChannel;
}

const buildPost = (options: PostOptions) => {
  const thread: APIThreadChannel = {
    id: POST_ID,
    type: 11,
    guild_id: GUILD_ID,
    parent_id: options.parent.id,
    owner_id: AUTHOR.id,
    name: options.title,
    last_message_id: '1579799701094400000',
    message_count: options.messageCount,
    member_count: 4,
    total_message_sent: options.messageCount,
    applied_tags: TAGS.slice(0, options.tagCount).map((tag) => tag.id),
    flags: options.pinned ? 1 << 1 : 0,
    thread_metadata: {
      archived: options.locked,
      locked: options.locked,
      auto_archive_duration: 4320,
      archive_timestamp: '2026-12-07T08:00:00.000Z',
      create_timestamp: '2026-12-07T08:00:00.000Z',
    },
  };
  const firstMessage: APIMessage | null = options.deleted
    ? null
    : {
        id: POST_ID,
        channel_id: POST_ID,
        type: 0,
        content: options.content,
        author: AUTHOR,
        timestamp: '2026-12-07T08:00:00.000Z',
        edited_timestamp: null,
        flags: 0,
        attachments: Array.from({ length: options.mediaCount }, (_, index) => attachment(index, options.spoiler)),
        embeds: [],
        components: [],
        mentions: [],
        mention_roles: [],
        pinned: false,
        mention_everyone: false,
        tts: false,
        reactions: reactionsFor(options.reactions),
      };
  return { thread, firstMessage };
};

const STORY_RESOLVERS: MessageResolvers = {
  resolveUser: (id) => (id === AUTHOR.id ? AUTHOR : null),
  resolveMember: (id) => (id === AUTHOR.id ? MEMBER : null),
  resolveRole: (id) => (id === ROLE.id ? ROLE : null),
};

/** Writes the last handler call under the story. */
const useLog = () => {
  const [log, setLog] = useState<string | null>(null);
  const element =
    log != null ? <code style={{ color: 'var(--text-muted)', fontSize: 12 }}>{`Called ${log}`}</code> : null;
  return { setLog, element };
};

// Keeps the collection's emoji resolvers.
const useMergedResolvers = (resolvers: MessageResolvers) => {
  const parent = useMessageResolvers();
  return useMemo(() => ({ ...parent, ...resolvers }), [parent, resolvers]);
};

const StoryFrame = ({ children, log }: { children: ReactNode; log: ReactNode }) => (
  <MediaContextProvider>
    <MessageResolversContext.Provider value={useMergedResolvers(STORY_RESOLVERS)}>
      <MessageMarkdownRendererContext.Provider value={renderMessageMarkdown}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {children}
          {log}
        </div>
      </MessageMarkdownRendererContext.Provider>
    </MessageResolversContext.Provider>
  </MediaContextProvider>
);

const READ_STATES: Record<string, ForumPostReadState> = {
  read: {},
  unread: { hasUnreads: true, unreadCount: 3 },
  new: { isNew: true, hasUnreads: true },
};

interface CardStoryProps {
  title: string;
  content: string;
  deleted: boolean;
  tags: number;
  pinned: boolean;
  locked: boolean;
  messageCount: number;
  media: number;
  spoiler: boolean;
  reactions: string;
  readState: string;
  isOpen: boolean;
  sortOrder: ForumSortOrder;
}

const usePost = (props: CardStoryProps, channelType: number) => {
  const parent = useMemo(
    () => forumChannel(channelType, props.reactions === 'default', props.sortOrder),
    [channelType, props.reactions, props.sortOrder],
  );
  const { thread, firstMessage } = useMemo(
    () =>
      buildPost({
        title: props.title,
        content: props.content,
        deleted: props.deleted,
        tagCount: props.tags,
        pinned: props.pinned,
        locked: props.locked,
        messageCount: props.messageCount,
        mediaCount: props.media,
        spoiler: props.spoiler,
        reactions: props.reactions,
        parent,
      }),
    [props, parent],
  );
  return { parent, thread, firstMessage, readState: READ_STATES[props.readState] ?? {} };
};

const ListStory = (props: CardStoryProps) => {
  const post = usePost(props, 15);
  const log = useLog();
  return (
    <StoryFrame log={log.element}>
      <div style={{ width: 600 }}>
        <ForumPost
          thread={post.thread}
          parentChannel={post.parent}
          firstMessage={post.firstMessage}
          readState={post.readState}
          isOpen={props.isOpen}
          now={NOW}
          onClick={(_, thread) => log.setLog(`onClick(${thread.name})`)}
          onReactionClick={(emoji, { me }) => log.setLog(`onReactionClick(${emoji.name}, me: ${me})`)}
        />
      </div>
    </StoryFrame>
  );
};

ListStory.displayName = 'ForumPostListStory';

const GridStory = ({ width, ...props }: CardStoryProps & { width: number }) => {
  const post = usePost(props, 15);
  const log = useLog();
  return (
    <StoryFrame log={log.element}>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        <ForumPostGridCard
          thread={post.thread}
          parentChannel={post.parent}
          firstMessage={post.firstMessage}
          readState={post.readState}
          isOpen={props.isOpen}
          width={width}
          now={NOW}
          onClick={(_, thread) => log.setLog(`onClick(${thread.name})`)}
          onReactionClick={(emoji, { me }) => log.setLog(`onReactionClick(${emoji.name}, me: ${me})`)}
        />
      </ul>
    </StoryFrame>
  );
};

GridStory.displayName = 'ForumPostGridStory';

const MediaChannelStory = ({ width, ...props }: CardStoryProps & { width: number }) => {
  const post = usePost(props, 16);
  const log = useLog();
  return (
    <StoryFrame log={log.element}>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        <ForumPostGridCard
          thread={post.thread}
          parentChannel={post.parent}
          firstMessage={post.firstMessage}
          readState={post.readState}
          isOpen={props.isOpen}
          width={width}
          now={NOW}
          onClick={(_, thread) => log.setLog(`onClick(${thread.name})`)}
          onReactionClick={(emoji, { me }) => log.setLog(`onReactionClick(${emoji.name}, me: ${me})`)}
        />
      </ul>
    </StoryFrame>
  );
};

MediaChannelStory.displayName = 'MediaChannelPostStory';

const TAG_EMOJI: Record<string, Pick<APIForumTag, 'emoji_id' | 'emoji_name'>> = {
  none: { emoji_id: null, emoji_name: null },
  unicode: { emoji_id: null, emoji_name: '💡' },
};

const TagStory = ({
  name,
  emoji,
  size,
  interaction,
  selected,
  disabled,
  color,
}: {
  name: string;
  emoji: string;
  size: number;
  interaction: string;
  selected: boolean;
  disabled: boolean;
  color: string;
}) => {
  const log = useLog();
  const tag: APIForumTag = {
    id: '1500000000000000004',
    name,
    moderated: false,
    ...TAG_EMOJI[emoji]!,
    color: color === 'none' ? null : (color as APIForumTag['color']),
  };
  return (
    <StoryFrame log={log.element}>
      <div>
        <ForumTag
          tag={tag}
          size={size === 0 ? ForumTagSizes.SMALL : ForumTagSizes.MEDIUM}
          selected={selected}
          disabled={disabled}
          onClick={interaction === 'toggle' ? () => log.setLog(`onClick(${tag.name})`) : undefined}
          onRemove={interaction === 'remove' ? (removed) => log.setLog(`onRemove(${removed.name})`) : undefined}
        />
      </div>
    </StoryFrame>
  );
};

TagStory.displayName = 'ForumTagStory';

interface ForumPostFixtureData {
  layout?: 'list' | 'grid';
  width?: number;
  parent: APIForumChannel;
  thread: APIThreadChannel;
  first_message: APIMessage | null;
  users?: APIUser[];
  members?: Record<string, APIResolvedMember>;
  roles?: APIResolvedRole[];
  read_state?: { is_new?: boolean; has_unreads?: boolean; unread_count?: number | null; is_open?: boolean };
  /** Image URLs for emojis, by custom emoji id or unicode emoji (both sides use them). */
  emoji_urls?: Record<string, string>;
  /** Shortcodes of unicode emojis (the client's emoji database), for reaction labels. */
  emoji_names?: Record<string, string>;
  now?: string;
}

const fixtureFiles = import.meta.glob<{ story: string; now?: string; data: ForumPostFixtureData }>(
  '../../../../../scripts/fixtures/forum-post/*.json',
  { eager: true, import: 'default' },
);

const fixtures = Object.fromEntries(
  Object.entries(fixtureFiles)
    .map(
      ([file, fixture]) =>
        [
          `forum-post/${file
            .split('/')
            .pop()!
            .replace(/\.json$/, '')}`,
          withAssets({ ...fixture.data, now: fixture.now }),
        ] as const,
    )
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })),
);

// The reference wraps the author in the client's user popout trigger; any popout gives ours the same trigger.
const FIXTURE_ACTIONS: MessageActions = {
  ...DEFAULT_MESSAGE_ACTIONS,
  renderUserPopout: () => <div style={{ width: 200, height: 120 }} />,
};

const ForumPostFixture = ({ fixture }: { fixture: string }) => {
  const data = fixtures[fixture];
  const resolvers = useMemo<MessageResolvers>(
    () => ({
      resolveUser: (id) => data?.users?.find((user) => user.id === id),
      resolveMember: (id) => data?.members?.[id],
      resolveRole: (id) => data?.roles?.find((role) => role.id === id),
      getEmojiURL: ({ id, name }) => {
        const key = id ?? name;
        return key != null ? (data?.emoji_urls?.[key] ?? null) : null;
      },
      getEmojiName: ({ name }) => (name != null ? (data?.emoji_names?.[name] ?? name) : null),
    }),
    [data],
  );
  const merged = useMergedResolvers(resolvers);
  if (data == null) return null;
  const readState: ForumPostReadState = {
    isNew: data.read_state?.is_new,
    hasUnreads: data.read_state?.has_unreads,
    unreadCount: data.read_state?.unread_count,
  };
  const now = data.now != null ? new Date(data.now) : undefined;
  const props = {
    thread: data.thread,
    parentChannel: data.parent,
    firstMessage: data.first_message,
    readState,
    isOpen: data.read_state?.is_open === true,
    now,
    onClick: () => {},
    onReactionClick: () => {},
  };
  return (
    // The reference renderer has no window store, so the client considers its window unfocused.
    <MediaContextProvider isWindowFocused={false}>
      <MessageResolversContext.Provider value={merged}>
        <MessageActionsContext.Provider value={FIXTURE_ACTIONS}>
          <MessageMarkdownRendererContext.Provider value={renderMessageMarkdown}>
            {data.layout === 'grid' ? (
              <ul style={{ position: 'relative', width: data.width ?? 360, margin: 0, padding: 0, listStyle: 'none' }}>
                <ForumPostGridCard
                  {...props}
                  width={data.width ?? 360}
                  gridCoords={{ row: 1, column: 1, section: 1 }}
                />
              </ul>
            ) : (
              <div style={{ width: data.width ?? 600 }}>
                <ForumPost {...props} />
              </div>
            )}
          </MessageMarkdownRendererContext.Provider>
        </MessageActionsContext.Provider>
      </MessageResolversContext.Provider>
    </MediaContextProvider>
  );
};

ForumPostFixture.displayName = 'ForumPostFixture';

const cardControls = {
  title: { label: 'Title', type: 'text' as const, defaultValue: 'How do I make my bot reply inside threads?' },
  content: {
    label: 'First message',
    type: 'text' as const,
    defaultValue: 'I want the bot to answer **inside** the thread someone started, not in the channel. Any ideas?',
  },
  deleted: { label: 'First message deleted', type: 'boolean' as const, defaultValue: false },
  tags: { label: 'Tags', type: 'slider' as const, minValue: 0, maxValue: 5, defaultValue: 2 },
  pinned: { label: 'Pinned', type: 'boolean' as const, defaultValue: false },
  locked: { label: 'Archived and locked', type: 'boolean' as const, defaultValue: false },
  messageCount: { label: 'Messages', type: 'number' as const, defaultValue: 12, minValue: 0 },
  spoiler: { label: 'Spoiler media', type: 'boolean' as const, defaultValue: false },
  reactions: {
    label: 'Reaction',
    type: 'select' as const,
    defaultValue: 'default',
    options: [
      { label: 'None', value: 'none' },
      { label: 'The forum’s default reaction', value: 'default' },
      { label: 'Top reaction', value: 'top' },
    ],
  },
  readState: {
    label: 'Read state',
    type: 'select' as const,
    defaultValue: 'read',
    options: [
      { label: 'Read', value: 'read' },
      { label: 'Unread messages', value: 'unread' },
      { label: 'New post', value: 'new' },
    ],
  },
  isOpen: { label: 'Open', type: 'boolean' as const, defaultValue: false },
  sortOrder: {
    label: 'Sort order',
    type: 'select' as const,
    defaultValue: 0,
    options: [
      { label: 'Recently active', value: 0 },
      { label: 'Date posted', value: 1 },
    ],
  },
};

const fixtureOptions = Object.keys(fixtures).map((name) => ({ label: name, value: name }));

const forumPosts: StoryGroup = {
  title: 'Forum Posts',
  stories: [
    {
      name: 'Forum Post',
      id: 'forum-post',
      component: ListStory,
      docs: 'A post in a forum’s list layout (ForumPost): API thread channel, its forum and its first message, with the resolvers as fallback. The default reaction button only shows with onReactionClick.',
      controls: {
        ...cardControls,
        media: { label: 'Images', type: 'slider', minValue: 0, maxValue: 1, defaultValue: 1 },
      },
    },
    {
      name: 'Gallery Card',
      id: 'forum-post-grid-card',
      component: GridStory,
      docs: 'A post in a forum’s gallery layout (ForumPostGridCard). Without media it previews the first message’s text; more than four images show “+N”.',
      controls: {
        ...cardControls,
        media: { label: 'Images', type: 'slider', minValue: 0, maxValue: 6, defaultValue: 2 },
        width: { label: 'Column width', type: 'slider', minValue: 320, maxValue: 450, defaultValue: 360 },
      },
    },
    {
      name: 'Media Channel Post',
      id: 'media-channel-post',
      component: MediaChannelStory,
      docs: 'A media channel’s post: the gallery card at 16:9, each image kept whole over a blurred copy.',
      controls: {
        ...cardControls,
        media: { label: 'Images', type: 'slider', minValue: 0, maxValue: 6, defaultValue: 1 },
        width: { label: 'Column width', type: 'slider', minValue: 320, maxValue: 450, defaultValue: 360 },
      },
    },
    {
      name: 'Forum Tag',
      id: 'forum-tag',
      component: TagStory,
      docs: 'A forum tag pill (ForumTag). It becomes a toggle with onClick and shows a remove button on hover with onRemove.',
      controls: {
        name: { label: 'Name', type: 'text', defaultValue: 'Feature request' },
        emoji: {
          label: 'Emoji',
          type: 'select',
          defaultValue: 'unicode',
          options: [
            { label: 'None', value: 'none' },
            { label: 'Unicode emoji', value: 'unicode' },
          ],
        },
        size: {
          label: 'Size',
          type: 'select',
          defaultValue: 1,
          options: [
            { label: 'Small', value: 0 },
            { label: 'Medium', value: 1 },
          ],
        },
        interaction: {
          label: 'Interaction',
          type: 'select',
          defaultValue: 'none',
          options: [
            { label: 'None', value: 'none' },
            { label: 'Toggle (onClick)', value: 'toggle' },
            { label: 'Remove (onRemove)', value: 'remove' },
          ],
        },
        selected: { label: 'Selected', type: 'boolean', defaultValue: false },
        disabled: { label: 'Disabled', type: 'boolean', defaultValue: false },
        color: {
          label: 'Color',
          type: 'select',
          defaultValue: 'none',
          options: [
            { label: 'None', value: 'none' },
            { label: 'Danger', value: 'danger' },
            { label: 'Success', value: 'success' },
            { label: 'Warning', value: 'warning' },
          ],
        },
      },
    },
    {
      name: 'Fixtures',
      id: 'forum-post-fixture',
      component: ForumPostFixture,
      docs: 'The payloads scripts/compare-messages.mjs renders with Discord’s modules.',
      controls: {
        fixture: { label: 'Fixture', type: 'select', defaultValue: fixtureOptions[0]?.value, options: fixtureOptions },
      },
    },
  ],
};

export default forumPosts;
