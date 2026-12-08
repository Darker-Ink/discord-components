// Renders the chat's bars with the client's modules (383055): the new messages bar (GN), the jump to present
// bar (Ab, types in ks) and the messages error bar (Ez), inside the chat's messagesWrapper (33176) in a 640x200
// column, the way the chat (730276) places them. The fixture's `data`:
//   { bar: "new-messages", count, since: ISO date, estimated? }   the text is worded like 730276 does it
//   { bar: "jump-to-present", type?: 0 | 1, loading? }           loading renders it without onClick
//   { bar: "error", loading? }
// Our story (message-list-bars-fixtures) renders the same data with ours.
async (ref, data) => {
  await ref.boot(['383055', '33176', '792996', '5377']);
  const h = ref.React.createElement;
  const req = ref.req;
  const bars = req('383055');
  const wrapper = req('33176');
  const { intl, t } = req('792996');
  const { ro: isSameDay } = req('5377');
  const noop = () => {};
  const Bar = () => {
    if (data.bar === 'new-messages') {
      const timestamp = new Date(data.since).getTime();
      const sameDay = isSameDay(new Date(), new Date(timestamp));
      const key = data.estimated ? (sameDay ? 'wvtbbG' : 'tHqbtg') : sameDay ? 'BctFH/' : '3wXb9P';
      return h(bars.GN, {
        content: intl.format(t[key], { count: data.count, timestamp }),
        channelId: '1200000000000000000',
      });
    }
    if (data.bar === 'jump-to-present')
      return h(bars.Ab, { type: data.type ?? bars.ks.OLD_MESSAGES, onClick: data.loading ? undefined : noop });
    if (data.bar === 'error') return h(bars.Ez, { loading: data.loading ?? false, onClick: noop });
    return null;
  };
  const top = data.bar === 'new-messages';
  return h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', width: 640, height: 200 } },
    h('div', { className: `${wrapper.Og} group-spacing-16` }, top ? h(Bar) : null, top ? null : h(Bar)),
  );
};
