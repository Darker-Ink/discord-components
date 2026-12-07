// Renders Discord's emoji picker (module 577383) the way a popout shows it. Stores the gateway would fill are
// patched from the fixture: the signed-in user (287809, with Nitro so every server's emoji is usable), servers
// (71393) in the server list's order (711014), each server's custom emoji and the frequently used ones (121681),
// the skin tone (7584) and emoji image URLs (486020, 690521). The sprite sheets the grid draws unicode emoji from
// are swapped for the Twemoji sheets of emoji-sprites, and the emoji's sprite indexes (13474) for their tiles on
// those sheets, so both sides draw the same artwork.
async (ref, data) => {
  await ref.boot([
    '577383',
    '307731',
    '287809',
    '619019',
    '71393',
    '711014',
    '121681',
    '7584',
    '486020',
    '690521',
    '13474',
  ]);
  const h = ref.React.createElement;
  const req = ref.req;
  for (const emoji of req('13474').emojis) {
    const index = data.sprite_indexes?.[emoji.surrogates];
    if (index != null) emoji.spriteIndex = index;
  }
  const UserStore = req('287809').default;
  const User = req('619019').A;
  const me = new User({ id: '1000000000000000001', username: 'wumpus', discriminator: '0', premium_type: 2 });
  me.premiumType = 2;
  UserStore.getCurrentUser = () => me;
  const GuildStore = req('71393').A;
  const guilds = new Map(
    (data.guilds ?? []).map((guild) => [
      guild.id,
      {
        ...guild,
        features: new Set(guild.features ?? []),
        getIconURL: () => guild.icon_url ?? null,
        getIconSource: () => (guild.icon_url != null ? { uri: guild.icon_url } : null),
        acronym: guild.name
          .replace(/'s /g, ' ')
          .replace(/\w+/g, (word) => word[0])
          .replace(/\s/g, ''),
      },
    ]),
  );
  const getGuild = GuildStore.getGuild.bind(GuildStore);
  GuildStore.getGuild = (id) => guilds.get(id) ?? getGuild(id);
  req('711014').Ay.getFlattenedGuildIds = () => [...guilds.keys()];
  const emojiUrls = data.emoji_urls ?? {};
  const emojiUtils = req('486020').Ay;
  const getEmojiURL = emojiUtils.getEmojiURL;
  emojiUtils.getEmojiURL = (options) => emojiUrls[options.id] ?? getEmojiURL(options);
  const unicodeEmoji = req('690521').Ay;
  const getUnicodeURL = unicodeEmoji.getURL.bind(unicodeEmoji);
  unicodeEmoji.getURL = (name) => (name in emojiUrls ? emojiUrls[name] : getUnicodeURL(name));
  const unicode = req('7584').Ay;
  unicode.setDefaultDiversitySurrogate(data.diversity_surrogate ?? '');
  // Sprite sheets by tone code point ('' is the sheet without a tone) and the sheet of emoji without skin tones.
  const sheets = data.sprite_sheets ?? {};
  for (const id of ['12303', '145519']) {
    const context = req(id);
    for (const key of context.keys()) {
      const match = key.match(/^\.\/spritesheet-(emoji|[0-9a-f]*)-\d+\.png\.js$/);
      const url = match != null ? sheets[match[1]] : null;
      if (url == null) continue;
      // The sheet modules' exports are read-only; replace the cached module's exports instead.
      const id = context.resolve(key);
      req(id);
      req.c[id].exports = { default: url };
    }
  }
  const EmojiStore = req('121681').Ay;
  const customByGuild = new Map();
  const customById = new Map();
  for (const guild of data.guilds ?? []) {
    const emojis = (guild.emojis ?? []).map((emoji) => ({
      id: emoji.id,
      name: emoji.name,
      allNamesString: `:${emoji.name}:`,
      animated: emoji.animated ?? false,
      require_colons: true,
      available: true,
      managed: false,
      roles: [],
      guildId: guild.id,
      type: 1,
    }));
    customByGuild.set(guild.id, emojis);
    for (const emoji of emojis) customById.set(emoji.id, emoji);
  }
  const resolve = (emoji) =>
    emoji.id != null ? customById.get(emoji.id) : unicode.getByName(unicode.convertSurrogateToName(emoji.name, false));
  const frequent = (data.frequently_used ?? []).map(resolve).filter((emoji) => emoji != null);
  // The client made records of some emoji (its default frequently used ones) before the indexes were swapped.
  const fixRecord = (record) => {
    const index = data.sprite_indexes?.[record.surrogates];
    if (index != null && record.index != null) record.index = index;
    for (const child of Object.values(record.diversityChildren ?? {})) fixRecord(child);
  };
  for (const category of unicode.getCategories()) unicode.getByCategory(category).forEach(fixRecord);
  frequent.filter((emoji) => emoji.id == null).forEach(fixRecord);
  const allCustom = [...customById.values()];
  const getContext = EmojiStore.getDisambiguatedEmojiContext.bind(EmojiStore);
  EmojiStore.getDisambiguatedEmojiContext = (guildId) => {
    const context = getContext(guildId);
    return new Proxy(context, {
      get: (target, key) => {
        if (key === 'getGroupedCustomEmoji') return () => customByGuild;
        if (key === 'getCustomEmoji') return () => new Map(allCustom.map((emoji) => [emoji.name, emoji]));
        if (key === 'getById') return (id) => customById.get(id) ?? target.getById(id);
        if (key === 'getFrequentlyUsedEmojisWithoutFetchingLatest') return () => frequent;
        if (key === 'getFrequentlyUsedReactionEmojisWithoutFetchingLatest') return () => frequent;
        const value = target[key];
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
  };
  // The hint to favorite emoji (a tooltip on the hovered emoji) shows until dismissed; the picker has no favorites.
  await ref.boot(['891540']);
  const HotspotStore = req('891540').A;
  HotspotStore.hasHotspot = () => false;
  // Search goes through the store's own emoji context, which doesn't have the fixture's custom emoji.
  const search = EmojiStore.searchWithoutFetchingLatest.bind(EmojiStore);
  EmojiStore.searchWithoutFetchingLatest = (options) => {
    const result = search(options);
    const query = options.query.toLowerCase().replaceAll(/[ _]/g, '');
    const custom = allCustom.filter((emoji) => emoji.name.replaceAll('_', '').toLowerCase().includes(query));
    if (custom.length === 0) return result;
    const unlocked = [...result.unlocked, ...custom];
    return {
      ...result,
      unlocked: EmojiStore.getSearchResultsOrder(unlocked, options.query, options.count ?? 0, options.intention),
    };
  };
  const Picker = req('577383').default;
  const { EmojiIntention } = req('307731');
  window.__selected = null;
  return h(
    'div',
    { style: { width: 'fit-content' } },
    h(Picker, {
      pickerIntention: EmojiIntention[data.picker_intention ?? 'CHAT'],
      guildId: data.guild_id ?? null,
      showAddEmojiButton: false,
      closePopout: () => {},
      onSelectEmoji: ({ emoji, willClose }) => {
        window.__selected = {
          id: emoji?.id ?? null,
          name: emoji?.id != null ? (emoji.originalName ?? emoji.name) : emoji?.optionallyDiverseSequence,
          willClose,
        };
      },
    }),
  );
};
