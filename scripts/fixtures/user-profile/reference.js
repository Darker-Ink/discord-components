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
  ]);
  const req = ref.req;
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
  const getUser = UserStore.getUser.bind(UserStore);
  UserStore.getUser = (id) => users.get(id) ?? getUser(id);
  UserStore.getCurrentUser = () => users.get(me.id);
  if (data.guild != null) {
    dispatch({
      type: 'GUILD_CREATE',
      guild: {
        id: data.guild.id,
        dataMode: 'full',
        properties: {
          id: data.guild.id,
          name: data.guild.name,
          icon: data.guild.icon ?? null,
          owner_id: data.guild.owner_id ?? '100000000000000009',
          features: data.guild.features ?? [],
        },
        roles: { op: 'full_sync', items: data.guild.roles ?? [] },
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
  }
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
  // The modal refetches the profile, which can't reach the API here: keep the store's profile as loaded.
  const dispatchAction = dispatcher.dispatch.bind(dispatcher);
  const FETCHES = new Set([
    'USER_PROFILE_FETCH_START',
    'USER_PROFILE_FETCH_FAILURE',
    'MUTUAL_FRIENDS_FETCH_START',
    'MUTUAL_FRIENDS_FETCH_FAILURE',
  ]);
  dispatcher.dispatch = (action) => (FETCHES.has(action.type) ? Promise.resolve() : dispatchAction(action));
  if (data.variant === 'modal') {
    const Modal = req(MODAL).default;
    return h(Modal, {
      user,
      currentUser: users.get(me.id),
      guildId: data.guild?.id,
      originGuildId: data.guild?.id,
      channelId: data.channel_id,
      transitionState: 1,
      onClose: () => {},
      initialTabSection: data.tab,
      ...data.props,
    });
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
