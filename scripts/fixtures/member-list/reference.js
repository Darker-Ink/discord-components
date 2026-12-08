// Renders the client's member list and role pieces with the fixture's data:
//   component   "MemberListItem" (110574), "MembersGroup" (282006), "RolePill" (166005), "RoleDot"/"RoleCircle"
//               (545442), "NameWithRole" (463930), "RoleRow" or "EveryoneRoleRow" (the server settings' role list)
//   user, member, presence, current_user
//               API payloads, put in the client's stores (users, guild members, presences)
//   guild       { id, name, features, roles } created with GUILD_CREATE
//   user.collectibles.nameplate / member.collectibles.nameplate
//               the row's nameplate (its images come from the fixture's `routes`)
//   user.display_name_styles / member.display_name_styles
//               the name's font, effect and colors (without a guild the row is a DM list's)
//   role        the role a role piece renders (by id from the guild's roles, or a payload)
//   props       extra props for the client's component (selected, isOwner, memberCount…)
//   rows        [fixture-like entries] rendered one under another (several members in one fixture)
// Our story (member-list-fixture) renders the same data with ours.
async (ref, data) => {
  const ROLE_SETTINGS = '859639';
  // The role list's rows aren't exported: expose them from the module before it boots.
  if (data.rows?.some((row) => /RoleRow$/.test(row.component)) || /RoleRow$/.test(data.component ?? '')) {
    const source = await fetch(`/closure.js?ids=${ROLE_SETTINGS}`).then((response) => response.text());
    const patched = source.replace(
      /n\.d\(t,\{Ay:\(\)=>bR,SB:\(\)=>by\}\)/,
      'n.d(t,{Ay:()=>bR,SB:()=>by,__RoleRow:()=>Ey,__EveryoneRoleRow:()=>EE})',
    );
    if (patched === source) throw new Error('role settings exports not found');
    (0, eval)(patched);
  }
  await ref.boot([
    '110574',
    '282006',
    '166005',
    '545442',
    '463930',
    '73153',
    '287809',
    '46653',
    '619019',
    '696451',
    '290863',
    '317525',
    '71393',
    '994500',
    '775602',
    '690521',
    '780898',
    '501803',
    ...(data.rows?.some((row) => /RoleRow$/.test(row.component)) || /RoleRow$/.test(data.component ?? '')
      ? [ROLE_SETTINGS, '353680']
      : []),
  ]);
  const req = ref.req;
  const React = ref.React;
  const h = React.createElement;
  const dispatcher = req('73153').h;
  const dispatch = (action) => dispatcher.dispatch(action);
  const Auth = req('46653').default;
  const UserStore = req('287809').default;
  const User = req('619019').A;
  const GuildMemberStore = req('696451').Ay;
  const PresenceStore = req('290863').A;
  const GuildRoleStore = req('317525').A;
  const GuildStore = req('71393').A;
  const AccessibilityStore = req('775602').Ay;
  // Emoji images: fixtures map unicode emojis to URLs (the same on both sides).
  const emojiUrls = data.emoji_urls ?? {};
  const unicodeEmoji = req('690521').Ay;
  const getUnicodeURL = unicodeEmoji.getURL.bind(unicodeEmoji);
  unicodeEmoji.getURL = (name) => (name in emojiUrls ? emojiUrls[name] : getUnicodeURL(name));
  const users = new Map();
  const addUser = (apiUser) => {
    const user = new User(apiUser);
    if (apiUser.avatar_url != null) user.getAvatarURL = () => apiUser.avatar_url;
    users.set(apiUser.id, user);
    return user;
  };
  const me = addUser(
    data.current_user ?? {
      id: '100000000000000001',
      username: 'me',
      global_name: 'Me',
      avatar: null,
      discriminator: '0',
    },
  );
  Auth.getId = () => me.id;
  const getUser = UserStore.getUser.bind(UserStore);
  UserStore.getUser = (id) => users.get(id) ?? getUser(id);
  UserStore.getCurrentUser = () => me;
  if (data.role_style != null) Object.defineProperty(AccessibilityStore, 'roleStyle', { get: () => data.role_style });
  const guild = data.guild;
  if (guild != null)
    dispatch({
      type: 'GUILD_CREATE',
      guild: {
        id: guild.id,
        dataMode: 'full',
        properties: {
          id: guild.id,
          name: guild.name ?? 'Server',
          icon: null,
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

  // The client reads the browser from platform.js's global to pick a nameplate's video or animated image.
  window.platform ??= { name: 'Chrome' };
  // The client's nameplate record (what its member list reads from the member and user stores).
  const toNameplate = (nameplate) =>
    nameplate == null
      ? undefined
      : req('780898').WK({
          skuId: nameplate.sku_id,
          asset: nameplate.asset,
          label: nameplate.label,
          palette: nameplate.palette,
        });

  const memberListItem = (entry) => {
    const Item = req('110574').A;
    if (entry.user == null) return h(Item, { user: null });
    // The user record takes over the payload's collectibles, so read the nameplate first.
    const nameplate = toNameplate(entry.member?.collectibles?.nameplate ?? entry.user.collectibles?.nameplate);
    const user = addUser(entry.user);
    if (guild != null && entry.member != null)
      dispatch({
        type: 'GUILD_MEMBER_ADD',
        guildId: guild.id,
        user: entry.user,
        nick: entry.member.nick ?? null,
        avatar: entry.member.avatar ?? null,
        roles: entry.member.roles ?? [],
        joinedAt: entry.member.joined_at ?? '2020-01-01T00:00:00.000Z',
        premiumSince: entry.member.premium_since ?? null,
        flags: 0,
        displayNameStyles: req('501803').mT(entry.member.display_name_styles),
      });
    if (entry.presence != null)
      dispatch({
        type: 'PRESENCE_UPDATES',
        updates: [null, guild?.id ?? null].map((guildId) => ({
          guildId,
          user: { id: entry.user.id },
          status: entry.presence.status,
          clientStatus: entry.presence.client_status ?? {},
          activities: entry.presence.activities ?? [],
        })),
      });
    const member = guild != null ? GuildMemberStore.getMember(guild.id, user.id) : null;
    const colorRole = member?.colorRoleId != null ? GuildRoleStore.getRole(guild.id, member.colorRoleId) : null;
    return h(Item, {
      user,
      currentUser: me,
      nick: member?.nick,
      colorString: member?.colorString,
      colorStrings: member?.colorStrings,
      colorRoleName: colorRole?.name,
      status: entry.presence != null ? PresenceStore.getStatus(user.id) : 'offline',
      activities: entry.presence != null ? PresenceStore.getActivities(user.id) : [],
      isMobile: entry.presence != null ? PresenceStore.isMobileOnline(user.id) : false,
      guildId: guild?.id,
      premiumSince: member?.premiumSince != null ? new Date(member.premiumSince) : null,
      nameplate,
      ...entry.props,
    });
  };

  const getRole = (entry) => {
    const id = typeof entry.role === 'string' ? entry.role : entry.role?.id;
    return GuildRoleStore.getRole(guild.id, id);
  };

  const render = (entry) => {
    switch (entry.component) {
      case 'MemberListItem':
        return memberListItem(entry);
      case 'MembersGroup':
        return h(req('282006').Y, { guildId: guild?.id, className: 'membersGroup_86es0b', ...entry.props });
      case 'RolePill':
        return h(req('166005').g1, { role: getRole(entry), guildId: guild.id, ...entry.props });
      case 'RoleDot':
        return h(req('545442').W, entry.props);
      case 'RoleCircle':
        return h(req('545442').R, entry.props);
      case 'NameWithRole':
        return h(req('463930').g, entry.props);
      case 'RoleRow': {
        const role = getRole(entry);
        const record = GuildStore.getGuild(guild.id);
        const noop = () => {};
        return h(req(ROLE_SETTINGS).__RoleRow, {
          role,
          guild: record,
          roles: GuildRoleStore.getSortedRoles(guild.id),
          highestRole: null,
          currentPosition: entry.position ?? 0,
          memberCount: 0,
          onDragStart: noop,
          onDragReset: noop,
          onDragComplete: noop,
          disableHover: false,
          disableDrag: false,
          setEditRoleId: noop,
          setSelectedSection: noop,
          setRoleNameFocusRoleId: noop,
          ...entry.props,
        });
      }
      case 'EveryoneRoleRow':
        return h(req(ROLE_SETTINGS).__EveryoneRoleRow, { role: getRole(entry), onClick: () => {} });
      default:
        throw new Error(`unknown component ${entry.component}`);
    }
  };

  const entries = data.rows ?? [data];
  let content = h(
    'div',
    { style: data.wrapper ?? { width: 264, '--custom-member-list-width': '264px' } },
    entries.map((entry, index) => h(React.Fragment, { key: index }, render(entry))),
  );
  if (entries.some((entry) => entry.component === 'RoleRow')) {
    // The role list's rows are drag sources and drop targets (the client's DnD provider).
    content = h(req('353680').W, null, content);
  }
  return content;
};
