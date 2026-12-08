import type { APIResolvedChannel, APIResolvedGuild, APIResolvedRole, APIResolvedUser } from '@discord-mana/messages';
import type {
  APIApplicationCommand,
  APIApplicationCommandApplication,
  APIApplicationCommandOptionChoice,
  EditorCustomEmoji,
  EditorResolvers,
  EditorUnicodeEmoji,
} from '@discord-mana/slate';

// Sample server for the editor stories (and scripts/fixtures/slate, which use the same shapes): the resolvers an
// app passes in place of the client's stores.

export interface EditorFixtureData {
  guild_id?: string;
  channel_id?: string;
  users?: APIResolvedUser[];
  members?: Record<string, { nick?: string | null }>;
  roles?: APIResolvedRole[];
  channels?: APIResolvedChannel[];
  guilds?: APIResolvedGuild[];
  emojis?: EditorCustomEmoji[];
  unicode_emojis?: EditorUnicodeEmoji[];
  /** Image URLs by custom emoji id or unicode emoji. */
  emoji_urls?: Record<string, string>;
  /** Slash commands and the applications they come from. */
  applications?: APIApplicationCommandApplication[];
  application_commands?: APIApplicationCommand[];
  /** Icon URLs by application id. */
  application_icon_urls?: Record<string, string>;
  /** What the bot answers for options with `autocomplete`, by option name. */
  autocomplete_choices?: Record<string, APIApplicationCommandOptionChoice[]>;
}

const ASSETS = `${typeof window !== 'undefined' ? window.location.origin : ''}/messages`;

export const SAMPLE_EDITOR_DATA: EditorFixtureData = {
  guild_id: '1100000000000000000',
  channel_id: '1200000000000000000',
  users: [
    {
      id: '1000000000000000001',
      username: 'wumpus',
      global_name: 'Wumpus',
      discriminator: '0',
      avatar_url: `${ASSETS}/avatar.png`,
    },
    {
      id: '1000000000000000002',
      username: 'clyde',
      global_name: 'Clyde',
      discriminator: '0',
      avatar_url: `${ASSETS}/icon.png`,
    },
    {
      id: '1000000000000000003',
      username: 'nelly',
      global_name: null,
      discriminator: '0',
      avatar_url: `${ASSETS}/small.png`,
    },
  ],
  members: { '1000000000000000002': { nick: 'Clyde the Bot' } },
  roles: [
    { id: '1300000000000000001', name: 'Moderators', color: 0x3498db, position: 3 },
    { id: '1300000000000000002', name: 'Artists', color: 0xe91e63, position: 2 },
    { id: '1300000000000000003', name: 'Members', color: 0, position: 1 },
  ],
  channels: [
    { id: '1200000000000000000', name: 'general', type: 0, guild_id: '1100000000000000000' },
    { id: '1200000000000000001', name: 'announcements', type: 5, guild_id: '1100000000000000000' },
    { id: '1200000000000000002', name: 'Lounge', type: 2, guild_id: '1100000000000000000' },
    { id: '1200000000000000003', name: 'help-forum', type: 15, guild_id: '1100000000000000000' },
  ],
  guilds: [{ id: '1100000000000000000', name: 'Wumpus Club' }],
  emojis: [
    { id: '1400000000000000001', name: 'wumpus_wave', animated: false, require_colons: true, guildName: 'Wumpus Club' },
    { id: '1400000000000000002', name: 'party_blob', animated: true, require_colons: true, guildName: 'Wumpus Club' },
  ],
  emoji_urls: {
    '1400000000000000001': `${ASSETS}/icon.png`,
    '1400000000000000002': `${ASSETS}/small.png`,
    '😂': `${ASSETS}/emoji/1f602.svg`,
    '🔥': `${ASSETS}/emoji/1f525.svg`,
    '🎉': `${ASSETS}/emoji/1f389.svg`,
    '✨': `${ASSETS}/emoji/2728.svg`,
    '❤️': `${ASSETS}/emoji/2764-fe0f.svg`,
    '😄': `${ASSETS}/emoji/1f604.svg`,
  },
};

const WUMPUS_BOT = '1500000000000000001';
const MUSIC_BOT = '1500000000000000002';

export const SAMPLE_COMMAND_DATA: Pick<
  EditorFixtureData,
  'applications' | 'application_commands' | 'application_icon_urls' | 'autocomplete_choices'
> = {
  applications: [
    {
      id: WUMPUS_BOT,
      name: 'Wumpus Bot',
      icon: null,
      bot: { id: '1500000000000000011', username: 'Wumpus Bot', avatar: null },
    },
    {
      id: MUSIC_BOT,
      name: 'Jukebox',
      icon: null,
      bot: { id: '1500000000000000012', username: 'Jukebox', avatar: null },
    },
  ],
  application_commands: [
    {
      id: '1600000000000000001',
      application_id: WUMPUS_BOT,
      version: '1',
      type: 1,
      name: 'ban',
      description: 'Ban a member from the server',
      options: [
        { type: 6, name: 'user', description: 'The member to ban', required: true },
        { type: 3, name: 'reason', description: 'Why they are banned', max_length: 100 },
        {
          type: 4,
          name: 'delete_messages',
          description: 'How much of their recent message history to delete',
          choices: [
            { name: 'Previous hour', value: 3600 },
            { name: 'Previous day', value: 86400 },
            { name: 'Previous week', value: 604800 },
          ],
        },
      ],
    },
    {
      id: '1600000000000000002',
      application_id: WUMPUS_BOT,
      version: '1',
      type: 1,
      name: 'poll',
      description: 'Ask the server a question',
      options: [
        { type: 3, name: 'question', description: 'What to ask', required: true },
        { type: 5, name: 'anonymous', description: 'Hide who voted for what' },
      ],
    },
    {
      id: '1600000000000000003',
      application_id: WUMPUS_BOT,
      version: '1',
      type: 1,
      name: 'settings',
      description: 'Server settings',
      options: [
        { type: 1, name: 'view', description: 'Show the current settings' },
        {
          type: 1,
          name: 'edit',
          description: 'Change a setting',
          options: [
            {
              type: 3,
              name: 'setting',
              description: 'The setting to change',
              required: true,
              choices: [
                { name: 'Welcome channel', value: 'welcome_channel' },
                { name: 'Log channel', value: 'log_channel' },
                { name: 'Prefix', value: 'prefix' },
              ],
            },
            { type: 7, name: 'channel', description: 'The channel to use', channel_types: [0, 5] },
          ],
        },
      ],
    },
    {
      id: '1600000000000000004',
      application_id: MUSIC_BOT,
      version: '1',
      type: 1,
      name: 'play',
      description: 'Play a song in your voice channel',
      options: [{ type: 3, name: 'song', description: 'A song name or link', required: true, autocomplete: true }],
    },
    {
      id: '1600000000000000005',
      application_id: MUSIC_BOT,
      version: '1',
      type: 1,
      name: 'skip',
      description: 'Skip the current song',
    },
    {
      id: '1600000000000000006',
      application_id: MUSIC_BOT,
      version: '1',
      type: 1,
      name: 'queue',
      description: 'Show the songs coming up',
      options: [{ type: 4, name: 'page', description: 'Which page of the queue', min_value: 1, max_value: 10 }],
    },
    {
      id: '1600000000000000007',
      application_id: WUMPUS_BOT,
      version: '1',
      type: 1,
      name: 'meme',
      description: 'Turn an image into a meme',
      options: [
        { type: 11, name: 'image', description: 'The image to caption', required: true },
        { type: 3, name: 'caption', description: 'The text on the image' },
      ],
    },
  ],
  application_icon_urls: { [WUMPUS_BOT]: `${ASSETS}/avatar.png`, [MUSIC_BOT]: `${ASSETS}/icon.png` },
  autocomplete_choices: {
    song: [
      { name: 'Never Gonna Give You Up', value: 'dQw4w9WgXcQ' },
      { name: 'Wumpus Wave (Remix)', value: 'wumpus-wave' },
      { name: 'Lo-fi Beats to Chat To', value: 'lofi-chat' },
      { name: 'Clyde Theme', value: 'clyde-theme' },
    ],
  },
};

const matches = (query: string, ...names: (string | null | undefined)[]) =>
  names.some((name) => name != null && name.toLowerCase().includes(query.toLowerCase()));

export const createEditorResolvers = (data: EditorFixtureData): EditorResolvers => ({
  resolveUser: (id) => data.users?.find((user) => user.id === id),
  resolveMember: (id) => data.members?.[id],
  resolveRole: (id) => data.roles?.find((role) => role.id === id),
  resolveChannel: (id) => data.channels?.find((channel) => channel.id === id),
  resolveGuild: (id) => data.guilds?.find((guild) => guild.id === id),
  resolveCustomEmoji: (name) => data.emojis?.find((emoji) => emoji.name === name),
  getEmojiURL: ({ id, name }) => {
    const key = id ?? name;
    return key != null ? (data.emoji_urls?.[key] ?? null) : null;
  },
  getRoles: () => [...(data.roles ?? [])].sort((a, b) => (b.position ?? 0) - (a.position ?? 0)),
  getMentionableUsers: () => data.users ?? [],
  getChannels: () => data.channels ?? [],
  searchUsers: (query) =>
    (data.users ?? []).filter((user) => matches(query, user.username, user.global_name, data.members?.[user.id]?.nick)),
  searchRoles: (query) => (data.roles ?? []).filter((role) => matches(query, role.name)),
  searchChannels: (query) => (data.channels ?? []).filter((channel) => matches(query, channel.name)),
  getApplicationCommandIconURL: (application) => data.application_icon_urls?.[application.id],
  getApplicationCommandAutocomplete: ({ option, query }) =>
    (data.autocomplete_choices?.[option.name] ?? []).filter((choice) => matches(query, choice.name)),
  searchEmojis: (query) => ({
    custom: (data.emojis ?? []).filter((emoji) => matches(query, emoji.name)),
    unicode: data.unicode_emojis?.filter((emoji) => matches(query, ...emoji.names)),
  }),
});
