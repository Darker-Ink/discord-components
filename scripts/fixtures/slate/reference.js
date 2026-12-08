// Renders Discord's chat input (ChannelTextAreaContainer, module 255397 Ay, 989161 in older builds) the way the channel chat does: it
// keeps the text and rich value in state (as the draft store would) and passes them back in. Stores the
// gateway would fill are patched from the fixture: users (287809), roles (317525), channels (734057), the
// server (71393), custom emoji (121681), permissions (576705, everything allowed), and emoji image URLs.
async (ref, data) => {
  // Build 688118 moved the container into 255397; older builds have it in 989161.
  await window.__ref.loadClosure(['255397']);
  const containerId = window.__ref.modules['255397'] != null ? '255397' : '989161';
  await ref.boot([
    containerId,
    '316576',
    '355622',
    '95701',
    '734057',
    '287809',
    '619019',
    '317525',
    '71393',
    '576705',
    '486020',
    '690521',
    '121681',
    '696451',
    '808728',
    '857071',
    '664929',
    '742287',
    '866665',
  ]);
  const h = ref.React.createElement;
  const req = ref.req;
  const { createChannelRecord } = req('95701');
  const channel = createChannelRecord(
    data.channel ?? {
      id: data.channel_id ?? '1200000000000000000',
      type: 0,
      guild_id: data.guild_id ?? '1100000000000000000',
      name: 'general',
    },
  );
  const ChannelStore = req('734057').A;
  const channels = new Map([[channel.id, channel]]);
  for (const c of data.channels ?? [])
    if (!channels.has(c.id)) channels.set(c.id, createChannelRecord({ guild_id: data.guild_id, ...c }));
  const getChannel = ChannelStore.getChannel.bind(ChannelStore);
  ChannelStore.getChannel = (id) => channels.get(id) ?? getChannel(id);
  ChannelStore.getBasicChannel = ChannelStore.getChannel;
  const UserStore = req('287809').default;
  const User = req('619019').A;
  const users = new Map();
  for (const apiUser of data.users ?? []) {
    const user = new User(apiUser);
    if (apiUser.avatar_url != null) user.getAvatarURL = () => apiUser.avatar_url;
    users.set(apiUser.id, user);
  }
  const getUser = UserStore.getUser.bind(UserStore);
  UserStore.getUser = (id) => users.get(id) ?? getUser(id);
  const getUsers = UserStore.getUsers.bind(UserStore);
  UserStore.getUsers = () => ({ ...getUsers(), ...Object.fromEntries(users) });
  const RoleStore = req('317525').A;
  const roles = (data.roles ?? []).map((role) => ({
    ...role,
    colorString: role.color ? '#' + role.color.toString(16).padStart(6, '0') : null,
    colorStrings: role.color
      ? { primaryColor: '#' + role.color.toString(16).padStart(6, '0'), secondaryColor: null, tertiaryColor: null }
      : null,
    permissions: 0n,
    mentionable: true,
  }));
  RoleStore.getRole = (guildId, id) => roles.find((role) => role.id === id);
  const everyoneRole = { id: data.guild_id, name: '@everyone', color: 0, position: 0, permissions: -1n };
  RoleStore.getEveryoneRole = () => everyoneRole;
  RoleStore.getSortedRoles = () => [...roles].sort((a, b) => (b.position ?? 0) - (a.position ?? 0));
  RoleStore.getRolesSnapshot = () => Object.fromEntries(roles.map((role) => [role.id, role]));
  // The server, its members (typed `@username`) and its channels by name (typed `#channel`).
  const GuildStore = req('71393').A;
  const guild = (data.guilds ?? []).find((g) => g.id === data.guild_id);
  if (guild != null) {
    const getGuild = GuildStore.getGuild.bind(GuildStore);
    const record = { ...guild, features: new Set(guild.features ?? []), getIconURL: () => null };
    GuildStore.getGuild = (id) => (id === guild.id ? record : getGuild(id));
  }
  const GuildMemberStore = req('696451').Ay;
  const getMembers = GuildMemberStore.getMembers.bind(GuildMemberStore);
  // Members who joined (the mention search skips pending members and those without a join date).
  GuildMemberStore.getMembers = (guildId) =>
    guildId === data.guild_id
      ? [...users.keys()].map((userId) => ({ userId, guildId, joinedAt: '2020-01-01T00:00:00.000Z', isPending: false }))
      : getMembers(guildId);
  const GuildChannelStore = req('808728').A;
  const getDisambiguations = GuildChannelStore.getTextChannelNameDisambiguations.bind(GuildChannelStore);
  GuildChannelStore.getTextChannelNameDisambiguations = (guildId) =>
    guildId === data.guild_id
      ? Object.fromEntries(
          [...channels.values()]
            .filter((c) => c.type === 0 || c.type === 5)
            .map((c) => [c.id, { id: c.id, name: c.name }]),
        )
      : getDisambiguations(guildId);
  // The `#` search reads the server's selectable (text) and vocal channels.
  const getGuildChannels = GuildChannelStore.getChannels.bind(GuildChannelStore);
  GuildChannelStore.getChannels = (guildId) => {
    if (guildId !== data.guild_id) return getGuildChannels(guildId);
    const entries = [...channels.values()].map((c) => ({ channel: c, comparator: c.position ?? 0 }));
    return {
      id: guildId,
      SELECTABLE: entries.filter(({ channel: c }) => c.type !== 2 && c.type !== 4 && c.type !== 13),
      VOCAL: entries.filter(({ channel: c }) => c.type === 2 || c.type === 13),
      4: entries.filter(({ channel: c }) => c.type === 4),
      count: entries.length,
    };
  };
  // A member of the server (not previewing it).
  req('857071').A.isLurking = () => false;
  const PermissionStore = req('576705').A;
  PermissionStore.can = () => true;
  PermissionStore.computePermissions = () => -1n;
  const emojiUrls = data.emoji_urls ?? {};
  const emojiUtils = req('486020').Ay;
  const getEmojiURL = emojiUtils.getEmojiURL;
  emojiUtils.getEmojiURL = (options) => emojiUrls[options.id] ?? getEmojiURL(options);
  const unicodeEmoji = req('690521').Ay;
  const getUnicodeURL = unicodeEmoji.getURL.bind(unicodeEmoji);
  unicodeEmoji.getURL = (name) => (name in emojiUrls ? emojiUrls[name] : getUnicodeURL(name));
  // Custom emoji the server has, for typed `:name:` and the emoji autocomplete.
  const EmojiStore = req('121681').Ay;
  const customEmoji = new Map(
    (data.emojis ?? []).map((emoji) => [
      emoji.name,
      {
        id: emoji.id,
        name: emoji.name,
        allNamesString: `:${emoji.name}:`,
        animated: emoji.animated ?? false,
        require_colons: emoji.require_colons ?? true,
        available: true,
        managed: false,
        guildId: data.guild_id,
        type: 1,
      },
    ]),
  );
  const getContext = EmojiStore.getDisambiguatedEmojiContext.bind(EmojiStore);
  EmojiStore.getDisambiguatedEmojiContext = (guildId) => {
    const context = getContext(guildId);
    return new Proxy(context, {
      get: (target, key) =>
        key === 'getCustomEmoji'
          ? () => customEmoji
          : key === 'getById'
            ? (id) => [...customEmoji.values()].find((emoji) => emoji.id === id) ?? target.getById(id)
            : typeof target[key] === 'function'
              ? target[key].bind(target)
              : target[key],
    });
  };
  // Slash commands: the server's command index as the gateway would send it, without the client's built-in
  // commands (this input has none), with the applications' icons from the fixture.
  if (data.application_commands != null) {
    await window.__ref.loadClosure(['264322', '12115', '73153']);
    const builtIns = window.__ref.modules['12115'];
    if (req.c['12115'] == null)
      window.__ref.modules['12115'] = (module, exports, require) =>
        builtIns(
          module,
          exports,
          new Proxy(require, {
            get: (target, key) =>
              key === 'd'
                ? (target, definitions) => require.d(target, { ...definitions, Ez: () => () => [] })
                : require[key],
          }),
        );
    const getCurrentUser = UserStore.getCurrentUser.bind(UserStore);
    const self = new User({ id: '1000000000000000099', username: 'me', discriminator: '0', avatar: null });
    UserStore.getCurrentUser = () => getCurrentUser() ?? self;
    req('12115').Ez = () => [];
    const getApplicationIconURL = emojiUtils.getApplicationIconURL;
    emojiUtils.getApplicationIconURL = (options) =>
      data.application_icon_urls?.[options.id] ?? getApplicationIconURL(options);
    // The index store only takes a response for an index it asked for, and refetches an index it doesn't have.
    const IndexStore = req('264322').Ay;
    IndexStore.indices[data.guild_id] = { serverVersion: '1', fetchState: { fetching: false } };
    const userState = { serverVersion: '1', result: { sections: {}, version: '1' }, fetchState: { fetching: false } };
    IndexStore.getUserState = () => userState;
    req('73153').h.dispatch({
      type: 'APPLICATION_COMMAND_INDEX_FETCH_SUCCESS',
      target: { type: 'guild', guildId: data.guild_id },
      index: {
        applications: (data.applications ?? []).map((application) => ({
          ...application,
          bot: application.bot != null ? new User({ discriminator: '0', ...application.bot }) : undefined,
        })),
        application_commands: data.application_commands,
        version: '1',
      },
    });
  }
  const ChannelTextAreaContainer = req(containerId).Ay;
  const AttachButton = req('316576').A;
  const types = req('355622').oU;
  const { x7: toRichValue } = req('408018');
  const type = types[data.type ?? 'NORMAL'];
  const Chat = () => {
    const [state, setState] = ref.React.useState(() => ({
      textValue: data.value ?? '',
      richValue: toRichValue(data.value ?? ''),
    }));
    window.__slateValue = state.textValue;
    return h(ChannelTextAreaContainer, {
      textValue: state.textValue,
      richValue: state.richValue,
      channel,
      type,
      focused: true,
      placeholder: data.placeholder ?? 'Message #general',
      accessibilityLabel: data.placeholder ?? 'Message #general',
      disabled: data.disabled ?? false,
      onChange: (_event, textValue, richValue) => setState({ textValue, richValue }),
      // The channel chat clears its draft state after sending.
      onSubmit: () => {
        setState({ textValue: '', richValue: toRichValue('') });
        return Promise.resolve({ shouldClear: true, shouldRefocus: true });
      },
      maxCharacterCount: data.maxCharacterCount,
      // The channel chat's "+" button (5206 renderAttachButton); the edit input has none, and it is left out
      // without permission to send.
      // The channel chat's command icon in place of the "+" button (5206 renderApplicationCommandIcon).
      renderApplicationCommandIcon: (command, section, className) => {
        const Icon = section != null ? req('664929').Rg(section) : null;
        const iconStyles = req('742287');
        return h(
          'div',
          { className: [className, iconStyles.i].join(' ') },
          h(
            'div',
            { className: iconStyles.K },
            Icon != null
              ? h(
                  req('866665').m,
                  { __unsupportedReactNodeAsText: section?.name ?? '', position: 'top' },
                  h(Icon, { channel, section, width: 24, height: 24 }),
                )
              : null,
          ),
        );
      },
      renderAttachButton: (canOnlyUseTextCommands, className) =>
        type !== types.NORMAL || data.disabled
          ? null
          : h(AttachButton, {
              className,
              channel,
              draftType: 0,
              editorTextContent: state.textValue,
              setValue: () => {},
              canOnlyUseTextCommands,
              chatInputType: type,
            }),
    });
  };
  return h('div', { style: { width: '100%', maxWidth: 640, paddingTop: data.offsetTop } }, h(Chat));
};
