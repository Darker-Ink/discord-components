async (ref, data) => {
  // The server profile popout (lazy-loaded behind the server tag's popout) and the stores it reads.
  const POPOUT = '191565';
  await ref.boot([
    POPOUT,
    '73153',
    '837011',
    '9994',
    '46653',
    '287809',
    '619019',
    '696451',
    '71393',
    '299091',
    '486020',
    '413599',
    '212455',
    '404374',
  ]);
  const req = ref.req;
  const h = ref.React.createElement;
  for (const store of ['837011', '696451', '71393', '299091', '413599']) req(store);
  const dispatcher = req('73153').h;
  const dispatch = (action) => dispatcher.dispatch(action);
  // The badge colors follow the client's theme store; the harness only sets the root theme classes.
  const themeStore = req('413599').A;
  const root = document.documentElement.classList;
  const theme = ['light', 'midnight', 'darker'].find((t) => root.contains(`theme-${t}`)) ?? 'dark';
  Object.defineProperty(themeStore, 'theme', { get: () => theme, configurable: true });
  const Auth = req('46653').default;
  const me = data.current_user ?? {
    id: '100000000000000001',
    username: 'me',
    global_name: 'Me',
    avatar: null,
    discriminator: '0',
  };
  Auth.getId = () => me.id;
  const User = req('619019').A;
  const UserStore = req('287809').default;
  const meRecord = new User(me);
  const getUser = UserStore.getUser.bind(UserStore);
  UserStore.getUser = (id) => (id === me.id ? meRecord : getUser(id));
  UserStore.getCurrentUser = () => meRecord;
  // Images come from the fixture instead of the CDN.
  const urls = req('486020').Ay;
  const assets = data.asset_urls ?? {};
  const getGuildIconURL = urls.getGuildIconURL;
  urls.getGuildIconURL = (options) => (options.icon != null ? (assets.icon ?? null) : getGuildIconURL(options));
  urls.getGuildDiscoverySplashURL = () => assets.banner ?? null;
  urls.getGameAssetURL = ({ id }) => assets.games?.[id] ?? null;
  const profileId = data.profile?.id ?? '1100000000000000000';
  if (data.guild != null || data.viewer?.isMember) {
    const guild = data.guild ?? { id: profileId, name: data.profile?.name ?? '', features: [] };
    dispatch({
      type: 'GUILD_CREATE',
      guild: {
        id: guild.id,
        dataMode: 'full',
        properties: {
          id: guild.id,
          name: guild.name,
          icon: null,
          owner_id: '100000000000000009',
          features: guild.features ?? [],
        },
        roles: {
          op: 'full_sync',
          items: [
            {
              id: guild.id,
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
  }
  if (data.viewer?.isMember)
    dispatch({
      type: 'GUILD_MEMBER_ADD',
      guildId: profileId,
      user: me,
      nick: null,
      avatar: null,
      roles: [],
      joinedAt: '2021-05-01T00:00:00.000Z',
      flags: 0,
    });
  if (data.viewer?.inviteKey != null) {
    const invites = req('299091').A;
    invites.getInviteKeyForGuildId = (id) => (id === profileId ? data.viewer.inviteKey : null);
    invites.getInvite = () => ({ state: 'RESOLVED', flags: data.viewer.isBypassInvite ? 1 << 3 : 0, roles: null });
  }
  if (data.viewer?.hasJoinRequest) req('212455').A.computeGuildIds = () => [profileId];
  if (data.profile != null)
    dispatch({ type: 'GUILD_PROFILE_FETCH_SUCCESS', guildId: profileId, profile: req('9994').wr(data.profile) });
  else if (data.loading) dispatch({ type: 'GUILD_PROFILE_FETCH', guildId: profileId });
  else dispatch({ type: 'GUILD_PROFILE_FETCH_FAILURE', guildId: profileId, error: data.error ?? { code: 0 } });
  // The popout refetches a profile it doesn't have, which can't reach the API here.
  const dispatchAction = dispatcher.dispatch.bind(dispatcher);
  const FETCHES = new Set(['GUILD_PROFILE_FETCH', 'GUILD_PROFILE_FETCH_SUCCESS', 'GUILD_PROFILE_FETCH_FAILURE']);
  dispatcher.dispatch = (action) => (FETCHES.has(action.type) ? Promise.resolve() : dispatchAction(action));
  if (data.tag != null) {
    // A server tag (the user's primary guild) that opens the popout, as message headers and profiles show it.
    await ref.boot(['534400']);
    const { Ay: UserGuildTag } = req('534400');
    const primaryGuild = {
      identityGuildId: data.tag.identity_guild_id,
      identityEnabled: data.tag.identity_enabled,
      tag: data.tag.tag,
      badge: data.tag.badge,
    };
    return h(
      'div',
      { style: { height: 600 } },
      h(req('404374').Ay),
      h(UserGuildTag, { primaryGuild, userId: '300000000000000001', textVariant: 'body-xs/normal' }),
    );
  }
  const Popout = req(POPOUT).default;
  // The client mounts the premium gradients badges fill with once, at its root.
  const Gradients = req('404374').Ay;
  return h(
    ref.React.Fragment,
    null,
    h(Gradients),
    h(Popout, { guildId: profileId, name: data.name, onClose: () => {} }),
  );
};
