// Renders the chat's list pieces around messages with the client's modules: the divider (922529: dates and the
// "new" pill) and the channel welcomes, which 730276 builds (not exported) from the empty-channel pieces
// (314307: container, icon, heading, description), the client's Button (43990) and its strings. The fixture's
// `items` render in order inside an `ol` like the chat's:
//   { type: "divider", content?, isUnread?, isBeforeGroup? }
//   { type: "welcome", channel: { id, name, type, topic }, private?, edit?, add_members? }
//   { type: "thread-welcome", channel: { id, name, type }, started_by? }
// Topics render as raw text (the client's parseTopic is replaced). Our story (message-list-fixtures) renders
// the same items with ours.
async (ref, data) => {
  await ref.boot([
    '922529',
    '314307',
    '43990',
    '792996',
    '22231',
    '177953',
    '163328',
    '560529',
    '270171',
    '165648',
    '314040',
    '909833',
    '834730',
  ]);
  const h = ref.React.createElement;
  const req = ref.req;
  const Divider = req('922529').A;
  const empty = req('314307');
  const Button = req('43990').$;
  const { intl, t } = req('792996');
  const PencilIcon = req('22231').PencilIcon;
  const GroupIcon = req('177953').GroupIcon;
  const ThreadIcon = req('163328').ThreadIcon;
  const markup = req('165648');
  const buttonContainer = req('270171');
  const privateStyles = req('314040');
  const threadStyles = req('909833');
  const Text = req('834730').E;
  const PREFIXED = new Set([0, 5, 15, 16, 21]);
  const channelName = (channel, prefix) => (prefix && PREFIXED.has(channel.type) ? `#${channel.name}` : channel.name);
  const editButton = () =>
    h(Button, {
      size: 'sm',
      variant: 'secondary',
      text: intl.string(t['3gUsJb']),
      onClick: () => {},
      icon: PencilIcon,
    });
  const renderItem = (item, index) => {
    if (item.type === 'divider')
      return h(Divider, {
        key: index,
        isUnread: item.isUnread ?? false,
        isBeforeGroup: item.isBeforeGroup ?? false,
        children: item.content,
      });
    if (item.type === 'welcome') {
      const { channel } = item;
      const name = channelName(channel, true);
      const topicHook = () => channel.topic ?? null;
      if (item.private)
        return h(
          empty.Ay,
          { key: index, channelId: channel.id },
          h(empty.WK, { locked: true, channelType: channel.type }),
          h(empty.cr, null, intl.format(t.I3R7Vn, { channelName: name })),
          h(empty.j1, { className: markup.PT }, intl.format(t.QuwqjG, { channelName: name, topicHook })),
          item.edit || item.add_members
            ? h(
                'div',
                { className: privateStyles.$x },
                item.add_members
                  ? h(Button, {
                      size: 'sm',
                      variant: 'secondary',
                      text: intl.string(t.dMJ3Y6),
                      onClick: () => {},
                      icon: GroupIcon,
                    })
                  : null,
                item.edit ? editButton() : null,
              )
            : null,
        );
      return h(
        empty.Ay,
        { key: index, channelId: channel.id },
        h(empty.WK, { channelType: channel.type }),
        h(empty.cr, null, intl.format(t.I3R7Vn, { channelName: name })),
        h(empty.j1, { className: markup.PT }, intl.format(t.pYMVRT, { channelName: name, topicHook })),
        item.edit ? h('div', { className: buttonContainer.U }, editButton()) : null,
      );
    }
    if (item.type === 'thread-welcome') {
      const { channel } = item;
      return h(
        empty.Ay,
        { key: index, channelId: channel.id },
        h('div', { className: threadStyles.P0 }, h(ThreadIcon, { className: threadStyles.Kk })),
        h(empty.cr, null, channelName(channel, false)),
        item.started_by == null
          ? h('div', { style: { marginTop: -8 } })
          : h(
              ref.React.Fragment,
              null,
              h(
                Text,
                { variant: 'body-md/normal', color: 'text-default' },
                h(
                  'div',
                  { className: threadStyles.VA },
                  intl.format(t.imPXd5, { usernameHook: (_, key) => h('span', { key }, item.started_by) }),
                ),
              ),
              channel.type === 12
                ? h(Text, { variant: 'body-md/normal', color: 'text-default' }, intl.string(t['1awbZG']))
                : null,
            ),
      );
    }
    return null;
  };
  // Strings are read at render time, once the compare script has loaded the English translations.
  const List = () =>
    h('ol', { style: { listStyle: 'none', margin: 0, padding: 0, width: 640 } }, (data.items ?? []).map(renderItem));
  return h(List);
};
