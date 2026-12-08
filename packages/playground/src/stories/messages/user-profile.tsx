import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, ModalTransitionState, Popout } from '@discord-mana/components';
import {
  MediaContextProvider,
  Message,
  MessageListItem,
  MessageResolversContext,
  UserGuildTag,
  UserPopout,
  DEFAULT_USER_PROFILE_I18N,
  GUILD_TAG_BADGE_COLOR_PRESETS,
  GuildTagBadgePresets,
  getGuildTagBadgePresetURL,
  UserProfileActionsContext,
  UserProfileI18nContext,
  UserProfileModal,
  ProfileFrame,
  UserProfileStackedWidgetPreviews,
  UserProfileThemeContainer,
  UserProfileWidgetsTab,
  ActivityFlags,
  ActivityTypes,
  useOpenUserProfileModal,
  type OpenUserProfileModalOptions,
  type APIActivity,
  type APIMessage,
  type APIPresence,
  type APIProfileFrame,
  type APIProfileGuild,
  type APIProfileWidget,
  type APIWidgetGame,
  type ProfileApplicationWidgetData,
  type APIProfileUser,
  type APIUserPrimaryGuild,
  type APIUserProfile,
  type MessageResolvers,
  type ProfileEffectConfig,
  type UserPopoutProps,
  type SpotifyButton,
  type UserProfileActions,
  type UserProfileI18n,
  type UserProfileModalTabSection,
} from '@discord-mana/messages';
import { MessageMarkdownRendererContext } from '@discord-mana/messages';
import { renderMessageMarkdown } from '@discord-mana/markdown';
import { ChannelTextArea } from '@discord-mana/slate';
import type { Controls, StoryGroup } from '../../types';
import {
  DisplayNameStylesStoryContext,
  displayNameStylesFromProps,
  getDisplayNameStylesControls,
} from './display-name-styles';
import { ChatList } from './message';
import { useStoryInputButtons } from './text-area';

interface UserProfileFixtureData {
  user: APIProfileUser;
  current_user?: APIProfileUser;
  profile: Omit<APIUserProfile, 'user'> & { user?: APIProfileUser };
  presence?: APIPresence;
  guild?: APIProfileGuild;
  /** Other servers the viewer is in (mutual servers). */
  guilds?: APIProfileGuild[];
  /** Mutual friends' presences by user id. */
  friend_presences?: Record<string, APIPresence>;
  channel_id?: string;
  /** Image URLs for emojis by custom emoji id or unicode emoji (both sides use them). */
  emoji_urls?: Record<string, string>;
  /** Emoji names by unicode emoji (the client's emoji data). */
  emoji_names?: Record<string, string>;
  /** Connection platform logos by type (the client bundles them). */
  connection_icons?: Record<string, string>;
  /** White platform logos activity cards mask (the client bundles them). */
  platform_icons?: Record<string, string>;
  /** The Spotify buttons' state for the viewer (e.g. "Connect Spotify" without a Spotify account). */
  spotify_buttons?: Partial<Record<SpotifyButton, { label?: string; tooltip?: string; disabled?: boolean }>>;
  /** The layers of the profile's effect (the client fetches them by SKU). */
  profile_effect?: ProfileEffectConfig & { sku_id: string };
  /** The profile frame's layers (the client fetches them by SKU). */
  profile_frame?: APIProfileFrame;
  /** The widgets' games (the client fetches them by id). */
  widget_games?: APIWidgetGame[];
  /** Application widgets' apps, layouts and the user's data in them, by app id. */
  widget_applications?: Record<string, ProfileApplicationWidgetData>;
  /** Empty tabs show their first text instead of a random one (the reference harness does the same). */
  pick_first?: boolean;
  relationship_type?: number;
  note?: string;
  variant?: 'popout' | 'modal' | 'badges';
  /** `badges`: the size and the color pairs (a row each; `null` for the badges' own colors). */
  badge_size?: number;
  badge_colors?: ({ primary: string; secondary: string } | null)[];
  tab?: UserProfileModalTabSection;
}

const fixtureFiles = import.meta.glob<{ story: string; data: UserProfileFixtureData }>(
  '../../../../../scripts/fixtures/user-profile/*.json',
  { eager: true, import: 'default' },
);

const ASSETS = `${window.location.origin}/messages`;
const withAssets = <T,>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll('{{assets}}', ASSETS));

const fixtures = Object.fromEntries(
  Object.entries(fixtureFiles)
    .map(
      ([file, fixture]) =>
        [
          `user-profile/${file
            .split('/')
            .pop()!
            .replace(/\.json$/, '')}`,
          withAssets(fixture.data),
        ] as const,
    )
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })),
);

const ME: APIProfileUser = {
  id: '100000000000000001',
  username: 'me',
  global_name: 'Me',
  avatar: null,
  discriminator: '0',
};

const createResolvers = (data: UserProfileFixtureData): MessageResolvers => ({
  getUserProfile: (userId) =>
    userId === data.user.id ? ({ ...data.profile, user: data.profile.user ?? data.user } as APIUserProfile) : null,
  getUserPresence: (userId) => (userId === data.user.id ? data.presence : data.friend_presences?.[userId]),
  getRelationshipType: (userId) => (userId === data.user.id ? (data.relationship_type as never) : null),
  getUserNote: (userId) => (userId === data.user.id ? data.note : null),
  resolveGuild: (id) => (data.guild?.id === id ? data.guild : (data.guilds?.find((guild) => guild.id === id) ?? null)),
  resolveRole: (id) => data.guild?.roles?.find((role) => role.id === id),
  getEmojiURL: ({ id, name }) => {
    const key = id ?? name;
    return key != null ? (data.emoji_urls?.[key] ?? null) : null;
  },
  getEmojiName: ({ id, name }) => (id == null && name != null ? (data.emoji_names?.[name] ?? null) : null),
  getConnectedAccountIconURL: (type) => data.connection_icons?.[type],
  getActivityPlatformIconURL: (platform) => data.platform_icons?.[platform],
  getProfileEffect: (skuId) => (data.profile_effect?.sku_id === skuId ? data.profile_effect : null),
  getProfileFrame: (skuId) => (data.profile_frame?.sku_id === skuId ? data.profile_frame : null),
  getWidgetGame: (gameId) => data.widget_games?.find((game) => game.id === gameId) ?? null,
  getWidgetApplication: (applicationId) => data.widget_applications?.[applicationId]?.application,
  getApplicationWidgetConfig: (applicationId) => data.widget_applications?.[applicationId]?.config,
  getApplicationIdentity: (userId, applicationId) =>
    userId === data.user.id ? (data.widget_applications?.[applicationId]?.identity ?? null) : null,
  getCurrentUser: () => data.current_user ?? ME,
  resolveUser: (id) => (id === data.user.id ? data.user : null),
});

type MessageInputProps = Parameters<NonNullable<UserPopoutProps['renderMessageInput']>>[0];

const ProfileMessageInput = ({ displayName, guildId, channelId, className, editorClassName }: MessageInputProps) => {
  const buttons = useStoryInputButtons('USER_PROFILE');
  return (
    <ChannelTextArea
      {...buttons}
      className={className}
      editorClassName={editorClassName}
      type="USER_PROFILE"
      defaultValue=""
      onSubmit={() => ({ shouldClear: true, shouldRefocus: true })}
      guildId={guildId ?? undefined}
      channelId={channelId ?? undefined}
      placeholder={`Message @${displayName}`}
      accessibilityLabel={`Message @${displayName}`}
    />
  );
};

ProfileMessageInput.displayName = 'ProfileMessageInput';

const renderMessageInput: UserPopoutProps['renderMessageInput'] = (props) => <ProfileMessageInput {...props} />;

const STORY_ACTIONS: UserProfileActions = {
  onAddFriend: () => new Promise((resolve) => setTimeout(resolve, 1000)),
  onRemoveFriend: () => {},
  onIgnore: () => {},
  onBlock: () => {},
  onReactToStatus: () => {},
  onReplyToStatus: () => {},
  onSendMessage: () => {},
  onAddApp: () => {},
  onEditProfile: () => {},
  onCopyUserId: (user) => void navigator.clipboard?.writeText(user.id),
  onUpdateNote: () => {},
  onActivityButtonClick: () => {},
  onWatchStream: () => {},
  onOpenSpotify: () => {},
  onPlayOnSpotify: () => new Promise((resolve) => setTimeout(resolve, 1000)),
  onListenAlong: () => new Promise((resolve) => setTimeout(resolve, 1000)),
  onReportActivityIssue: () => {},
  onReportWidget: () => {},
  onOpenGameProfile: () => {},
  renderMessageInput,
};

const ProfileProviders = ({
  data,
  actions = STORY_ACTIONS,
  children,
}: {
  data: UserProfileFixtureData;
  actions?: UserProfileActions;
  children: ReactNode;
}) => {
  const resolvers = useMemo(() => createResolvers(data), [data]);
  return (
    // The reference renderer has no window store, so the client considers its window unfocused.
    <MediaContextProvider isWindowFocused={false}>
      <MessageResolversContext.Provider value={resolvers}>
        <MessageMarkdownRendererContext.Provider value={renderMessageMarkdown}>
          <UserProfileActionsContext.Provider value={actions}>{children}</UserProfileActionsContext.Provider>
        </MessageMarkdownRendererContext.Provider>
      </MessageResolversContext.Provider>
    </MediaContextProvider>
  );
};

ProfileProviders.displayName = 'ProfileProviders';

const PICK_FIRST_I18N: UserProfileI18n = {
  ...DEFAULT_USER_PROFILE_I18N,
  NO_ACTIVITY_BODIES: DEFAULT_USER_PROFILE_I18N.NO_ACTIVITY_BODIES.slice(0, 1),
  NO_MUTUAL_FRIENDS_BODIES: DEFAULT_USER_PROFILE_I18N.NO_MUTUAL_FRIENDS_BODIES.slice(0, 1),
  NO_MUTUAL_SERVERS_BODIES: DEFAULT_USER_PROFILE_I18N.NO_MUTUAL_SERVERS_BODIES.slice(0, 1),
};

/** Every preset server tag badge, a row per color pair. */
const GuildTagBadgeGrid = ({
  size,
  colors,
}: {
  size: number;
  colors: ({ primary: string; secondary: string } | null)[];
}) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
    {colors.map((pair, row) => (
      <div key={row} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, maxWidth: 21 * (size + 8) }}>
        {Object.values(GuildTagBadgePresets).map((badge) => (
          <div key={badge} style={{ width: size, height: size, lineHeight: 0 }}>
            <img
              alt=""
              width={size}
              height={size}
              src={
                getGuildTagBadgePresetURL({
                  badge,
                  primaryColor: pair?.primary,
                  secondaryColor: pair?.secondary,
                  size,
                }) ?? undefined
              }
            />
          </div>
        ))}
      </div>
    ))}
  </div>
);

GuildTagBadgeGrid.displayName = 'GuildTagBadgeGrid';

const ProfileFixture = ({ data }: { data: UserProfileFixtureData }) => {
  const currentUser = data.current_user ?? ME;
  if (data.variant === 'badges')
    return <GuildTagBadgeGrid size={data.badge_size ?? 32} colors={data.badge_colors ?? [null]} />;
  const content = (
    <ProfileProviders
      data={data}
      actions={
        data.spotify_buttons != null
          ? { ...STORY_ACTIONS, getSpotifyButtonState: (button) => data.spotify_buttons?.[button] }
          : STORY_ACTIONS
      }
    >
      {data.variant === 'modal' ? (
        <UserProfileModal
          user={data.user}
          currentUser={currentUser}
          guildId={data.guild?.id}
          channelId={data.channel_id}
          initialTabSection={data.tab}
          transitionState={ModalTransitionState.ENTERED}
          onClose={() => {}}
        />
      ) : (
        <UserPopout
          user={data.user}
          currentUser={currentUser}
          guildId={data.guild?.id}
          channelId={data.channel_id}
          renderMessageInput={renderMessageInput}
        />
      )}
    </ProfileProviders>
  );
  return data.pick_first ? (
    <UserProfileI18nContext.Provider value={PICK_FIRST_I18N}>{content}</UserProfileI18nContext.Provider>
  ) : (
    content
  );
};

ProfileFixture.displayName = 'ProfileFixture';

const UserPopoutFixture = ({ fixture }: { fixture: string }) => {
  const data = fixtures[fixture];
  return data == null ? null : <ProfileFixture data={data} />;
};

UserPopoutFixture.displayName = 'UserPopoutFixture';

const UserModalFixture = ({ fixture }: { fixture: string }) => {
  const data = fixtures[fixture];
  return data == null ? null : <ProfileFixture data={{ ...data, variant: 'modal' }} />;
};

UserModalFixture.displayName = 'UserModalFixture';

const GUILD: APIProfileGuild = {
  id: '1100000000000000000',
  name: 'Wumpus Club',
  features: ['ENHANCED_ROLE_COLORS'],
  roles: [
    { id: '1100000000000000010', name: 'Moderator', color: 3447003, position: 3 },
    {
      id: '1100000000000000011',
      name: 'Holographic',
      color: 11127295,
      position: 2,
      colors: { primary_color: 11127295, secondary_color: 16759788, tertiary_color: 16761760 },
    },
    {
      id: '1100000000000000012',
      name: 'Gradient',
      color: 5793266,
      position: 1,
      colors: { primary_color: 5793266, secondary_color: 15418782 },
    },
  ],
};

const BASE_USER: APIProfileUser = {
  id: '300000000000000001',
  username: 'wumpus',
  global_name: 'Wumpus',
  discriminator: '0',
  avatar: null,
  avatar_url: `${ASSETS}/avatar.png`,
  public_flags: 576,
};

const PRIMARY_GUILD: APIUserPrimaryGuild = {
  identity_guild_id: GUILD.id,
  identity_enabled: true,
  tag: 'WUMP',
  badge: '7060786766c9c840eb3019e725d2b358',
  badge_preset: GuildTagBadgePresets.LEAF,
};

/** The server tag with a preset badge and one of the client's color pairs (`-1`: the badge's own colors). */
const storyPrimaryGuild = (badge: string, colors: string, tag = PRIMARY_GUILD.tag): APIUserPrimaryGuild => {
  const pair = GUILD_TAG_BADGE_COLOR_PRESETS[Number(colors)];
  return {
    ...PRIMARY_GUILD,
    tag,
    badge_preset: Number(badge),
    badge_color_primary: pair?.primary ?? null,
    badge_color_secondary: pair?.secondary ?? null,
  };
};

const badgeOptions = Object.entries(GuildTagBadgePresets).map(([name, value]) => ({
  label: name
    .toLowerCase()
    .split('_')
    .map((word) => word[0]!.toUpperCase() + word.slice(1))
    .join(' '),
  value: String(value),
}));

const badgeColorOptions = [
  { label: 'The badge’s own colors', value: '-1' },
  ...GUILD_TAG_BADGE_COLOR_PRESETS.map(({ primary, secondary }, index) => ({
    label: `${primary} / ${secondary}`,
    value: String(index),
  })),
];

const BADGE_CONTROLS = {
  badge: { label: 'Server tag badge', type: 'select', defaultValue: '6', options: badgeOptions },
  badgeColors: { label: 'Badge colors', type: 'select', defaultValue: '-1', options: badgeColorOptions },
} as const;

/** Apps and webhooks don't wear a server tag. */
const canWearServerTag = (variant: unknown) => variant !== 'app' && variant !== 'webhook';

/** The profile variant, its server tag and the tag's badge, which only show while the tag is on. */
const variantControls = (defaultVariant: string, serverTag: boolean): Controls => ({
  variant: { label: 'Variant', type: 'select', defaultValue: defaultVariant, options: variantOptions },
  serverTag: {
    label: 'Server tag',
    type: 'boolean',
    defaultValue: serverTag,
    isVisible: ({ variant }) => canWearServerTag(variant),
  },
  badge: {
    ...BADGE_CONTROLS.badge,
    isVisible: ({ variant, serverTag }) => serverTag === true && canWearServerTag(variant),
  },
  badgeColors: {
    ...BADGE_CONTROLS.badgeColors,
    isVisible: ({ variant, serverTag }) => serverTag === true && canWearServerTag(variant),
  },
});

const BADGES = [
  {
    id: 'hypesquad_house_1',
    description: 'HypeSquad Bravery',
    icon: '8a88d63823d8a71cd5e390baa45efa02',
    link: 'https://discord.com/settings/hypesquad-online',
  },
  {
    id: 'early_supporter',
    description: 'Early Supporter',
    icon: '7060786766c9c840eb3019e725d2b358',
    link: 'https://discord.com/settings/premium',
  },
];

const LONG_BIO = Array.from(
  { length: 8 },
  (_, index) => `Line ${index + 1}: wumpus likes **long** walks, _short_ bios and ||spoilers||.`,
).join('\n');

const STORY_EFFECT_SKU = '1200000000000000100';

const STORY_EFFECT: ProfileEffectConfig & { sku_id: string } = {
  sku_id: STORY_EFFECT_SKU,
  title: 'Sunset',
  accessibilityLabel: 'A sunset glows behind the profile',
  animationType: 1,
  reducedMotionSrc: `${ASSETS}/wide.png`,
  effects: [
    {
      src: `${ASSETS}/wide.png`,
      loop: true,
      height: 0,
      width: 0,
      duration: 1200,
      start: 0,
      loopDelay: 1200,
      zIndex: 1,
    },
    {
      src: `${ASSETS}/small.png`,
      loop: true,
      height: 0,
      width: 0,
      duration: 600,
      start: 600,
      loopDelay: 1800,
      zIndex: 2,
    },
  ],
};

const STORY_FRAME_SKU = '1300000000000000300';

// Made-up frame art (packages/playground/public/messages/profile-frame) by layer id.
const STORY_FRAME_LAYER_FILES: Record<string, string> = {
  '1300000000000000301': 'rail',
  '1300000000000000302': 'top',
  '1300000000000000303': 'bottom',
  '1300000000000000304': 'top-back',
  '1300000000000000305': 'bottom-back',
};

const STORY_FRAME: APIProfileFrame = {
  sku_id: STORY_FRAME_SKU,
  label: 'Leafy vines wrap the profile, with golden buds along the top.',
  layers: [
    { id: '1300000000000000301', type: 'rail', order: 'front', anchor: 'center', responsive: true },
    { id: '1300000000000000302', type: 'staple', order: 'front', anchor: 'top' },
    { id: '1300000000000000303', type: 'staple', order: 'front', anchor: 'bottom' },
    { id: '1300000000000000304', type: 'staple', order: 'back', anchor: 'top' },
    { id: '1300000000000000305', type: 'staple', order: 'back', anchor: 'bottom' },
  ],
  inner_width: 1200,
  overflow_top: 300,
  overflow_bottom: 200,
  overflow_horizontal: 56,
};

const STORY_GAME_NAMES = ['Block Builder', 'Cave Crawler', 'Sky Racers', 'Pixel Farm', 'Star Forge', 'Deep Dive'];

const STORY_GAMES: APIWidgetGame[] = STORY_GAME_NAMES.map((name, index) => ({
  id: `13000000000000006${String(index).padStart(2, '0')}`,
  name,
  // One game with only an icon, one with no art.
  media:
    index === 3
      ? { icon: { type: 'hash', value: 'icon' } }
      : index === 4
        ? {}
        : { cover: { type: 'hash', value: 'cover' }, icon: { type: 'hash', value: 'icon' } },
}));

const STORY_APP_ID = '1300000000000000500';

const STORY_APPLICATIONS: Record<string, ProfileApplicationWidgetData> = {
  [STORY_APP_ID]: {
    application: { id: STORY_APP_ID, name: 'Block Stats', icon: null },
    config: {
      application_id: STORY_APP_ID,
      surfaces: {
        widget_top: {
          layout: 'widget_top_hero',
          components: {
            title: {
              fields: {
                text: { value_type: 'data', presentation_type: 'text', value: 'rank' },
                label: { value_type: 'custom_string', presentation_type: 'text', value: 'Rank' },
              },
            },
            subtitle_1: { fields: { text: { value_type: 'data', presentation_type: 'text', value: 'season' } } },
            hero_image: {
              fields: { image: { value_type: 'application_asset', presentation_type: 'image', value: 'hero' } },
            },
          },
        },
        widget_bottom: {
          layout: 'widget_bottom_stats',
          components: Object.fromEntries(
            (
              [
                ['wins', 'Wins', 'number'],
                ['playtime_hours', 'Playtime', 'duration'],
                ['level', 'Level', 'number'],
                ['rank', 'Rank', 'text'],
                ['blocks', 'Blocks placed', 'number'],
                ['streak', 'Best streak', 'number'],
              ] as const
            ).map(([value, label, presentation], index) => [
              `stat_${index + 1}`,
              {
                fields: {
                  value: { value_type: 'data', presentation_type: presentation, value },
                  label: { value_type: 'custom_string', presentation_type: 'text', value: label },
                },
              },
            ]),
          ),
        },
        mini_profile: {
          layout: 'mini_profile_hero_stat',
          components: {
            stat: {
              fields: {
                text: { value_type: 'data', presentation_type: 'text', value: 'rank' },
                label: { value_type: 'custom_string', presentation_type: 'text', value: 'Rank' },
              },
            },
            hero_image: {
              fields: { image: { value_type: 'application_asset', presentation_type: 'image', value: 'hero' } },
            },
          },
        },
      },
      resolved_assets: [{ key: 'hero', asset_id: 'hero', metadata: { width: 600, height: 900 } }],
    },
    identity: {
      application_id: STORY_APP_ID,
      profile: {
        data: {
          primary: {
            rank: 'Diamond',
            season: 'Season 3',
            wins: 1234,
            playtime_hours: 52.5,
            level: 42,
            blocks: 2500000,
          },
          dynamic: [{ type: 2, name: 'streak', value: 9 }],
        },
      },
    },
  },
};

const gameId = (index: number) => STORY_GAMES[index]!.id;

const STORY_WIDGETS: Record<string, APIProfileWidget> = {
  application: { id: '1300000000000000700', data: { type: 'application', application_id: STORY_APP_ID } },
  favorite: {
    id: '1300000000000000701',
    data: {
      type: 'favorite_games',
      games: [{ game_id: gameId(0), comment: 'I could build here forever.', tags: ['obsessed', 'love_it', 'expert'] }],
    },
  },
  current: {
    id: '1300000000000000702',
    data: {
      type: 'current_games',
      games: [
        { game_id: gameId(1), tags: ['casual', 'obsessed', 'love_it'] },
        {
          game_id: gameId(2),
          tags: [
            'better_than_you',
            'kind_of_hate_it',
            'rage_quitting',
            'looking_for_group',
            'open_to_play',
            'open_to_teach',
          ],
        },
        { game_id: gameId(3), tags: ['intermediate'] },
      ],
    },
  },
  wantToPlay: {
    id: '1300000000000000703',
    data: { type: 'want_to_play_games', games: STORY_GAMES.map(({ id }) => ({ game_id: id })) },
  },
  played: {
    id: '1300000000000000704',
    data: { type: 'played_games', games: [{ game_id: gameId(4) }, { game_id: gameId(5) }] },
  },
};

const WIDGET_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Every type', value: 'all' },
  { label: 'App', value: 'application' },
  { label: 'Favorite game', value: 'favorite' },
  { label: 'Games in rotation', value: 'current' },
  { label: 'Want to play', value: 'wantToPlay' },
  { label: 'Games I like', value: 'played' },
];

const DECORATION_CONTROLS: Controls = {
  frame: { label: 'Profile frame', type: 'boolean', defaultValue: false },
  widgets: { label: 'Widgets', type: 'select', defaultValue: 'none', options: WIDGET_OPTIONS },
};

interface DecorationProps {
  frame: boolean;
  widgets: string;
}

/** Adds the story's frame and widgets to a profile. */
const withDecorations = (data: UserProfileFixtureData, { frame, widgets }: DecorationProps): UserProfileFixtureData => {
  if (!frame && widgets === 'none') return data;
  const userProfile = data.profile.user_profile ?? {};
  return {
    ...data,
    profile: {
      ...data.profile,
      user_profile: frame
        ? {
            ...userProfile,
            collectibles: [...(userProfile.collectibles ?? []), { type: 3, sku_id: STORY_FRAME_SKU }],
          }
        : userProfile,
      widgets: widgets === 'none' ? [] : widgets === 'all' ? Object.values(STORY_WIDGETS) : [STORY_WIDGETS[widgets]!],
    },
    profile_frame: STORY_FRAME,
    widget_games: STORY_GAMES,
    widget_applications: STORY_APPLICATIONS,
  };
};

/** Frame layers, game art and app images come from the story's assets. */
const DECORATION_RESOLVERS: MessageResolvers = {
  getProfileFrameLayerURL: ({ layerId }) => `${ASSETS}/profile-frame/${STORY_FRAME_LAYER_FILES[layerId]}.png`,
  getGameAssetURL: ({ kind }) => (kind === 'cover' ? `${ASSETS}/portrait.png` : `${ASSETS}/square.png`),
  getApplicationAssetURL: () => `${ASSETS}/portrait.png`,
};

const ACTIVITY_KINDS = {
  playing: 'Playing a game',
  listening: 'Listening on Spotify',
  streaming: 'Streaming on Twitch',
  watching: 'Watching',
  competing: 'Competing',
} as const;

type ActivityKind = keyof typeof ACTIVITY_KINDS;

const buildActivity = (kind: ActivityKind, now: number): APIActivity => {
  switch (kind) {
    case 'playing':
      return {
        id: 'game',
        type: ActivityTypes.PLAYING,
        name: 'Block Builder',
        application_id: '1200000000000000001',
        details: 'Exploring the caves',
        state: 'In a party',
        party: { id: 'party', size: [2, 4] },
        timestamps: { start: now - 95 * 60_000 },
        assets: {
          large_image: '1200000000000000002',
          large_text: 'Deep Dark',
          small_image: '1200000000000000003',
          small_text: 'Level 42',
        },
        buttons: ['Watch', 'Website'],
      };
    case 'listening':
      return {
        id: 'spotify:1',
        type: ActivityTypes.LISTENING,
        name: 'Spotify',
        details: 'Midnight City',
        state: 'M83; Anthony Gonzalez',
        sync_id: '4abc',
        party: { id: `spotify:${BASE_USER.id}` },
        timestamps: { start: now - 60_000, end: now + 183_000 },
        assets: { large_image: 'spotify:ab67616d0000b273', large_text: 'Hurry Up, We’re Dreaming' },
        flags: ActivityFlags.SYNC | ActivityFlags.PLAY,
      };
    case 'streaming':
      return {
        id: 'stream',
        type: ActivityTypes.STREAMING,
        name: 'Twitch',
        url: 'https://www.twitch.tv/wumpus',
        details: 'Building a castle',
        state: 'Block Builder',
        assets: { large_image: 'twitch:wumpus' },
      };
    case 'watching':
      return {
        id: 'watch',
        type: ActivityTypes.WATCHING,
        name: 'Wumpus Adventures',
        details: 'The Big Build',
        state: 'Season 2',
        application_id: '1200000000000000004',
        timestamps: { start: now - 600_000, end: now + 1_200_000 },
        assets: { large_image: '1200000000000000005', large_text: 'Season 2, Episode 5' },
      };
    case 'competing':
      return {
        id: 'compete',
        type: ActivityTypes.COMPETING,
        name: 'Block Builder Cup',
        application_id: '1200000000000000006',
        details: 'Grand Final',
        state: 'Round 3',
        timestamps: { start: now - 30 * 60_000 },
      };
  }
};

/** Activity images come from the story's assets instead of Discord's CDN. */
const storyActivityAssetURL = ({ asset }: { asset: string }) =>
  asset.startsWith('spotify:') || asset.startsWith('twitch:') ? `${ASSETS}/landscape.png` : `${ASSETS}/square.png`;

const VARIANTS = {
  regular: 'Regular',
  nitro: 'Nitro: banner and theme colors',
  collectibles: 'Avatar decoration',
  app: 'App',
  offline: 'Offline, no status',
  longBio: 'Long bio',
  activities: 'Activities',
  effect: 'Profile effect',
  webhook: 'Webhook',
} as const;

type Variant = keyof typeof VARIANTS;

const STORY_GUILDS: APIProfileGuild[] = [
  { id: '1100000000000000100', name: 'Block Builders', roles: [] },
  { id: '1100000000000000200', name: 'Cats', roles: [] },
];

const STORY_FRIENDS: APIProfileUser[] = [
  {
    id: '300000000000000010',
    username: 'aurora',
    global_name: 'Aurora',
    discriminator: '0',
    avatar: null,
    avatar_url: `${ASSETS}/avatar.png`,
    primary_guild: { ...PRIMARY_GUILD, tag: 'CATS', badge_preset: GuildTagBadgePresets.CAT },
  },
  {
    id: '300000000000000011',
    username: 'breeze',
    global_name: 'Breeze',
    discriminator: '0',
    avatar: null,
    avatar_url: `${ASSETS}/avatar.png`,
  },
  {
    id: '300000000000000012',
    username: 'cosmo',
    global_name: null,
    discriminator: '0',
    avatar: null,
    avatar_url: `${ASSETS}/avatar.png`,
  },
];

const STORY_FRIEND_PRESENCES: Record<string, APIPresence> = {
  '300000000000000010': {
    status: 'online',
    client_status: { desktop: 'online' },
    activities: [
      { id: 'custom', type: 4, name: 'Custom Status', state: 'Exploring the caves', emoji: { name: '🔥' } },
      { id: 'game', type: 0, name: 'Block Builder', application_id: '1200000000000000001' },
    ],
  },
  '300000000000000011': {
    status: 'idle',
    client_status: { mobile: 'idle' },
    activities: [{ id: 'watch', type: 3, name: 'Wumpus Adventures' }],
  },
};

const buildVariant = (variant: Variant, primaryGuild: APIUserPrimaryGuild | null): UserProfileFixtureData => {
  const user: APIProfileUser = { ...BASE_USER, primary_guild: primaryGuild };
  const data: UserProfileFixtureData = {
    user,
    guild: GUILD,
    profile: {
      user_profile: { bio: 'Hello **world**, I am _Wumpus_.\nI like https://discord.com', pronouns: 'they/them' },
      badges: BADGES,
      premium_type: 0,
      mutual_guilds: [
        { id: GUILD.id, nick: null },
        ...STORY_GUILDS.map(({ id }, index) => ({ id, nick: index === 0 ? 'Wumpy' : null })),
      ],
      mutual_friends: STORY_FRIENDS,
      guild_member: {
        nick: 'Wumpy',
        roles: GUILD.roles!.map((role) => role.id),
        joined_at: '2021-05-01T00:00:00.000Z',
      },
      connected_accounts: [{ type: 'github', id: '1', name: 'wumpus', verified: true }],
    },
    presence: {
      status: 'online',
      client_status: { desktop: 'online' },
      activities: [{ id: 'custom', type: 4, name: 'Custom Status', state: 'Building things', emoji: { name: '🔥' } }],
    },
    guilds: STORY_GUILDS,
    friend_presences: STORY_FRIEND_PRESENCES,
    emoji_urls: { '🔥': `${ASSETS}/emoji/1f525.svg` },
    emoji_names: { '🔥': 'fire' },
  };
  switch (variant) {
    case 'nitro':
      data.profile.premium_type = 2;
      data.profile.user_profile = {
        ...data.profile.user_profile,
        banner: 'a_banner',
        theme_colors: [5793266, 15418782],
        accent_color: 5793266,
      };
      break;
    case 'collectibles':
      data.profile.premium_type = 2;
      data.user = {
        ...user,
        avatar_decoration_data: { asset: 'a_decoration', sku_id: '1144308439720394944' },
      };
      break;
    case 'app':
      data.user = { ...user, bot: true, public_flags: 1 << 16, primary_guild: null };
      data.profile = {
        ...data.profile,
        badges: [],
        user_profile: { bio: 'An app that **does things**. Try `/help`!' },
        application: {
          id: '300000000000000001',
          name: 'Wumpus Bot',
          install_params: { scopes: ['bot', 'applications.commands'], permissions: '0' },
        },
      };
      data.presence = { status: 'online' };
      break;
    case 'offline':
      data.presence = { status: 'offline' };
      break;
    case 'longBio':
      data.profile.user_profile = { ...data.profile.user_profile, bio: LONG_BIO };
      break;
    case 'activities': {
      const now = Date.now();
      data.presence = {
        status: 'online',
        ...data.presence,
        activities: [
          ...(data.presence?.activities ?? []),
          ...(Object.keys(ACTIVITY_KINDS) as ActivityKind[]).map((kind) => buildActivity(kind, now)),
        ],
      };
      break;
    }
    case 'effect':
      data.profile.premium_type = 2;
      data.profile.user_profile = {
        ...data.profile.user_profile,
        theme_colors: [5793266, 15418782],
        collectibles: [{ type: 1, sku_id: STORY_EFFECT_SKU }],
      };
      data.profile_effect = STORY_EFFECT;
      break;
    case 'webhook':
      data.user = { ...user, bot: true, discriminator: '0000', primary_guild: null, username: 'Captain Hook' };
      data.profile = { user_profile: { bio: 'Posts from the webhook.' } };
      data.presence = undefined;
      break;
  }
  return data;
};

const STORY_BANNER = `${ASSETS}/wide.png`;

const useVariantData = ({ variant, serverTag, badge, badgeColors }: VariantControlProps) =>
  useMemo(
    () => buildVariant(variant, serverTag ? storyPrimaryGuild(badge, badgeColors) : null),
    [variant, serverTag, badge, badgeColors],
  );

interface BadgeControlProps {
  badge: string;
  badgeColors: string;
}

interface VariantControlProps extends BadgeControlProps {
  variant: Variant;
  serverTag: boolean;
}

const NO_ACTIONS: UserProfileActions = {};

const describeArgument = (value: unknown) =>
  typeof value === 'object' && value != null && 'username' in value
    ? String(value.username)
    : typeof value === 'object' && value != null && 'name' in value
      ? String(value.name)
      : JSON.stringify(value);

const wait = () => new Promise((resolve) => setTimeout(resolve, 1000));

/** The profile's actions, each writing its call under the story (the slow ones settle after a second). */
const useLoggedActions = () => {
  const [log, setLog] = useState<string | null>(null);
  const actions = useMemo((): UserProfileActions => {
    const record =
      (name: string, settle?: () => Promise<unknown>) =>
      (...args: unknown[]) => {
        setLog(`${name}(${args.map(describeArgument).join(', ')})`);
        return settle?.();
      };
    return {
      onAddFriend: record('onAddFriend', wait),
      onRemoveFriend: record('onRemoveFriend'),
      onIgnore: record('onIgnore'),
      onBlock: record('onBlock'),
      onReactToStatus: record('onReactToStatus'),
      onReplyToStatus: record('onReplyToStatus'),
      onSendMessage: record('onSendMessage'),
      onAddApp: record('onAddApp'),
      onEditProfile: record('onEditProfile'),
      onCopyUserId: (user) => {
        void navigator.clipboard?.writeText(user.id);
        setLog(`onCopyUserId(${user.username})`);
      },
      onUpdateNote: record('onUpdateNote'),
      onActivityButtonClick: record('onActivityButtonClick'),
      onWatchStream: record('onWatchStream'),
      onOpenSpotify: record('onOpenSpotify'),
      onPlayOnSpotify: record('onPlayOnSpotify', wait),
      onListenAlong: record('onListenAlong', wait),
      onReportActivityIssue: record('onReportActivityIssue'),
      onReportWidget: record('onReportWidget'),
      onOpenGameProfile: record('onOpenGameProfile'),
      onOpenGuildProfile: record('onOpenGuildProfile'),
      onOpenMutualGuild: record('onOpenMutualGuild'),
      renderMessageInput,
    };
  }, []);
  const logElement =
    log == null ? null : (
      <pre style={{ color: 'var(--text-muted)', fontSize: 12, margin: 0, whiteSpace: 'pre-wrap' }}>{log}</pre>
    );
  return { actions, log: logElement };
};

const VariantProviders = ({
  data,
  actions,
  children,
}: {
  data: UserProfileFixtureData;
  actions: UserProfileActions;
  children: ReactNode;
}) => {
  const resolvers = useMemo(
    (): MessageResolvers => ({
      ...createResolvers(data),
      ...DECORATION_RESOLVERS,
      getBannerURL: () => STORY_BANNER,
      getActivityAssetURL: storyActivityAssetURL,
      getApplicationIconURL: () => `${ASSETS}/icon.png`,
    }),
    [data],
  );
  return (
    <MessageResolversContext.Provider value={resolvers}>
      <MessageMarkdownRendererContext.Provider value={renderMessageMarkdown}>
        <UserProfileActionsContext.Provider value={actions}>{children}</UserProfileActionsContext.Provider>
      </MessageMarkdownRendererContext.Provider>
    </MessageResolversContext.Provider>
  );
};

VariantProviders.displayName = 'VariantProviders';

/** The story and, under it, the last action it called. */
const WithLog = ({ log, children }: { log: ReactNode; children: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
    {children}
    {log}
  </div>
);

WithLog.displayName = 'WithLog';

const UserPopoutStory = ({
  inGuild,
  showNote,
  showStatus,
  actions,
  frame,
  widgets,
  ...variantProps
}: { inGuild: boolean; showNote: boolean; showStatus: boolean; actions: boolean } & DecorationProps &
  VariantControlProps) => {
  const variantData = useVariantData(variantProps);
  const data = useMemo(() => withDecorations(variantData, { frame, widgets }), [variantData, frame, widgets]);
  const logged = useLoggedActions();
  const displayNameStyles = displayNameStylesFromProps(variantProps as Record<string, unknown>);
  return (
    <VariantProviders data={data} actions={actions ? logged.actions : NO_ACTIONS}>
      <WithLog log={logged.log}>
        <DisplayNameStylesStoryContext enabled={(variantProps as Record<string, unknown>).displayNameStylesEnabled}>
          <UserPopout
            user={displayNameStyles != null ? { ...data.user, display_name_styles: displayNameStyles } : data.user}
            currentUser={ME}
            guildId={inGuild ? GUILD.id : null}
            showNote={showNote}
            showStatus={showStatus}
            renderMessageInput={actions ? renderMessageInput : undefined}
          />
        </DisplayNameStylesStoryContext>
      </WithLog>
    </VariantProviders>
  );
};

UserPopoutStory.displayName = 'UserPopoutStory';

const UserModalStory = ({
  tab,
  showNote,
  showStatus,
  actions,
  frame,
  widgets,
  ...variantProps
}: {
  tab: UserProfileModalTabSection | 'FIRST';
  showNote: boolean;
  showStatus: boolean;
  actions: boolean;
} & DecorationProps &
  VariantControlProps) => {
  const variantData = useVariantData(variantProps);
  const data = useMemo(() => withDecorations(variantData, { frame, widgets }), [variantData, frame, widgets]);
  const logged = useLoggedActions();
  // Rendered in place: closing hides it until you bring it back.
  const [open, setOpen] = useState(true);
  const displayNameStyles = displayNameStylesFromProps(variantProps as Record<string, unknown>);
  return (
    <VariantProviders data={data} actions={actions ? logged.actions : NO_ACTIONS}>
      <WithLog log={logged.log}>
        <DisplayNameStylesStoryContext enabled={(variantProps as Record<string, unknown>).displayNameStylesEnabled}>
          {open ? (
            <UserProfileModal
              key={tab}
              user={displayNameStyles != null ? { ...data.user, display_name_styles: displayNameStyles } : data.user}
              currentUser={ME}
              guildId={GUILD.id}
              initialTabSection={tab === 'FIRST' ? undefined : tab}
              showNote={showNote}
              showStatus={showStatus}
              transitionState={ModalTransitionState.ENTERED}
              onClose={() => setOpen(false)}
            />
          ) : (
            <Button text="Show the profile again" onClick={() => setOpen(true)} />
          )}
        </DisplayNameStylesStoryContext>
      </WithLog>
    </VariantProviders>
  );
};

UserModalStory.displayName = 'UserModalStory';

const PopoutTriggerStory = () => {
  const data = useVariantData({ variant: 'regular', serverTag: true, badge: '6', badgeColors: '-1' });
  const ref = useRef<HTMLButtonElement>(null);
  const logged = useLoggedActions();
  return (
    <VariantProviders data={data} actions={logged.actions}>
      <WithLog log={logged.log}>
        <Popout
          targetElementRef={ref}
          position="right"
          renderPopout={({ closePopout }) => (
            <UserPopout
              user={data.user}
              currentUser={ME}
              guildId={GUILD.id}
              closePopout={closePopout}
              renderMessageInput={renderMessageInput}
            />
          )}
        >
          {(props) => <Button {...props} buttonRef={ref} text="Open the popout" />}
        </Popout>
      </WithLog>
    </VariantProviders>
  );
};

PopoutTriggerStory.displayName = 'PopoutTriggerStory';

const MessageAuthorStory = (props: VariantControlProps) => {
  const data = useVariantData(props);
  const message = useMemo(
    (): APIMessage => ({
      id: '1400000000000000001',
      channel_id: '1400000000000000002',
      guild_id: GUILD.id,
      type: 0,
      content: `Click my name or avatar, or this mention: <@${data.user.id}>`,
      author: data.user,
      timestamp: '2026-06-01T12:00:00.000Z',
      edited_timestamp: null,
      mentions: [data.user],
      attachments: [],
      embeds: [],
    }),
    [data],
  );
  const logged = useLoggedActions();
  return (
    <VariantProviders data={data} actions={logged.actions}>
      <div style={{ width: '100%', maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <ChatList>
          <MessageListItem message={message}>
            <Message
              message={message}
              renderMarkdown={renderMessageMarkdown}
              resolvers={{
                resolveChannel: (id) =>
                  id === message.channel_id ? { id, type: 0, guild_id: GUILD.id, name: 'general' } : null,
              }}
            />
          </MessageListItem>
        </ChatList>
        {logged.log}
      </div>
    </VariantProviders>
  );
};

MessageAuthorStory.displayName = 'MessageAuthorStory';

const DIRECT_PROFILE: APIUserProfile = {
  user: { ...BASE_USER, primary_guild: PRIMARY_GUILD },
  user_profile: {
    bio: 'Everything here comes from **props**: no resolvers.',
    pronouns: 'they/them',
    theme_colors: [3447003, 11127295],
    collectibles: [{ type: 1, sku_id: STORY_EFFECT_SKU }],
  },
  premium_type: 2,
  badges: BADGES,
  connected_accounts: [{ type: 'github', id: '1', name: 'wumpus', verified: true }],
  guild_member: { nick: 'Wumpy', roles: [], joined_at: '2021-05-01T00:00:00.000Z' },
};

/** The assets stay local; every other piece of data is a prop. */
const ASSET_RESOLVERS: MessageResolvers = {
  ...DECORATION_RESOLVERS,
  getBannerURL: () => STORY_BANNER,
  getActivityAssetURL: storyActivityAssetURL,
  getApplicationIconURL: () => `${ASSETS}/icon.png`,
};

/** Opens the full profile on the modal stack, with the story's resolvers and actions. */
const OpenProfileButton = ({ options }: { options: OpenUserProfileModalOptions }) => {
  const openProfile = useOpenUserProfileModal();
  return <Button text="Open the full profile" onClick={() => openProfile(options)} />;
};

OpenProfileButton.displayName = 'OpenProfileButton';

const DirectPropsStory = ({
  activity,
  status,
  note,
  relationshipType,
  effect,
  decoration,
  showNote,
  showStatus,
  actions,
  frame,
  widgets,
}: {
  showNote: boolean;
  showStatus: boolean;
  actions: boolean;
  activity: ActivityKind | 'none';
  status: 'online' | 'idle' | 'dnd' | 'offline';
  note: string;
  relationshipType: string;
  effect: boolean;
  decoration: boolean;
} & DecorationProps) => {
  const [now] = useState(() => Date.now());
  const activities = useMemo((): APIActivity[] => {
    const custom: APIActivity = {
      id: 'custom',
      type: ActivityTypes.CUSTOM_STATUS,
      name: 'Custom Status',
      state: 'Set from props',
      emoji: { name: '✨' },
    };
    return activity === 'none' ? [custom] : [custom, buildActivity(activity, now)];
  }, [activity, now]);
  const dataProps = {
    profile: DIRECT_PROFILE,
    presence: { status, client_status: { desktop: status } },
    activities,
    note,
    relationshipType: Number(relationshipType) as never,
    guild: GUILD,
    roles: GUILD.roles!,
    mutualGuilds: [{ ...GUILD, nick: 'Wumpy' }],
    mutualFriends: [
      {
        ...ME,
        primary_guild: storyPrimaryGuild(String(GuildTagBadgePresets.HEART), '0', 'ME'),
        presence: { status: 'idle' as const, activities: [buildActivity('listening', now)] },
      },
    ],
    memberSince: new Date('2017-04-07T00:00:00.000Z'),
    profileEffect: effect ? STORY_EFFECT : null,
    avatarDecoration: decoration ? { asset: 'a_decoration', sku_id: '1144308439720394944' } : null,
    profileFrame: frame ? STORY_FRAME : null,
    widgets: widgets === 'none' ? [] : widgets === 'all' ? Object.values(STORY_WIDGETS) : [STORY_WIDGETS[widgets]!],
    widgetGames: Object.fromEntries(STORY_GAMES.map((game) => [game.id, game])),
    widgetApplications: STORY_APPLICATIONS,
  };
  const logged = useLoggedActions();
  return (
    <MessageResolversContext.Provider value={ASSET_RESOLVERS}>
      <MessageMarkdownRendererContext.Provider value={renderMessageMarkdown}>
        <UserProfileActionsContext.Provider value={actions ? logged.actions : NO_ACTIONS}>
          <WithLog log={logged.log}>
            <UserPopout
              {...dataProps}
              user={BASE_USER}
              currentUser={ME}
              guildId={GUILD.id}
              showNote={showNote}
              showStatus={showStatus}
              renderMessageInput={actions ? renderMessageInput : undefined}
            />
            <OpenProfileButton
              options={{ ...dataProps, user: BASE_USER, currentUser: ME, guildId: GUILD.id, showNote, showStatus }}
            />
          </WithLog>
        </UserProfileActionsContext.Provider>
      </MessageMarkdownRendererContext.Provider>
    </MessageResolversContext.Provider>
  );
};

DirectPropsStory.displayName = 'DirectPropsStory';

const GuildTagStory = ({ tag, badge, badgeColors }: { tag: string } & BadgeControlProps) => {
  const logged = useLoggedActions();
  return (
    <MessageResolversContext.Provider value={{}}>
      <UserProfileActionsContext.Provider value={logged.actions}>
        <WithLog log={logged.log}>
          <UserGuildTag primaryGuild={storyPrimaryGuild(badge, badgeColors, tag)} textVariant="body-xs/normal" />
        </WithLog>
      </UserProfileActionsContext.Provider>
    </MessageResolversContext.Provider>
  );
};

GuildTagStory.displayName = 'GuildTagStory';

const GuildTagBadgesStory = ({ badgeColors, size }: { badgeColors: string; size: string }) => {
  const logged = useLoggedActions();
  return (
    <MessageResolversContext.Provider value={{}}>
      <UserProfileActionsContext.Provider value={logged.actions}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {logged.log}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
            {badgeOptions.map(({ label, value }) => (
              <div key={value} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserGuildTag
                  primaryGuild={storyPrimaryGuild(value, badgeColors, 'WUMP')}
                  textVariant="body-xs/normal"
                />
                <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                  {value} {label}
                </span>
              </div>
            ))}
          </div>
          <GuildTagBadgeGrid
            size={Number(size)}
            colors={[badgeColors === '-1' ? null : (GUILD_TAG_BADGE_COLOR_PRESETS[Number(badgeColors)] ?? null)]}
          />
        </div>
      </UserProfileActionsContext.Provider>
    </MessageResolversContext.Provider>
  );
};

GuildTagBadgesStory.displayName = 'GuildTagBadgesStory';

const WIDGET_STORY_DATA = withDecorations(buildVariant('regular', null), { frame: true, widgets: 'all' });

/** The widgets on their own: the Board tab's cards and the popout's previews, in profile surfaces. */
const ProfileWidgetsStory = ({ widgets, actions }: { widgets: string; actions: boolean }) => {
  const logged = useLoggedActions();
  const list = widgets === 'all' ? Object.values(STORY_WIDGETS) : [STORY_WIDGETS[widgets]!];
  const user = WIDGET_STORY_DATA.user;
  return (
    <VariantProviders data={WIDGET_STORY_DATA} actions={actions ? logged.actions : NO_ACTIONS}>
      <WithLog log={logged.log}>
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <UserProfileThemeContainer userId={user.id} displayProfile={null} themeType="MODAL_V2">
            <div style={{ width: 432, height: 640, display: 'flex' }}>
              <UserProfileWidgetsTab widgets={list} user={user} userName="Wumpus" />
            </div>
          </UserProfileThemeContainer>
          <UserProfileThemeContainer userId={user.id} displayProfile={null} themeType="POPOUT">
            <div style={{ width: 268, padding: 16 }}>
              <UserProfileStackedWidgetPreviews widgets={list} user={user} onOpenWidgets={() => {}} />
            </div>
          </UserProfileThemeContainer>
        </div>
      </WithLog>
    </VariantProviders>
  );
};

ProfileWidgetsStory.displayName = 'ProfileWidgetsStory';

/** A frame around a popout-sized box. */
const ProfileFrameStory = ({ modal }: { modal: boolean }) => (
  <VariantProviders data={WIDGET_STORY_DATA} actions={NO_ACTIONS}>
    <div style={{ padding: '80px 60px' }}>
      <UserProfileThemeContainer
        userId={WIDGET_STORY_DATA.user.id}
        displayProfile={null}
        themeType={modal ? 'MODAL_V2' : 'POPOUT'}
        profileFrame={STORY_FRAME}
      >
        <div style={{ width: modal ? 400 : 300, height: modal ? 720 : 440 }} />
        <ProfileFrame frame={STORY_FRAME} fadeIn={false} isPreview />
      </UserProfileThemeContainer>
    </div>
  </VariantProviders>
);

ProfileFrameStory.displayName = 'ProfileFrameStory';

const MODAL_TABS = [
  { label: 'First tab', value: 'FIRST' },
  { label: 'Board (widgets)', value: 'WIDGETS' },
  { label: 'Activity', value: 'ACTIVITY' },
  { label: 'Mutual Friends', value: 'MUTUAL_FRIENDS' },
  { label: 'Mutual Servers', value: 'MUTUAL_GUILDS' },
];

const fixtureOptions = Object.keys(fixtures).map((name) => ({ label: name, value: name }));
const variantOptions = Object.entries(VARIANTS).map(([value, label]) => ({ label, value }));

const userProfile: StoryGroup = {
  title: 'User Profile',
  stories: [
    {
      name: 'User Popout',
      id: 'user-popout',
      component: UserPopoutStory,
      docs: 'The popout from a user’s name or avatar. Its data comes from the resolvers (getUserProfile, getUserPresence…) and its buttons call the UserProfileActions.',
      controls: {
        ...variantControls('regular', false),
        // A webhook's popout has no server details, buttons or note.
        inGuild: {
          label: 'In a server',
          type: 'boolean',
          defaultValue: true,
          isVisible: ({ variant }) => variant !== 'webhook',
        },
        actions: {
          label: 'Actions',
          type: 'boolean',
          defaultValue: false,
          isVisible: ({ variant }) => variant !== 'webhook',
        },
        showNote: {
          label: 'Note',
          type: 'boolean',
          defaultValue: true,
          isVisible: ({ variant, actions }) => variant !== 'webhook' && actions === true,
        },
        showStatus: {
          label: 'Online status',
          type: 'boolean',
          defaultValue: true,
          isVisible: ({ variant }) => variant !== 'webhook',
        },
        ...getDisplayNameStylesControls(),
        ...DECORATION_CONTROLS,
      },
    },
    {
      name: 'Popout Trigger',
      id: 'user-popout-trigger',
      component: PopoutTriggerStory,
      docs: 'UserPopout inside a Popout, as Message opens it from an author.',
    },
    {
      name: 'Message Author',
      id: 'user-popout-message',
      component: MessageAuthorStory,
      docs: 'A message whose author wears a server tag (the Avatar decoration variant adds a decoration around the avatar). With getUserProfile in the resolvers, clicking the name, the avatar or a mention of the author opens the built-in UserPopout.',
      controls: variantControls('regular', true),
    },
    {
      name: 'User Profile Modal',
      id: 'user-modal',
      component: UserModalStory,
      docs: 'The full profile. Apps open it with openUserProfileModal; it’s rendered in place here. Widgets get a Board tab, which the profile opens on.',
      controls: {
        ...variantControls('regular', false),
        tab: {
          label: 'Tab',
          type: 'select',
          defaultValue: 'FIRST',
          options: MODAL_TABS,
          // Apps and webhooks have no friends tab; the Board tab needs widgets.
          getOptions: ({ variant, widgets }) =>
            MODAL_TABS.filter(
              ({ value }) =>
                (canWearServerTag(variant) || value !== 'MUTUAL_FRIENDS') &&
                (value !== 'WIDGETS' || (widgets !== 'none' && canWearServerTag(variant))),
            ),
        },
        actions: { label: 'Actions', type: 'boolean', defaultValue: false },
        showNote: {
          label: 'Note section',
          type: 'boolean',
          defaultValue: true,
          isVisible: ({ actions }) => actions === true,
        },
        showStatus: { label: 'Online status', type: 'boolean', defaultValue: true },
        ...getDisplayNameStylesControls(),
        ...DECORATION_CONTROLS,
      },
    },
    {
      name: 'Data From Props',
      id: 'user-profile-props',
      component: DirectPropsStory,
      docs: 'UserPopout, UserProfileModal and openUserProfileModal (useOpenUserProfileModal here) take the profile, presence, activities, note, relationship, server, roles, mutuals, Member Since, profile effect, avatar decoration, profile frame and widgets (with their games and apps) as props; a prop left out falls back to its resolver. showNote hides the note and showStatus the online status. Only the image URLs come from resolvers here.',
      controls: {
        activity: {
          label: 'Activity',
          type: 'select',
          defaultValue: 'playing',
          options: [
            ...Object.entries(ACTIVITY_KINDS).map(([value, label]) => ({ label, value })),
            { label: 'None', value: 'none' },
          ],
        },
        showStatus: { label: 'Online status', type: 'boolean', defaultValue: true },
        status: {
          label: 'Status',
          type: 'select',
          defaultValue: 'online',
          isVisible: ({ showStatus }) => showStatus === true,
          options: [
            { label: 'Online', value: 'online' },
            { label: 'Idle', value: 'idle' },
            { label: 'Do Not Disturb', value: 'dnd' },
            { label: 'Offline', value: 'offline' },
          ],
        },
        relationshipType: {
          label: 'Relationship',
          type: 'select',
          defaultValue: '0',
          options: [
            { label: 'None', value: '0' },
            { label: 'Friend', value: '1' },
            { label: 'Incoming request', value: '3' },
            { label: 'Outgoing request', value: '4' },
          ],
        },
        effect: { label: 'Profile effect', type: 'boolean', defaultValue: true },
        decoration: { label: 'Avatar decoration', type: 'boolean', defaultValue: true },
        ...DECORATION_CONTROLS,
        showNote: { label: 'Note', type: 'boolean', defaultValue: true },
        note: {
          label: 'Note text',
          type: 'text',
          defaultValue: 'Met at the build contest',
          isVisible: ({ showNote }) => showNote === true,
        },
        actions: { label: 'Actions', type: 'boolean', defaultValue: false },
      },
    },
    {
      name: 'Profile Widgets',
      id: 'user-profile-widgets',
      component: ProfileWidgetsStory,
      docs: 'Profile widgets: the Board tab (UserProfileWidgetsTab, a ProfileWidget each) and the popout’s previews (UserProfileStackedWidgetPreviews). Games come from getWidgetGame or the widgetGames prop, apps from getWidgetApplication, getApplicationWidgetConfig and getApplicationIdentity or widgetApplications. With actions, covers and names open onOpenGameProfile and widgets get a Report Widget menu.',
      controls: {
        widgets: { label: 'Widgets', type: 'select', defaultValue: 'all', options: WIDGET_OPTIONS.slice(1) },
        actions: { label: 'Actions', type: 'boolean', defaultValue: true },
      },
    },
    {
      name: 'Profile Frame',
      id: 'user-profile-frame',
      component: ProfileFrameStory,
      docs: 'ProfileFrame: a frame collectible’s layers (getProfileFrame or the profileFrame prop) around a profile surface. Profiles hide it on short windows (under 481px for popouts, 786px for the modal).',
      controls: { modal: { label: 'Modal size', type: 'boolean', defaultValue: false } },
    },
    {
      name: 'Server Tag',
      id: 'guild-tag',
      component: GuildTagStory,
      docs: 'A user’s server tag (primary_guild), as profiles and message headers show it. A badge_preset draws one of the client’s preset badges, tinted with badge_color_primary and badge_color_secondary, without loading anything; a badge hash loads from the CDN (or getGuildTagBadgeURL).',
      controls: { tag: { label: 'Tag', type: 'text', defaultValue: 'WUMP' }, ...BADGE_CONTROLS },
    },
    {
      name: 'Server Tag Badges',
      id: 'guild-tag-badges',
      component: GuildTagBadgesStory,
      docs: 'Every preset badge a server can pick for its tag (GuildTagBadgePresets), in a tag chip and on its own, with the client’s color pairs.',
      controls: {
        badgeColors: BADGE_CONTROLS.badgeColors,
        size: {
          label: 'Size',
          type: 'select',
          defaultValue: '32',
          options: ['12', '14', '16', '24', '32', '36'].map((value) => ({ label: `${value}px`, value })),
        },
      },
    },
    {
      name: 'Popout Fixtures',
      id: 'user-popout-fixture',
      component: UserPopoutFixture,
      docs: 'The payloads scripts/compare-messages.mjs renders with Discord’s modules.',
      controls: {
        fixture: { label: 'Fixture', type: 'select', defaultValue: fixtureOptions[0]?.value, options: fixtureOptions },
      },
    },
    {
      name: 'Modal Fixtures',
      id: 'user-modal-fixture',
      component: UserModalFixture,
      docs: 'The payloads scripts/compare-messages.mjs renders with Discord’s modules.',
      controls: {
        fixture: { label: 'Fixture', type: 'select', defaultValue: fixtureOptions[0]?.value, options: fixtureOptions },
      },
    },
  ],
};

export default userProfile;
