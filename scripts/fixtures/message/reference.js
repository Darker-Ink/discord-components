// Renders a chat message the way the client's message list item does (module 730276): the API message
// becomes a message record (432005 rh, which also converts components with 257249 ZV), the channel a
// channel record (95701), and BaseMessage (491182) gets the cozy header (549587), the content (715628)
// and the message accessories (699352 A: attachments, embeds, components, reactions…), inside
// li.messageListItem with the list item's message classes (13673). The hover toolbar and popouts are left
// out; the reply bar (448368) and the "used /command" line (267508) are included without their popouts.
// Content renders as raw text unless the fixture sets `markdown: true`: the parsed content is replaced by the
// message's text, keeping the client's custom content ("is thinking…") and the hidden single-link rule, and
// Text Displays' parser returns the raw text. With `markdown`, everything goes through the client's markdown.
// Stores that would be filled by the gateway are patched: the user store returns the author (so the avatar
// resolves), the channel store the fixture's channel. Fixtures may set `now` (the clock is frozen there).
// A message with a `thread` (and the HAS_THREAD flag) gets the thread card: the channel store returns the thread,
// the thread message store its `message_count` and the fixture's `thread_most_recent_message`, and the read state
// store its `last_message_id`.
async (ref, data) => {
  await ref.boot([
    '491182',
    '549587',
    '715628',
    '699352',
    '432005',
    '95701',
    '13673',
    '287809',
    '734057',
    '763754',
    '88484',
    '448767',
    '619019',
    '860227',
    '776579',
    '486020',
    '690521',
    '46054',
  ]);
  const h = ref.React.createElement;
  const req = ref.req;
  // Menu items show their leading accessories (emojis) and trailing indicators like ours, which Discord does
  // only with 2025-11-mana-context-menu; the rest of that experiment (separators, labels) stays off.
  const { modules: factories } = window.__ref;
  if (factories['165862'] != null && !String(factories['165862']).includes('W=!0,')) {
    const source = String(factories['165862']).replace('W=R("MenuItem"),', 'W=!0,');
    factories['165862'] = (0, eval)(`(${source})`);
  }
  const { rh: createMessage } = req('432005');
  const { createChannelRecord } = req('95701');
  const channel = createChannelRecord(
    data.channel ?? { id: '1200000000000000000', type: 0, guild_id: '1100000000000000000', name: 'general' },
  );
  const ChannelStore = req('734057').A;
  const getChannel = ChannelStore.getChannel.bind(ChannelStore);
  ChannelStore.getChannel = (id) => (id === channel.id ? channel : getChannel(id));
  ChannelStore.getBasicChannel = ChannelStore.getChannel;
  // Other channels and servers the stores know, e.g. a forwarded message's origin (`channels`, `guilds`). The
  // permission store grants every check on those channels.
  const otherChannels = new Map((data.channels ?? []).map((raw) => [raw.id, createChannelRecord(raw)]));
  if (otherChannels.size > 0) {
    const getKnownChannel = ChannelStore.getChannel;
    ChannelStore.getChannel = (id) => otherChannels.get(id) ?? getKnownChannel(id);
    ChannelStore.getBasicChannel = ChannelStore.getChannel;
    const PermissionStore = req('576705').A;
    const can = PermissionStore.can.bind(PermissionStore);
    PermissionStore.can = (permission, target, ...rest) =>
      otherChannels.has(target?.id) ? true : can(permission, target, ...rest);
  }
  if (data.guilds != null) {
    const GuildStore = req('71393').A;
    const getGuild = GuildStore.getGuild.bind(GuildStore);
    GuildStore.getGuild = (id) => data.guilds.find((guild) => guild.id === id) ?? getGuild(id);
  }
  const UserStore = req('287809').default;
  const User = req('619019').A;
  const users = new Map();
  const addUser = (apiUser) => {
    if (apiUser == null || users.has(apiUser.id)) return;
    const user = new User(apiUser);
    // Avatars come from the fixture's assets instead of the CDN.
    if (apiUser.avatar_url != null) user.getAvatarURL = () => apiUser.avatar_url;
    users.set(apiUser.id, user);
  };
  const getUser = UserStore.getUser.bind(UserStore);
  // User selects search the guild's members; fixtures list them in `users`.
  // The search store moved between builds (997625 in 681377, 53799 in 688118).
  const mentions = req('997625').Ay ?? req('53799').Ay;
  mentions.queryMentionResults = ({ query }) => ({
    users: [...users.values()]
      .filter((user) => user.id !== data.message?.author?.id && user.username.includes(query ?? ''))
      .map((user) => ({ user })),
    roles: [],
  });
  UserStore.getUser = (id) => users.get(id) ?? getUser(id);
  const apiMessage = {
    id: '1300000000000000000',
    channel_id: channel.id,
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
    ...data.message,
  };
  addUser(apiMessage.author);
  for (const user of data.users ?? []) addUser(user);
  addUser(apiMessage.referenced_message?.author);
  addUser(apiMessage.interaction_metadata?.user);
  if (apiMessage.thread != null) {
    // The channel store keeps the gateway's channels as records made from the API object (95701 UE).
    const thread = req('95701').UE(apiMessage.thread);
    const getThreadChannel = ChannelStore.getChannel;
    ChannelStore.getChannel = (id) => (id === thread.id ? thread : getThreadChannel(id));
    ChannelStore.getBasicChannel = ChannelStore.getChannel;
    const rawRecent = data.thread_most_recent_message;
    addUser(rawRecent?.author);
    const recent = rawRecent != null ? createMessage({ channel_id: thread.id, ...rawRecent }) : null;
    if (recent != null && users.has(recent.author.id)) recent.author = users.get(recent.author.id);
    const ThreadMessageStore = req('456874').A;
    ThreadMessageStore.getCount = (id) => (id === thread.id ? (thread.messageCount ?? 0) : null);
    ThreadMessageStore.getMostRecentMessage = (id) => (id === thread.id ? recent : null);
    const ReadStateStore = req('218461').Ay;
    const lastMessageId = ReadStateStore.lastMessageId.bind(ReadStateStore);
    ReadStateStore.lastMessageId = (id) =>
      id === thread.id ? (apiMessage.thread.last_message_id ?? null) : lastMessageId(id);
  }
  const message = createMessage(apiMessage);
  if (message.interaction != null && users.has(message.interaction.user.id))
    message.interaction.user = users.get(message.interaction.user.id);
  for (const record of [message, message.messageSnapshots?.[0]?.message].filter(Boolean)) {
    const user = users.get(record.author?.id);
    if (user != null) record.author = user;
  }
  const { $J: customContent } = req('88484');
  const { k5: isSimpleEmbed } = req('448767');
  const rawContent = (m) => {
    const custom = customContent(m);
    if (custom != null) return custom.content;
    if (isSimpleEmbed(m.embeds) && /^\s*https?:\/\/\S+\s*$/.test(m.content)) return '';
    return m.content;
  };
  // Components v2 Text Displays go through the markdown parser too; show their raw text.
  // Embed titles and descriptions too (renderEmbedTitle/renderEmbedDescription of the accessories).
  // With `markdown: true` the fixture renders through the client's markdown renderer instead (354777).
  const parser = req('46054').A;
  if (!data.markdown)
    parser.parse =
      parser.parseEmbedTitle =
      parser.parseEmbedTitleWithoutLinks =
      parser.parseRichEmbedText =
        (text) => text;
  const markdownContent = (m, options) => {
    const custom = customContent(m);
    if (custom != null) return custom.content;
    return req('354777').Ay(m, options).content;
  };
  const MESSAGE_OPTIONS = {
    hideSimpleEmbedContent: true,
    allowList: true,
    allowHeading: true,
    allowLinks: true,
    previewLinkTarget: true,
    allowGameMentions: true,
  };
  const REPLY_OPTIONS = { formatInline: true, allowLinks: true, allowHeading: true, allowList: true };
  const BaseMessage = req('491182').A;
  const MessageHeader = req('549587').Ay;
  const content = req('715628').A;
  const accessories = req('699352').A;
  const listItem = req('13673');
  const getAuthor = req('763754').Ay;
  // Emoji images: fixtures map custom emoji ids and unicode emojis to URLs (the same on both sides).
  const emojiUrls = data.emoji_urls ?? {};
  const emojiUtils = req('486020').Ay;
  const getEmojiURL = emojiUtils.getEmojiURL;
  emojiUtils.getEmojiURL = (options) => emojiUrls[options.id] ?? getEmojiURL(options);
  const unicodeEmoji = req('690521').Ay;
  const getUnicodeURL = unicodeEmoji.getURL.bind(unicodeEmoji);
  unicodeEmoji.getURL = (name) => (name in emojiUrls ? emojiUrls[name] : getUnicodeURL(name));
  const props = data.props ?? {};
  // `props.compact` draws the compact message display; `props.isGroupStart: false` a follow-up message.
  const compact = props.compact ?? false;
  const isGroupStart = props.isGroupStart ?? true;
  const RepliedMessage = req('448368').A;
  const ExecutedCommand = req('267508').A;
  const { X4: getReplyAuthor } = req('763754');
  const referenced =
    apiMessage.referenced_message != null
      ? { state: 0, message: createMessage({ channel_id: channel.id, ...apiMessage.referenced_message }) }
      : apiMessage.message_reference != null
        ? { state: apiMessage.referenced_message === null ? 2 : 1 }
        : null;
  if (referenced?.message != null) {
    const user = users.get(referenced.message.author?.id);
    if (user != null) referenced.message.author = user;
  }
  // The chat's reply bar (730276 nF) without its popouts and click handlers.
  const Reply = () => {
    const repliedAuthor = getReplyAuthor(referenced.message);
    const baseAuthor = getReplyAuthor(message);
    const repliedContent =
      referenced.message == null
        ? null
        : data.markdown
          ? markdownContent(referenced.message, REPLY_OPTIONS)
          : rawContent(referenced.message);
    return h(RepliedMessage, {
      repliedAuthor,
      baseMessage: message,
      channel,
      baseAuthor,
      referencedMessage: referenced,
      content: repliedContent != null && repliedContent !== '' ? repliedContent : null,
      compact,
      isReplyAuthorBlocked: false,
      isReplyAuthorIgnored: false,
      isReplySpineClickable: true,
      showReplySpine: true,
    });
  };
  // The chat's hover bar (730276 nf, nm and nh, which aren't exported) built from the client's bar pieces
  // (194085), with the fixture's `hover_bar`: { quick_reactions: [{ id?, name, surrogates? }], react, reply, edit,
  // forward, thread, more, popout: [width, height] }. Popouts render a plain box of that size.
  const hoverBar = data.hover_bar;
  const HoverBarParts = hoverBar != null ? req('194085') : null;
  const Popout = req('265872').Y;
  const Text = req('834730').E;
  const EmojiComponent = req('565645').A;
  const hoverBarStyles = req('338373');
  const icon = (id, name) => req(id)[name] ?? req(id).A;
  const PopoutBox = () =>
    h('div', {
      style: {
        width: hoverBar.popout?.[0] ?? 200,
        height: hoverBar.popout?.[1] ?? 120,
        background: 'var(--background-surface-higher)',
        borderRadius: 8,
      },
    });
  const QuickReactions = () => {
    const mine = message.reactions.filter((reaction) => reaction.me);
    return (hoverBar.quick_reactions ?? []).slice(0, 3).map((emoji) => {
      const reacted = mine.find((reaction) =>
        emoji.id != null ? reaction.emoji.id === emoji.id : reaction.emoji.name === (emoji.surrogates ?? emoji.name),
      );
      return h(
        HoverBarParts.qv,
        {
          key: `${emoji.id ?? 0}:${emoji.name}`,
          tooltipText: h(
            ref.React.Fragment,
            null,
            h(
              Text,
              { variant: 'body-sm/medium', color: 'text-strong', className: hoverBarStyles.zM },
              `:${emoji.name}:`,
            ),
            h(
              Text,
              { variant: 'body-xs/normal', color: 'text-default', className: hoverBarStyles.zM },
              reacted != null ? 'Click to remove' : 'Click to react',
            ),
          ),
          label: reacted != null ? `Click to remove ${emoji.name}` : `Click to react with ${emoji.name}`,
          onClick: () => {},
        },
        h(EmojiComponent, {
          emojiId: emoji.id,
          emojiName: emoji.id == null ? emoji.surrogates : emoji.name,
          animated: emoji.animated,
          size: 'reaction',
          alt: '',
          className: hoverBarStyles.Zg,
          canSelect: false,
        }),
      );
    });
  };
  const HoverBarButtons = ({ popouts, setPopout }) => {
    const emojiRef = ref.React.useRef(null);
    const moreRef = ref.React.useRef(null);
    const toggleEmoji = () => setPopout({ emojiPicker: !popouts.emojiPicker });
    const toggleMore = () => setPopout({ moreUtilities: !popouts.moreUtilities });
    return h(
      ref.React.Fragment,
      null,
      hoverBar.react
        ? h(
            ref.React.Fragment,
            null,
            h(QuickReactions),
            h(HoverBarParts.$$),
            h(Popout, {
              targetElementRef: emojiRef,
              animation: Popout.Animation.FADE,
              renderPopout: () => h(PopoutBox),
              shouldShow: popouts.emojiPicker === true,
              onRequestClose: toggleEmoji,
              position: 'left',
              align: 'top',
              clickTrap: true,
              children: () =>
                h(HoverBarParts.qv, {
                  ref: emojiRef,
                  label: 'Add Reaction',
                  icon: icon('460905', 'ReactionIcon'),
                  onClick: toggleEmoji,
                }),
            }),
          )
        : null,
      hoverBar.reply && !hoverBar.edit
        ? h(HoverBarParts.qv, { label: 'Reply', icon: icon('110384', 'ArrowAngleLeftUpIcon'), onClick: () => {} })
        : null,
      hoverBar.edit
        ? h(HoverBarParts.qv, { label: 'Edit', icon: icon('22231', 'PencilIcon'), onClick: () => {} })
        : null,
      hoverBar.forward ? h(HoverBarParts.qv, { label: 'Forward', icon: req('427209').A, onClick: () => {} }) : null,
      hoverBar.thread && !hoverBar.forward
        ? h(HoverBarParts.qv, { label: 'Create Thread', icon: icon('163328', 'ThreadIcon'), onClick: () => {} })
        : null,
      hoverBar.more
        ? h(Popout, {
            targetElementRef: moreRef,
            renderPopout: () => h(PopoutBox),
            shouldShow: popouts.moreUtilities === true,
            onRequestClose: toggleMore,
            position: 'left',
            align: 'top',
            animation: Popout.Animation.NONE,
            children: ({ onClick, ...rest }, { isShown }) =>
              h(HoverBarParts.qv, {
                ref: moreRef,
                label: 'More',
                icon: icon('365199', 'MoreHorizontalIcon'),
                selected: isShown,
                onClick: toggleMore,
                ...rest,
              }),
          })
        : null,
    );
  };
  const ChatMessage = () => {
    const author = getAuthor(message);
    const messageProps = { message, channel, compact };
    const [hasHovered, setHasHovered] = ref.React.useState(false);
    const [popouts, setPopouts] = ref.React.useState({});
    const setPopout = (next) => setPopouts((previous) => ({ ...previous, ...next }));
    const popoutOpen = Object.values(popouts).some(Boolean);
    const isReply = message.type === 19 && message.messageReference != null;
    const showButtons = hoverBar != null && (hasHovered || popoutOpen) && !message.hasFlag(64);
    return h(
      'li',
      { id: `chat-messages-${channel.id}-${message.id}`, className: listItem.Nt, 'aria-setsize': -1 },
      h(BaseMessage, {
        'aria-setsize': -1,
        'aria-roledescription': 'Message',
        compact,
        className: [
          listItem.iU,
          compact ? null : listItem.HJ,
          message.hasFlag(64) ? listItem.M1 : null,
          isGroupStart || message.type === 19 ? listItem._A : null,
          props.selected || popoutOpen ? listItem.wH : null,
          props.replying ? listItem.$n : null,
        ]
          .filter(Boolean)
          .join(' '),
        onMouseMove: hoverBar != null && !hasHovered ? () => setHasHovered(true) : undefined,
        childrenButtons: showButtons
          ? h(
              'div',
              {
                className: [
                  listItem.Uo,
                  hoverBarStyles.kL,
                  !compact && isGroupStart ? hoverBarStyles.gN : null,
                  !compact && isReply ? hoverBarStyles.nK : null,
                ]
                  .filter(Boolean)
                  .join(' '),
                onClick: (event) => event.stopPropagation(),
                onContextMenu: (event) => event.stopPropagation(),
                role: 'group',
                'aria-label': 'Message Actions',
              },
              h(HoverBarParts.Ay, { className: listItem.Mc }, h(HoverBarButtons, { popouts, setPopout })),
            )
          : undefined,
        zalgo: true,
        childrenRepliedMessage: message.type === 19 && referenced != null ? h(Reply) : undefined,
        childrenExecutedCommand:
          message.interaction != null && message.interaction.displayName !== ''
            ? h(ExecutedCommand, { message, channel, compact })
            : undefined,
        // The chat's header (730276 nI) also gets the replied message, for the header's aria-describedby.
        // Follow-ups without a header get the hover time in the gutter (730276 nb).
        childrenHeader:
          isGroupStart || compact || apiMessage.message_reference != null
            ? h(MessageHeader, {
                ...messageProps,
                author,
                guildId: channel.guild_id,
                repliedMessage: referenced ?? undefined,
                showTimestampOnHover: !isGroupStart && compact && message.type !== 19,
              })
            : h(req('776579').A, {
                compact: true,
                timestamp: message.timestamp,
                isInline: false,
                id: req('860227').xl(message),
                isVisibleOnlyOnHover: true,
                cozyAlt: true,
              }),
        childrenAccessories: accessories({
          channelMessageProps: messageProps,
          hasSpoilerEmbeds: false,
          hasBailedAst: false,
          isInteracting: props.isInteracting ?? false,
          isAutomodBlockedMessage: false,
        }),
        childrenMessageContent: content(
          messageProps,
          data.markdown ? markdownContent(message, MESSAGE_OPTIONS) : rawContent(message),
        ),
        hasReply: message.type === 19,
        hasThread: message.hasFlag(32) && apiMessage.thread != null,
        'aria-labelledby': req('860227').fF(message),
        'aria-describedby': req('860227').ZD(message),
        author,
      }),
    );
  };
  return h('ol', { style: { listStyle: 'none', margin: 0, padding: 0 } }, h(ChatMessage));
};
