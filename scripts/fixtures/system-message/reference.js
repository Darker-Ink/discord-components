// Renders a system message the way the chat's message list item does (module 730276): the API message becomes a
// message record (432005 rh), the channel a channel record (95701), and BaseMessage (491182) gets the system
// message (115115, the client's per-type renderers) and the message accessories (699352 A), inside
// li.messageListItem with the list item's classes (13673), no header and no content (system messages have
// neither). Stores the gateway would fill are patched from the fixture:
//   message, channel           the message and its channel (a guild text channel by default)
//   users                      the user store (authors, mentioned users, the current user)
//   current_user_id            the viewer (the client picks the welcome sticker from it, and checks calls)
//   guild                      the channel's guild ({ name, system_channel_flags })
//   channels                   other channels (threads, followed channels, voice channels)
//   can                        false when the viewer may not send messages
//   emoji_urls                 image URLs for emojis, by custom emoji id or unicode emoji (both sides use them)
//   call_active                the call store's answer for CALL messages (ours: no ended_timestamp)
//   message.application        also the application store's answer for its id (channels linked to lobbies)
// The message's referenced_message is the message store's answer for message_reference (thread starters): an
// object is loaded, null deleted, and without one the message isn't loaded.
// Fixtures may set `now` (the clock is frozen there).
async (ref, data) => {
  await ref.boot([
    '491182',
    '699352',
    '432005',
    '95701',
    '13673',
    '287809',
    '734057',
    '860227',
    '115115',
    '71393',
    '576705',
    '696451',
    '46653',
    '9842',
    '470710',
    '977997',
    '486020',
    '690521',
  ]);
  const h = ref.React.createElement;
  const req = ref.req;
  // Some strings (live stream notices) live in a loader nothing exports, so the harness can't wait for it.
  req('792996');
  await req('989324').loadAllMessagesInLocale('en-US');
  const { rh: createMessage } = req('432005');
  const { createChannelRecord } = req('95701');
  // Private channel records keep their recipients' ids (and the users as rawRecipients), like fromServer does.
  const toRecord = (apiChannel) =>
    createChannelRecord(
      apiChannel.recipients == null
        ? apiChannel
        : {
            ...apiChannel,
            rawRecipients: apiChannel.recipients,
            recipients: apiChannel.recipients.map((user) => user.id),
          },
    );
  const channel = toRecord(
    data.channel ?? { id: '1200000000000000000', type: 0, guild_id: '1100000000000000000', name: 'general' },
  );
  const channels = new Map([[channel.id, channel]]);
  for (const apiChannel of data.channels ?? []) channels.set(apiChannel.id, toRecord(apiChannel));
  const ChannelStore = req('734057').A;
  const getChannel = ChannelStore.getChannel.bind(ChannelStore);
  ChannelStore.getChannel = (id) => channels.get(id) ?? getChannel(id);
  ChannelStore.getBasicChannel = ChannelStore.getChannel;
  // The application store answers with the message's application (lobby links look the app up by id).
  const application = data.message.application;
  if (application != null) {
    const ApplicationStore = req('587895').A;
    const getApplication = ApplicationStore.getApplication.bind(ApplicationStore);
    ApplicationStore.getApplication = (id) => (id === application.id ? application : getApplication(id));
  }

  const UserStore = req('287809').default;
  const User = req('619019').A;
  const users = new Map();
  const addUser = (apiUser) => {
    if (apiUser == null || users.has(apiUser.id)) return;
    const user = new User(apiUser);
    if (apiUser.avatar_url != null) user.getAvatarURL = () => apiUser.avatar_url;
    users.set(apiUser.id, user);
  };
  const getUser = UserStore.getUser.bind(UserStore);
  UserStore.getUser = (id) => users.get(id) ?? getUser(id);
  const currentUserId = data.current_user_id ?? '1000000000000000099';
  UserStore.getCurrentUser = () => users.get(currentUserId) ?? null;
  req('46653').default.getId = () => currentUserId;

  const guildId = channel.guild_id;
  if (guildId != null) {
    const GuildStore = req('71393').A;
    const getGuild = GuildStore.getGuild.bind(GuildStore);
    const guild = {
      id: guildId,
      name: data.guild?.name ?? 'Wumpus Hangout',
      premiumTier: 0,
      systemChannelFlags: data.guild?.system_channel_flags ?? 0,
      features: new Set(),
    };
    GuildStore.getGuild = (id) => (id === guildId ? guild : getGuild(id));
    // The viewer may send messages (welcome sticker buttons) and is a full member.
    const PermissionStore = req('576705').A;
    PermissionStore.can = () => data.can !== false;
    const GuildMemberStore = req('696451').Ay;
    const getMember = GuildMemberStore.getMember.bind(GuildMemberStore);
    GuildMemberStore.getMember = (gid, uid) => (gid === guildId ? null : getMember(gid, uid));
    GuildMemberStore.isMember = () => true;
  }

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
  for (const user of data.channel?.recipients ?? []) addUser(user);
  for (const user of apiMessage.mentions ?? []) addUser(user);
  const message = createMessage(apiMessage);
  const author = users.get(message.author?.id);
  if (author != null) message.author = author;

  // Thread starter messages read the message they point to from the message store.
  if (apiMessage.message_reference != null) {
    const ReferencedMessageStore = req('9842').A;
    const referenced = apiMessage.referenced_message;
    const loaded =
      referenced != null
        ? { state: 0, message: createMessage({ channel_id: channel.id, ...referenced }) }
        : { state: referenced === null ? 2 : 1 };
    ReferencedMessageStore.getMessageByReference = () => loaded;
  }
  const emojiUrls = data.emoji_urls ?? {};
  const emojiUtils = req('486020').Ay;
  const getEmojiURL = emojiUtils.getEmojiURL;
  emojiUtils.getEmojiURL = (options) => emojiUrls[options.id] ?? getEmojiURL(options);
  const unicodeEmoji = req('690521').Ay;
  const getUnicodeURL = unicodeEmoji.getURL.bind(unicodeEmoji);
  unicodeEmoji.getURL = (name) => (name in emojiUrls ? emojiUrls[name] : getUnicodeURL(name));

  // Calls: no call is active, and the viewer isn't in voice.
  req('470710').A.isCallActive = () => data.call_active === true;

  const BaseMessage = req('491182').A;
  const SystemMessage = req('115115').A;
  const accessories = req('699352').A;
  const listItem = req('13673');
  const ChatMessage = () => {
    // `compact: true` draws the compact message display.
    const compact = data.compact === true;
    const messageProps = { message, channel, compact };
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
          listItem.H4,
          data.group_start === false ? null : listItem._A,
        ]
          .filter(Boolean)
          .join(' '),
        zalgo: true,
        childrenSystemMessage: h(SystemMessage, messageProps),
        childrenAccessories: accessories({
          channelMessageProps: messageProps,
          hasSpoilerEmbeds: false,
          hasBailedAst: false,
          isInteracting: false,
          isAutomodBlockedMessage: false,
        }),
        childrenMessageContent: null,
        isSystemMessage: true,
        hasThread: false,
        'aria-labelledby': req('860227').fF(message),
        'aria-describedby': req('860227').ZD(message),
      }),
    );
  };
  return h('ol', { style: { listStyle: 'none', margin: 0, padding: 0 } }, h(ChatMessage));
};
