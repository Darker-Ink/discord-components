// Renders a forum post card with the client's modules: the list card (173404 Ay) or the gallery and media channel
// card (745431's grid card, which isn't exported, so the harness rebuilds the forum channel's grid item from its
// pieces), from the fixture's API objects:
//   thread         the post (a thread channel with `applied_tags`, `message_count`, `thread_metadata`)
//   parent         its forum or media channel (`available_tags`, `default_reaction_emoji`, `default_sort_order`)
//   first_message  the post's first message (`null`: deleted)
//   users, members the author (and others) as the user and member stores have them ({ [userId]: { nick, roles } }),
//                  with `roles` ({ id, name, color, position }) for the name's color
//   read_state     { is_new, has_unreads, unread_count, is_open }
//   layout         "list" (default) or "grid", with `width` for the grid card's column width
// The stores the cards read are patched to return these.
async (ref, data) => {
  const GRID = data.layout === 'grid';
  // The forum channel doesn't export its gallery card; expose it before the module loads.
  const { modules: factories, loadClosure } = window.__ref;
  if (GRID) await loadClosure(['745431']);
  if (GRID && !String(factories['745431']).includes('__GridCard')) {
    const source = String(factories['745431']).replace(
      'n.d(t,{CreateGameInvitePostButton:()=>sV,default:()=>s_})',
      'n.d(t,{CreateGameInvitePostButton:()=>sV,default:()=>s_,__GridCard:()=>sh,__getGridCardHeight:()=>iH})',
    );
    factories['745431'] = (0, eval)(`(${source})`);
  }
  await ref.boot([
    '173404',
    '218152',
    '253898',
    '95701',
    '432005',
    '734057',
    '287809',
    '619019',
    '486020',
    '690521',
    ...(GRID ? ['745431'] : []),
  ]);
  const h = ref.React.createElement;
  const req = ref.req;
  const { UE: fromServer } = req('95701');
  const { rh: createMessage } = req('432005');
  const guildId = data.parent.guild_id ?? '1100000000000000000';
  const parent = fromServer(data.parent, guildId);
  let thread = fromServer(data.thread, guildId);
  thread = thread.merge({ parentChannelThreadType: parent.type });
  const channels = new Map([
    [parent.id, parent],
    [thread.id, thread],
  ]);
  const ChannelStore = req('734057').A;
  const getChannel = ChannelStore.getChannel.bind(ChannelStore);
  ChannelStore.getChannel = (id) => channels.get(id) ?? getChannel(id);
  ChannelStore.getBasicChannel = ChannelStore.getChannel;
  const GuildStore = req('71393').A;
  const guild = { id: guildId, name: 'Guild', features: new Set(), getMaxEmojiSlots: () => 50 };
  const getGuild = GuildStore.getGuild.bind(GuildStore);
  GuildStore.getGuild = (id) => (id === guildId ? guild : getGuild(id));
  const PermissionStore = req('576705').A;
  PermissionStore.can = () => true;
  // Reactions need the viewer to be able to chat in the server.
  req('834942').A.canChatInGuild = () => true;
  req('857071').A.isLurking = () => false;
  const UserStore = req('287809').default;
  const User = req('619019').A;
  const users = new Map();
  for (const raw of data.users ?? []) {
    const user = new User(raw);
    if (raw.avatar_url != null) user.getAvatarURL = () => raw.avatar_url;
    users.set(raw.id, user);
  }
  const getUser = UserStore.getUser.bind(UserStore);
  UserStore.getUser = (id) => users.get(id) ?? getUser(id);
  const MemberStore = req('696451').Ay;
  const getMember = MemberStore.getMember.bind(MemberStore);
  MemberStore.getMember = (gid, userId) => {
    const member = data.members?.[userId];
    if (gid !== guildId || member == null) return getMember(gid, userId);
    const colorRole = (data.roles ?? [])
      .filter((role) => (member.roles ?? []).includes(role.id) && role.color !== 0)
      .sort((a, b) => (b.position ?? 0) - (a.position ?? 0))[0];
    return {
      userId,
      guildId,
      nick: member.nick ?? null,
      roles: member.roles ?? [],
      colorString: colorRole != null ? `#${colorRole.color.toString(16).padStart(6, '0')}` : null,
      colorRoleId: colorRole?.id,
    };
  };
  let firstMessage = null;
  if (data.first_message != null) {
    firstMessage = createMessage({ channel_id: thread.id, ...data.first_message });
    const author = users.get(firstMessage.author?.id);
    if (author != null) firstMessage.author = author;
  }
  const ForumPostMessagesStore = req('969043').A;
  ForumPostMessagesStore.getMessage = (id) =>
    id === thread.id ? { loaded: true, firstMessage } : { loaded: false, firstMessage: null };
  ForumPostMessagesStore.isLoading = () => false;
  const ThreadMessageStore = req('456874').A;
  ThreadMessageStore.getCount = (id) => (id === thread.id ? (data.thread.message_count ?? 0) : null);
  const readState = data.read_state ?? {};
  const ReadStateStore = req('218461').Ay;
  const lastMessageId = ReadStateStore.lastMessageId.bind(ReadStateStore);
  ReadStateStore.lastMessageId = (id) => (id === thread.id ? (data.thread.last_message_id ?? null) : lastMessageId(id));
  ReadStateStore.isNewForumThread = (id) => id === thread.id && readState.is_new === true;
  ReadStateStore.isForumPostUnread = (id) => id === thread.id && readState.has_unreads === true;
  const tracked = readState.unread_count != null;
  ReadStateStore.hasTrackedUnread = (id) => id === thread.id && tracked;
  ReadStateStore.hasOpenedThread = (id) => id === thread.id && tracked;
  ReadStateStore.getTrackedAckMessageId = (id) => (id === thread.id && tracked ? thread.id : null);
  const UnreadCountStore = req('474399').A;
  UnreadCountStore.getCount = (id) => (id === thread.id ? readState.unread_count : null);
  const SectionStore = req('799704').Ay;
  SectionStore.getCurrentSidebarChannelId = (id) => (id === parent.id && readState.is_open ? thread.id : null);
  const EmojiStore = req('121681').Ay;
  const getUsable = EmojiStore.getUsableCustomEmojiById.bind(EmojiStore);
  EmojiStore.getUsableCustomEmojiById = (id) => {
    const emoji = data.emojis?.[id];
    return emoji != null ? { id, name: emoji.name, animated: emoji.animated ?? false } : getUsable(id);
  };
  // Emoji images: fixtures map custom emoji ids and unicode emojis to URLs (the same on both sides).
  const emojiUrls = data.emoji_urls ?? {};
  const emojiUtils = req('486020').Ay;
  const getEmojiURL = emojiUtils.getEmojiURL;
  emojiUtils.getEmojiURL = (options) => emojiUrls[options.id] ?? getEmojiURL(options);
  const unicodeEmoji = req('690521').Ay;
  const getUnicodeURL = unicodeEmoji.getURL.bind(unicodeEmoji);
  unicodeEmoji.getURL = (name) => (name in emojiUrls ? emojiUrls[name] : getUnicodeURL(name));
  const forum = req('253898');
  // The forum channel's class map isn't an `exports={…}` module, so the reference server doesn't find its stylesheet
  // (the cards' background and border).
  const FORUM_CSS = '/assets/29c2632a1792507e.css';
  if (document.querySelector(`link[href="${FORUM_CSS}"]`) == null)
    await new Promise((resolve) => {
      const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: FORUM_CSS });
      link.onload = link.onerror = resolve;
      document.head.appendChild(link);
    });
  // The cards report their height to the forum channel's composer store.
  const ComposerStoreProvider = req('218152').Cp;
  const withStore = (child) => h(ComposerStoreProvider, { channel: parent }, child);
  if (!GRID) {
    const ForumPost = req('173404').Ay;
    return withStore(
      h(
        'div',
        { style: { width: data.width ?? 600 } },
        h(ForumPost, { threadId: thread.id, className: forum.mainCard, goToThread: () => {} }),
      ),
    );
  }
  const { __GridCard: GridCard, __getGridCardHeight: getHeight } = req('745431');
  const width = data.width ?? 360;
  // The masonry list sizes the cards (16:9 media for media channels, else 3:2) and positions them absolutely, which
  // the harness leaves out.
  const height = getHeight(width, parent.isMediaChannel() ? 0.5625 : 2 / 3);
  return withStore(
    h(
      'ul',
      { style: { position: 'relative', width, margin: 0, padding: 0, listStyle: 'none' } },
      h(GridCard, {
        id: '0',
        threadId: thread.id,
        className: `${forum.card} ${forum.mainCard}`,
        goToThread: () => {},
        coords: { width, height },
        gridCoords: { row: 1, column: 1, section: 1 },
        gridSectionBoundaries: {},
      }),
    ),
  );
};
