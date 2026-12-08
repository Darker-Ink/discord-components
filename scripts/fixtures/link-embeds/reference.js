// Renders a chat message with the client's message accessories (699352), whose coded links (parsed from the
// content when the message record is made, 432005) draw the invite (InviteStore 299091), server template
// (GuildTemplateStore 122906) and build override (BuildOverrideStore 521502, drawn by the markdown link rule)
// cards. Fixture data:
//   message                 the API message (its content has the links)
//   invites                 { code: API invite | { code: 40007 } (banned) | null (expired) | "loading" }
//   templates               { code: API template | null (invalid) | "loading" }
//   build_overrides         { url: link meta | null (invalid) | "loading" }, current_build_override
//   current_user            the viewer (default: a user that isn't the author)
//   users                   other users the user store knows
//   member_guilds           { guild id: { roles } }: servers the viewer is in (Joined / Go to Server)
//   channels                channels the viewer knows (a group DM they're in)
//   friends                 user ids the viewer is friends with
//   asset_urls              { icon, splash, banner, channel_icon, games: { id: url } }
//   markdown                renders the content with the client's markdown (build override links need it)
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
    '73153',
    '46653',
    '299091',
    '122906',
    '521502',
    '71393',
    '696451',
    '994500',
    '413599',
    '404374',
    '486020',
    '571694',
    '46054',
    '354777',
  ]);
  const h = ref.React.createElement;
  const req = ref.req;
  // Stores register their handlers when they're first required.
  for (const store of ['299091', '122906', '521502', '71393', '696451', '734057', '287809']) req(store);
  const dispatcher = req('73153').h;
  const dispatch = (action) => dispatcher.dispatch(action);
  const assets = data.asset_urls ?? {};
  // Badge colors follow the theme store; the harness only sets the root theme classes.
  const themeStore = req('413599').A;
  const rootClasses = document.documentElement.classList;
  const theme = ['light', 'midnight', 'darker'].find((t) => rootClasses.contains(`theme-${t}`)) ?? 'dark';
  Object.defineProperty(themeStore, 'theme', { get: () => theme, configurable: true });
  const urls = req('486020').Ay;
  const getGuildIconURL = urls.getGuildIconURL;
  urls.getGuildIconURL = (options) =>
    options.icon != null && assets.icon != null ? assets.icon : getGuildIconURL(options);
  urls.getGuildSplashURL = (options) => (options.splash != null ? (assets.splash ?? null) : null);
  urls.getGuildDiscoverySplashURL = () => assets.banner ?? null;
  urls.getGameAssetURL = ({ id }) => assets.games?.[id] ?? null;
  const getChannelIconURL = urls.getChannelIconURL;
  urls.getChannelIconURL = (options) =>
    options.icon != null && assets.channel_icon != null ? assets.channel_icon : getChannelIconURL(options);
  const { createChannelRecord } = req('95701');
  const channel = createChannelRecord(
    data.channel ?? { id: '1200000000000000000', type: 0, guild_id: '1100000000000000000', name: 'general' },
  );
  const ChannelStore = req('734057').A;
  const knownChannels = new Map([[channel.id, channel]]);
  for (const raw of data.channels ?? []) knownChannels.set(raw.id, req('95701').UE(raw));
  const getChannel = ChannelStore.getChannel.bind(ChannelStore);
  ChannelStore.getChannel = (id) => knownChannels.get(id) ?? getChannel(id);
  ChannelStore.getBasicChannel = ChannelStore.getChannel;
  const UserStore = req('287809').default;
  const User = req('619019').A;
  const users = new Map();
  // Avatars come from the fixture's assets, also for users the cards make records of themselves (inviters).
  const avatarUrls = new Map();
  const collectAvatars = (value) => {
    if (value == null || typeof value !== 'object') return;
    if (typeof value.id === 'string' && typeof value.avatar_url === 'string')
      avatarUrls.set(value.id, value.avatar_url);
    for (const child of Object.values(value)) collectAvatars(child);
  };
  collectAvatars(data);
  const getAvatarURL = User.prototype.getAvatarURL;
  User.prototype.getAvatarURL = function (...args) {
    return avatarUrls.get(this.id) ?? getAvatarURL.apply(this, args);
  };
  const addUser = (apiUser) => {
    if (apiUser == null || users.has(apiUser.id)) return null;
    const user = new User(apiUser);
    if (apiUser.avatar_url != null) user.getAvatarURL = () => apiUser.avatar_url;
    users.set(apiUser.id, user);
    return user;
  };
  const me = data.current_user ?? {
    id: '100000000000000001',
    username: 'me',
    global_name: 'Me',
    avatar: null,
    discriminator: '0',
  };
  addUser(me);
  for (const user of data.users ?? []) addUser(user);
  req('46653').default.getId = () => me.id;
  const getUser = UserStore.getUser.bind(UserStore);
  UserStore.getUser = (id) => users.get(id) ?? getUser(id);
  UserStore.getCurrentUser = () => users.get(me.id);
  const friends = new Set(data.friends ?? []);
  const RelationshipStore = req('994500').A;
  RelationshipStore.isFriend = (id) => friends.has(id);
  for (const [guildId, membership] of Object.entries(data.member_guilds ?? {})) {
    const invite = Object.values(data.invites ?? {}).find((value) => value?.guild?.id === guildId);
    dispatch({
      type: 'GUILD_CREATE',
      guild: {
        id: guildId,
        dataMode: 'full',
        properties: {
          id: guildId,
          name: invite?.guild?.name ?? 'Server',
          icon: invite?.guild?.icon ?? null,
          owner_id: '100000000000000009',
          features: invite?.guild?.features ?? [],
        },
        roles: {
          op: 'full_sync',
          items: [
            {
              id: guildId,
              name: '@everyone',
              color: 0,
              position: 0,
              permissions: '0',
              hoist: false,
              managed: false,
              mentionable: false,
              flags: 0,
            },
          ],
        },
        emojis: { op: 'full_sync', items: [] },
        stickers: { op: 'full_sync', items: [] },
        channels: { op: 'full_sync', items: [] },
        members: [],
        presences: [],
        threads: [],
        threadMessages: [],
        guild_scheduled_events: [],
        stage_instances: [],
        voice_states: [],
        activity_instances: [],
        joined_at: '2020-01-01T00:00:00.000Z',
        member_count: 2,
        premium_subscription_count: 0,
      },
    });
    dispatch({
      type: 'GUILD_MEMBER_ADD',
      guildId,
      user: me,
      nick: null,
      avatar: null,
      roles: membership.roles ?? [],
      joinedAt: '2021-05-01T00:00:00.000Z',
      flags: 0,
    });
  }
  for (const [code, invite] of Object.entries(data.invites ?? {})) {
    if (invite === 'loading') dispatch({ type: 'INVITE_RESOLVE', code });
    else if (invite == null || typeof invite.code === 'number')
      dispatch({ type: 'INVITE_RESOLVE_FAILURE', code, banned: invite?.code === 40007 });
    else {
      addUser(invite.inviter);
      dispatch({ type: 'INVITE_RESOLVE_SUCCESS', code, invite });
    }
  }
  for (const [code, template] of Object.entries(data.templates ?? {})) {
    if (template === 'loading') dispatch({ type: 'GUILD_TEMPLATE_RESOLVE', code });
    else if (template == null) dispatch({ type: 'GUILD_TEMPLATE_RESOLVE_FAILURE', code });
    else dispatch({ type: 'GUILD_TEMPLATE_RESOLVE_SUCCESS', guildTemplate: template });
  }
  const BuildOverrideStore = req('521502').A;
  BuildOverrideStore.getCurrentBuildOverride = () => ({ state: 2, overrides: data.current_build_override ?? null });
  BuildOverrideStore.getBuildOverride = (url) => {
    const meta = data.build_overrides?.[url];
    if (meta === undefined) return { url, state: 3 };
    const validatedURL = url.replace(/\?.*$/, `?s=${new URL(url).searchParams.get('s')}`);
    if (meta === 'loading') return { url, validatedURL, payload: 'payload', state: 1 };
    return { url, validatedURL, payload: 'payload', state: meta == null ? 3 : 2, override: meta };
  };
  // Nothing may reach the API (invites and templates the fixture leaves out would be fetched).
  const dispatchAction = dispatcher.dispatch.bind(dispatcher);
  dispatcher.dispatch = (action) =>
    action.type === 'INVITE_RESOLVE' || action.type === 'GUILD_TEMPLATE_RESOLVE'
      ? Promise.resolve()
      : dispatchAction(action);
  const { rh: createMessage } = req('432005');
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
  const message = createMessage(apiMessage);
  if (users.has(message.author.id)) message.author = users.get(message.author.id);
  const { $J: customContent } = req('88484');
  const parser = req('46054').A;
  if (!data.markdown)
    parser.parse =
      parser.parseEmbedTitle =
      parser.parseEmbedTitleWithoutLinks =
      parser.parseRichEmbedText =
        (text) => text;
  const content = data.markdown
    ? (customContent(message)?.content ??
      req('354777').Ay(message, {
        hideSimpleEmbedContent: true,
        allowList: true,
        allowHeading: true,
        allowLinks: true,
        previewLinkTarget: true,
        allowGameMentions: true,
      }).content)
    : message.content;
  const BaseMessage = req('491182').A;
  const MessageHeader = req('549587').Ay;
  const MessageContent = req('715628').A;
  const accessories = req('699352').A;
  const listItem = req('13673');
  const getAuthor = req('763754').Ay;
  const Gradients = req('404374').Ay;
  const ChatMessage = () => {
    const author = getAuthor(message);
    const messageProps = { message, channel, compact: false };
    return h(
      'li',
      { id: `chat-messages-${channel.id}-${message.id}`, className: listItem.Nt, 'aria-setsize': -1 },
      h(BaseMessage, {
        'aria-setsize': -1,
        'aria-roledescription': 'Message',
        compact: false,
        className: [listItem.iU, listItem.HJ, listItem._A].join(' '),
        zalgo: true,
        childrenHeader: h(MessageHeader, { ...messageProps, author, guildId: channel.guild_id }),
        childrenAccessories: accessories({
          channelMessageProps: messageProps,
          hasSpoilerEmbeds: false,
          hasBailedAst: false,
          isInteracting: false,
          isAutomodBlockedMessage: false,
        }),
        childrenMessageContent: MessageContent(messageProps, content),
        hasReply: false,
        hasThread: false,
        'aria-labelledby': req('860227').fF(message),
        'aria-describedby': req('860227').ZD(message),
        author,
      }),
    );
  };
  // The client mounts the premium gradients badges fill with once, at its root (outside the compared element).
  const gradients = document.createElement('div');
  document.body.appendChild(gradients);
  req('379800').createRoot(gradients).render(h(Gradients));
  return h('ol', { style: { listStyle: 'none', margin: 0, padding: 0 } }, h(ChatMessage));
};
