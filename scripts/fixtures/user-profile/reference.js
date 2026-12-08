async (ref, data) => {
  // The client picks the popout by user: webhooks, apps and everyone else.
  const POPOUT = '395377';
  const BOT_POPOUT = '533391';
  const WEBHOOK_POPOUT = '634409';
  const MODAL = '276224';
  await ref.boot([
    POPOUT,
    BOT_POPOUT,
    WEBHOOK_POPOUT,
    MODAL,
    '73153',
    '287809',
    '46653',
    '851767',
    '619019',
    '290863',
    '696451',
    '317525',
    '71393',
    '994500',
    '986630',
    '590180',
    '711014',
  ]);
  const req = ref.req;
  // Empty tabs pick their text at random; `pick_first` makes both sides show the first one.
  if (data.pick_first) req('435558').sample = (items) => items?.[0];
  const h = ref.React.createElement;
  for (const store of ['851767', '290863', '696451', '317525', '71393', '994500', '590180']) req(store);
  const dispatcher = req('73153').h;
  const dispatch = (action) => dispatcher.dispatch(action);
  const Auth = req('46653').default;
  const me = data.current_user ?? {
    id: '100000000000000001',
    username: 'me',
    global_name: 'Me',
    avatar: null,
    discriminator: '0',
  };
  Auth.getId = () => me.id;
  const UserStore = req('287809').default;
  const User = req('619019').A;
  const users = new Map();
  const addUser = (apiUser) => {
    const user = new User(apiUser);
    if (apiUser.avatar_url != null) user.getAvatarURL = () => apiUser.avatar_url;
    users.set(apiUser.id, user);
    return user;
  };
  addUser(me);
  const user = addUser(data.user);
  // The client knows its friends: their rows read them from the user store.
  for (const friend of data.profile?.mutual_friends ?? []) addUser(friend);
  const getUser = UserStore.getUser.bind(UserStore);
  UserStore.getUser = (id) => users.get(id) ?? getUser(id);
  UserStore.getCurrentUser = () => users.get(me.id);
  const createGuild = (guild) =>
    dispatch({
      type: 'GUILD_CREATE',
      guild: {
        id: guild.id,
        dataMode: 'full',
        properties: {
          id: guild.id,
          name: guild.name,
          icon: guild.icon ?? null,
          owner_id: guild.owner_id ?? '100000000000000009',
          features: guild.features ?? [],
        },
        roles: { op: 'full_sync', items: guild.roles ?? [] },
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
  if (data.guild != null) createGuild(data.guild);
  // Other servers the viewer is in (mutual servers).
  for (const guild of data.guilds ?? []) createGuild(guild);
  // The guild list's order (the client lists mutual servers in it): the fixture's servers in order.
  if (data.guilds != null) {
    const sortedGuilds = req('711014').Ay;
    const ids = [data.guild?.id, ...data.guilds.map(({ id }) => id)].filter((id) => id != null);
    sortedGuilds.getFlattenedGuildIds = () => ids;
  }
  // Mutual friends' statuses: the profile store reads them when the profile arrives.
  const friendPresences = Object.entries(data.friend_presences ?? {});
  if (friendPresences.length > 0)
    dispatch({
      type: 'PRESENCE_UPDATES',
      updates: friendPresences.map(([id, presence]) => ({
        guildId: null,
        user: { id },
        status: presence.status,
        clientStatus: presence.client_status ?? {},
        activities: presence.activities ?? [],
      })),
    });
  if (data.presence != null) {
    dispatch({
      type: 'PRESENCE_UPDATES',
      // Presences are kept per server: the profile reads the one of the server it was opened in.
      updates: [null, data.guild?.id ?? null].map((guildId) => ({
        guildId,
        user: { id: data.user.id },
        status: data.presence.status,
        clientStatus: data.presence.client_status ?? {},
        activities: data.presence.activities ?? [],
      })),
    });
  }
  dispatch({
    type: 'USER_PROFILE_FETCH_SUCCESS',
    fetchStartedAt: Date.now(),
    guildId: data.guild?.id,
    userProfile: { user: data.user, connected_accounts: [], badges: [], ...data.profile },
  });
  if (data.guild != null && data.profile?.guild_member != null) {
    const member = data.profile.guild_member;
    dispatch({ type: 'GUILD_MEMBER_PROFILE_UPDATE', guildId: data.guild.id, guildMember: member });
    // The member list the client keeps for its servers (nicknames and roles outside profiles).
    dispatch({
      type: 'GUILD_MEMBER_ADD',
      guildId: data.guild.id,
      user: data.user,
      nick: member.nick ?? null,
      avatar: member.avatar ?? null,
      roles: member.roles ?? [],
      joinedAt: member.joined_at,
      flags: member.flags ?? 0,
      displayNameStyles: req('501803').mT(member.display_name_styles),
    });
  }
  if (data.profile_effect != null) {
    const Product = req('986630').A;
    const skuId = data.profile_effect.sku_id;
    dispatch({
      type: 'COLLECTIBLES_PRODUCT_FETCH_SUCCESS',
      skuId,
      product: Product.fromServer({
        sku_id: skuId,
        name: data.profile_effect.title ?? '',
        summary: '',
        type: 1,
        prices: {},
        items: [{ ...data.profile_effect, type: 1, id: skuId, sku_id: skuId }],
      }),
      endedAt: Date.now(),
    });
  }
  // The profile names its frame by SKU; the client fetches the product for its layers.
  if (data.profile_frame != null) {
    // Frames draw in the app's theme (the theme store), which the harness otherwise leaves on light.
    const classes = document.documentElement.classList;
    const appTheme = ['midnight', 'darker', 'dark', 'light'].find((theme) => classes.contains(`theme-${theme}`));
    Object.defineProperty(req('413599').A, 'theme', { get: () => appTheme, configurable: true });
    const Product = req('986630').A;
    const skuId = data.profile_frame.sku_id;
    dispatch({
      type: 'COLLECTIBLES_PRODUCT_FETCH_SUCCESS',
      skuId,
      product: Product.fromServer({
        sku_id: skuId,
        name: '',
        summary: '',
        type: 3,
        prices: {},
        items: [{ ...data.profile_frame, type: 3 }],
      }),
      endedAt: Date.now(),
    });
  }
  // Widgets read their games and apps from the client's stores, which fetch them separately.
  if (data.widget_games != null) {
    req('311043');
    dispatch({ type: 'GAME_FETCH_SUCCESS', gameIds: data.widget_games.map(({ id }) => id), games: data.widget_games });
  }
  const widgetApplications = Object.values(data.widget_applications ?? {});
  if (widgetApplications.length > 0) {
    for (const store of ['587895', '385113', '29496', '339580']) req(store);
    const applications = widgetApplications.map(({ application }) => application).filter((app) => app != null);
    dispatch({ type: 'APPLICATIONS_FETCH_SUCCESS', applications, isHydrated: true });
    for (const { config } of widgetApplications)
      if (config != null)
        dispatch({
          type: 'APPLICATION_WIDGET_CONFIG_FETCH_SUCCESS',
          applicationId: config.application_id,
          configs: [config],
          applications: [],
        });
    dispatch({
      type: 'USER_APPLICATION_IDENTITY_FETCH_USER_SUCCESS',
      userId: data.user.id,
      identities: widgetApplications.map(({ identity }) => identity).filter((identity) => identity != null),
    });
  }
  // The modal refetches the profile, which can't reach the API here: keep the store's profile as loaded.
  const dispatchAction = dispatcher.dispatch.bind(dispatcher);
  const FETCHES = new Set([
    'USER_PROFILE_FETCH_START',
    'USER_PROFILE_FETCH_FAILURE',
    'MUTUAL_FRIENDS_FETCH_START',
    'MUTUAL_FRIENDS_FETCH_FAILURE',
    'USER_APPLICATION_IDENTITY_FETCH_USER_START',
    'USER_APPLICATION_IDENTITY_FETCH_USER_FAILURE',
    'APPLICATION_WIDGET_CONFIG_FETCH_START',
    'APPLICATION_WIDGET_CONFIG_FETCH_FAILURE',
    'GAME_FETCH_FAILURE',
  ]);
  dispatcher.dispatch = (action) => (FETCHES.has(action.type) ? Promise.resolve() : dispatchAction(action));
  if (data.variant === 'badges') {
    // The server tag badge presets as the client's guild profile settings draw them (803484).
    await ref.boot(['803484']);
    const { J: Badge } = req('803484');
    const size = data.badge_size ?? 32;
    return h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: 16 } },
      (data.badge_colors ?? [null]).map((colors, row) =>
        h(
          'div',
          { key: row, style: { display: 'flex', flexWrap: 'wrap', gap: 8, width: 21 * (size + 8) } },
          Array.from({ length: 41 }, (_, badge) =>
            h(
              'div',
              { key: badge, style: { width: size, height: size, lineHeight: 0 } },
              h(Badge, {
                badge,
                width: size,
                height: size,
                primaryTintColor: colors?.primary,
                secondaryTintColor: colors?.secondary,
              }),
            ),
          ),
        ),
      ),
    );
  }
  if (data.variant === 'modal') {
    const Modal = req(MODAL).default;
    // The app's drag and drop context, which the Board tab's widgets need.
    await ref.boot(['353680']);
    const DndProvider = req('353680').W;
    return h(
      DndProvider,
      null,
      h(Modal, {
        user,
        currentUser: users.get(me.id),
        guildId: data.guild?.id,
        originGuildId: data.guild?.id,
        channelId: data.channel_id,
        transitionState: 1,
        onClose: () => {},
        initialTabSection: data.tab,
        ...data.props,
      }),
    );
  }
  const Popout = req(user.isNonUserBot() ? WEBHOOK_POPOUT : user.bot ? BOT_POPOUT : POPOUT).default;
  return h(Popout, {
    user,
    currentUser: users.get(me.id),
    guildId: data.guild?.id,
    channelId: data.channel_id,
    closePopout: () => {},
    ...data.props,
  });
};
