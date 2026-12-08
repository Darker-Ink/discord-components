// Renders the client's permission settings pieces with the fixture's data: its PermissionsForm (133551) for
// each section the client's spec builders (225419 with 290261's channel texts) list, the role page's search
// bar, list wrapper and "Clear permissions" button (859639), or the channel page's search bar and remove
// button (603280).
//   type        "role" or "overwrite"
//   options     community, creatorMonetization, verified, stageVideo, automod, channelType, everyone,
//               createPostsDisabled, sendMessagesDisabled, readMessageHistoryDisabled
//   permissions the role's bitfield; allow and deny for an overwrite
//   disabled    { FLAG_NAME: true | "reason" } (the client's permissionRender); locked disables every row
//   query       the search query; clear / clearDisabled / clearTooltip; removeName
// Our story (permissions-fixtures in the components collection) renders the same data with ours.
async (ref, data) => {
  await ref.boot([
    '133551',
    '225419',
    '290261',
    '683438',
    '140735',
    '866665',
    '123292',
    '43990',
    '743696',
    '263703',
    '60229',
    '792996',
  ]);
  const req = ref.req;
  const h = ref.React.createElement;
  const { intl, t } = req('792996');
  // Strings load on first use; the specs read them while they're built, so wait until they're in.
  for (let i = 0; i < 100 && intl.string(t.OLJAk3) === ''; i++) {
    await ref.loadTranslations();
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  const { xBc: Permissions, rbe: ChannelTypes } = req('652215');
  const builders = req('225419');
  const PermissionsForm = req('133551').A;
  const SearchBar = req('683438').I;
  const HiddenVisually = req('140735').A;
  const Tooltip = req('866665').m;
  const TextButton = req('123292').Q;
  const Button = req('43990').$;
  const EmptyState = req('743696').A;
  const role = {
    scroller: 'scroller_kyu-6S',
    search: 'searchContainer_kyu-6S',
    wrapper: 'permissionsWrapper_kyu-6S',
    clear: 'clearButtonWrapper_kyu-6S',
    form: 'permissionsForm_kyu-6S',
  };
  const channel = {
    form: 'permissionsForm_4T6RB7',
    remove: 'removeButtonContainer_4T6RB7',
    search: 'permissionSearch_4T6RB7',
  };
  const o = data.options ?? {};
  const community = o.community ?? true;
  const article = (id) => `https://support.discord.com/hc/en-us/articles/${id}`;
  const noop = () => {};

  let specs;
  if (data.type === 'overwrite') {
    const type = ChannelTypes[o.channelType ?? 'GUILD_TEXT'];
    const media = type === ChannelTypes.GUILD_MEDIA;
    const fakeChannel = { type, isMediaChannel: () => media };
    const p = req('290261').mW(fakeChannel, o.everyone ?? false, {
      createPostsDisabled: o.createPostsDisabled,
      sendMessagesDisabled: o.sendMessagesDisabled,
      readMessageHistoryDisabled: o.readMessageHistoryDisabled,
      enableHangoutWindow: false,
    });
    const automod = (key) => (o.automod ? intl.format(key, { setUpAutomod: noop }) : undefined);
    const s = builders;
    switch (type) {
      case ChannelTypes.GUILD_CATEGORY:
        specs = [
          s.mL(p, intl.string(t['AkPxc+'])),
          s.m6(p, intl.string(t.Ny49TN)),
          s.BK(p, intl.string(t.cKobO5), {
            showPrivateThreads: true,
            showCreateThreads: true,
            inSoundmojiExperiment: true,
          }),
          s.iG(p, intl.string(t['46Ra1b'])),
          s.Si(p, intl.string(t['rrh/W6'])),
          ...(community ? [s.qI(p, intl.string(t.yniauk))] : []),
          s.xd(p, intl.string(t.b8lplT)),
        ];
        break;
      case ChannelTypes.GUILD_VOICE:
        specs = [
          s.mL(p, intl.string(t.ouHggI), { showManageWebhooks: true }),
          s.m6(p, intl.string(t.Ny49TN)),
          s.iG(p, intl.string(t['46Ra1b'])),
          s.k6(p, intl.string(t.iqlsnD), { sectionDescription: automod(t['4Z9Fbb']), inSoundmojiExperiment: true }),
          s.xd(p, intl.string(t.b8lplT)),
          s.Si(p, intl.string(t['rrh/W6'])),
        ];
        break;
      case ChannelTypes.GUILD_STAGE_VOICE:
        specs = [
          s.mL(p, intl.string(t.ouHggI), { showManageWebhooks: false }),
          s.m6(p, intl.string(t.Ny49TN)),
          s.od(p, intl.string(t['46Ra1b']), o.stageVideo ?? true),
          s.qI(p, intl.string(t.yniauk)),
          s.xd(p, intl.string(t.b8lplT)),
          s.k6(p, intl.string(t.iqlsnD), { sectionDescription: automod(t['4Z9Fbb']), inSoundmojiExperiment: true }),
          s.Si(p, intl.string(t['rrh/W6']), { showActivities: false }),
        ];
        break;
      case ChannelTypes.GUILD_FORUM:
      case ChannelTypes.GUILD_MEDIA:
        specs = [
          s.mL(p, intl.string(t.ouHggI)),
          s.m6(p, intl.string(t.Ny49TN)),
          s.BK(p, media ? intl.string(t.aSjPgw) : intl.string(t.TS7Cnb), {
            showPrivateThreads: false,
            showCreateThreads: false,
            sectionDescription: automod(media ? t.YjJTtH : t['1MTnqY']),
            inSoundmojiExperiment: true,
          }),
          s.Si(p, intl.string(t['rrh/W6'])),
        ];
        break;
      default:
        specs = [
          s.mL(p, intl.string(t.ouHggI)),
          s.m6(p, intl.string(t.Ny49TN)),
          s.BK(p, intl.string(t.cKobO5), {
            showPrivateThreads: type !== ChannelTypes.GUILD_ANNOUNCEMENT,
            showCreateThreads: true,
            inSoundmojiExperiment: true,
          }),
          s.Si(p, intl.string(t['rrh/W6'])),
        ];
    }
  } else {
    specs = builders.LZ({
      PRIORITY_SPEAKER_DESCRIPTION: intl.format(t.j66HgY, { keybind: intl.string(t.DkSwJ2), onClick: noop }),
      SOUNDBOARD_DESCRIPTION: intl.format(t.fVE8y8, { helpCenterArticle: article('12612888127767') }),
      showStageChannelPermissions: community,
      showExperimental: true,
      showMembershipManualApprovalPermissions: true,
      showCreatorMonetizationAnalyticsPermission: o.creatorMonetization ?? false,
      inSoundmojiExperiment: true,
      enableHangoutWindow: false,
    });
  }
  const removed = new Set();
  if (!community && data.type !== 'overwrite') removed.add(Permissions.VIEW_GUILD_ANALYTICS);
  if (!o.verified) removed.add(Permissions.MANAGE_OFFICIAL_MESSAGES);
  specs = specs.map((spec) => ({ ...spec, permissions: spec.permissions.filter((p) => !removed.has(p.flag)) }));

  // The client's search (163826): titles and description text.
  const text = (node) =>
    ref.React.isValidElement(node)
      ? text(node.props.children)
      : Array.isArray(node)
        ? node.map(text).join('')
        : typeof node === 'string' || typeof node === 'number'
          ? String(node)
          : '';
  const query = data.query ?? '';
  const needle = query.trimStart().toLowerCase();
  const filtered = specs
    .map((spec) => ({
      ...spec,
      permissions: spec.permissions.filter(
        (p) =>
          p.title.toLowerCase().includes(needle) ||
          (typeof p.description === 'function' ? intl.formatToPlainString(p.description, {}) : text(p.description))
            .toLowerCase()
            .includes(needle),
      ),
    }))
    .filter((spec) => spec.permissions.length > 0);
  const count = filtered.reduce((n, spec) => n + spec.permissions.length, 0);

  const names = Object.keys(Permissions);
  const nameOf = (flag) => names.find((name) => Permissions[name] === flag);
  const permissionRender = (flag) => data.disabled?.[nameOf(flag)] ?? false;
  const search = (className) => [
    h(
      'div',
      { key: 'search', className },
      h(SearchBar, {
        query,
        onChange: noop,
        onClear: noop,
        placeholder: intl.string(t.OLJAk3),
        'aria-label': intl.string(t.OLJAk3),
      }),
    ),
    h(
      HiddenVisually,
      { key: 'status', 'aria-live': 'polite', role: 'status' },
      needle !== '' ? intl.formatToPlainString(t['I+eHql'], { count }) : '',
    ),
  ];

  let body;
  if (data.type === 'overwrite') {
    body = [
      ...search(channel.search),
      filtered.length === 0 ? h(EmptyState, { key: 'empty' }) : null,
      ...filtered.map((spec, i) =>
        h(PermissionsForm, {
          key: i,
          spec,
          allow: BigInt(data.allow ?? 0),
          deny: BigInt(data.deny ?? 0),
          onChange: noop,
          permissionRender,
          className: channel.form,
          locked: data.locked,
        }),
      ),
      data.removeName != null
        ? h(
            'div',
            { key: 'remove', className: channel.remove },
            h(Button, {
              variant: 'critical-secondary',
              text: intl.format(t.txPV7k, { name: data.removeName }),
              onClick: noop,
            }),
          )
        : null,
    ];
  } else {
    body = [
      ...search(role.search),
      filtered.length === 0
        ? h(EmptyState, { key: 'empty' })
        : h('div', { key: 'list', className: role.wrapper }, [
            data.clear
              ? h(
                  Tooltip,
                  { key: 'clear', text: data.clearTooltip ?? null, position: 'top' },
                  h(
                    'div',
                    { className: role.clear },
                    h(TextButton, {
                      variant: 'primary',
                      textVariant: 'body-sm/semibold',
                      onClick: noop,
                      disabled: !!(data.clearDisabled || data.locked),
                      text: intl.string(t['UYq7+O']),
                    }),
                  ),
                )
              : null,
            ...filtered.map((spec, i) =>
              h(PermissionsForm, {
                key: i,
                className: role.form,
                spec,
                permissions: BigInt(data.permissions ?? 0),
                locked: data.locked,
                onChange: noop,
                permissionRender,
              }),
            ),
          ]),
    ];
  }
  return h('div', { style: { width: data.width ?? 660 } }, body);
};
