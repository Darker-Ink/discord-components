import { useMemo, useState, type ReactNode } from 'react';
import {
  GUILD_TAG_BADGE_COLOR_PRESETS,
  GuildProfileActionsContext,
  GuildProfilePopout,
  GuildProfilePopoutContainer,
  GuildTagBadgePresets,
  MediaContextProvider,
  Message,
  MessageListItem,
  MessageResolversContext,
  UserGuildTag,
  UserPopout,
  type APIGuildProfile,
  type APIGuildProfileError,
  type APIGuildProfileGame,
  type APIMessage,
  type APIProfileUser,
  type APIResolvedGuild,
  type APIUserPrimaryGuild,
  type APIUserProfile,
  type GuildProfileActions,
  type GuildProfileViewerState,
  type MessageResolvers,
} from '@discord-mana/messages';
import { renderMessageMarkdown } from '@discord-mana/markdown';
import type { StoryGroup } from '../../types';
import { ChatList } from './message';

const ASSETS = `${window.location.origin}/messages`;
const withAssets = <T,>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll('{{assets}}', ASSETS));

interface GuildProfileFixtureData {
  /** The profile; `null` for one that failed to load. */
  profile?: APIGuildProfile | null;
  /** The API error the profile failed with (50001: the server keeps it private). */
  error?: APIGuildProfileError;
  /** The profile is still loading. */
  loading?: boolean;
  /** The server's name for the error and private states. */
  name?: string;
  viewer?: GuildProfileViewerState;
  current_user?: APIProfileUser;
  /** The server as the viewer's server list has it (its features decide Adopt Tag). */
  guild?: APIResolvedGuild;
  asset_urls?: { icon?: string; banner?: string; games?: Record<string, string> };
  /** Image URLs for emojis by unicode emoji. */
  emoji_urls?: Record<string, string>;
  /** Renders this server tag, which opens the popout, instead of the popout. */
  tag?: APIUserPrimaryGuild;
}

const fixtureFiles = import.meta.glob<{ story: string; data: GuildProfileFixtureData }>(
  '../../../../../scripts/fixtures/guild-profile/*.json',
  { eager: true, import: 'default' },
);

const fixtures = Object.fromEntries(
  Object.entries(fixtureFiles)
    .map(
      ([file, fixture]) =>
        [
          `guild-profile/${file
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

const GUILD_ID = '1100000000000000000';

const emojiFile = (surrogate: string) =>
  [...surrogate]
    .map((char) => char.codePointAt(0)!.toString(16))
    .filter((code) => code !== 'fe0f')
    .join('-');

const BUNDLED_EMOJIS = new Set(['🔥', '🎉', '💖', '💯', '😂', '😄']);

const GAMES: APIGuildProfileGame[] = [
  { id: '1200000000000000001', name: 'Wumpus Kart', media: { icon: { type: 'hash', value: 'kart' } } },
  { id: '1200000000000000002', name: 'Nelly’s Quest', media: { icon: { type: 'hash', value: 'quest' } } },
  { id: '1200000000000000003', name: 'Clyde Royale', media: { icon: { type: 'hash', value: 'royale' } } },
];

const GAME_ICONS: Record<string, string> = {
  '1200000000000000001': `${ASSETS}/thumbnail.png`,
  '1200000000000000002': `${ASSETS}/square.png`,
  '1200000000000000003': `${ASSETS}/avatar.png`,
};

const BADGE_COLORS = GUILD_TAG_BADGE_COLOR_PRESETS[2];

const FULL_PROFILE: APIGuildProfile = {
  id: GUILD_ID,
  name: 'Wumpus Club',
  description: 'A cozy place for Wumpus fans to hang out, share art and play games together every weekend.',
  icon_hash: 'icon',
  custom_banner_hash: 'banner',
  online_count: 1234,
  member_count: 56789,
  brand_color_primary: null,
  visibility: 1,
  traits: [
    { label: 'Art', position: 0, emoji_name: 'tada' },
    { label: 'Games', position: 1, emoji_name: 'fire' },
    { label: 'Friendly', position: 2, emoji_name: 'sparkling_heart' },
    { label: 'Weekend events', position: 3 },
    { label: 'Memes', position: 4, emoji_name: 'joy' },
  ],
  game_application_ids: GAMES.map(({ id }) => id),
  game_activity: {
    '1200000000000000001': { activity_level: 2, activity_score: 90 },
    '1200000000000000002': { activity_level: 1, activity_score: 40 },
    '1200000000000000003': { activity_level: 1, activity_score: 10 },
  },
  games: GAMES,
  features: ['COMMUNITY', 'DISCOVERABLE', 'PARTNERED', 'GUILD_TAGS'],
  tag: 'WUMP',
  badge: GuildTagBadgePresets.LEAF,
  badge_color_primary: BADGE_COLORS?.primary,
  badge_color_secondary: BADGE_COLORS?.secondary,
  badge_hash: '7060786766c9c840eb3019e725d2b358',
  premium_subscription_count: 14,
  premium_tier: 2,
};

const MINIMAL_PROFILE: APIGuildProfile = {
  id: GUILD_ID,
  name: 'Wumpus Club',
  icon_hash: 'icon',
  online_count: 12,
  member_count: 48,
  features: ['GUILD_TAGS'],
  tag: 'WUMP',
  badge: GuildTagBadgePresets.LEAF,
  badge_color_primary: BADGE_COLORS?.primary,
  badge_color_secondary: BADGE_COLORS?.secondary,
  premium_subscription_count: 3,
  premium_tier: 1,
};

const PRIMARY_GUILD: APIUserPrimaryGuild = {
  identity_guild_id: GUILD_ID,
  identity_enabled: true,
  tag: 'WUMP',
  badge: '7060786766c9c840eb3019e725d2b358',
  badge_preset: GuildTagBadgePresets.LEAF,
  badge_color_primary: BADGE_COLORS?.primary,
  badge_color_secondary: BADGE_COLORS?.secondary,
};

const AUTHOR: APIProfileUser = {
  id: '300000000000000001',
  username: 'wumpus',
  global_name: 'Wumpus',
  discriminator: '0',
  avatar: null,
  avatar_url: `${ASSETS}/avatar.png`,
  primary_guild: PRIMARY_GUILD,
};

const VIEWERS: Record<string, GuildProfileViewerState> = {
  member: { isMember: true },
  invite: { inviteKey: 'wumpus' },
  discoverable: {},
  apply: { inviteKey: 'wumpus' },
  pending: { hasJoinRequest: true },
};

const VIEWER_OPTIONS = [
  { label: 'Member (Go to Server)', value: 'member' },
  { label: 'Invited (Join)', value: 'invite' },
  { label: 'Browsing (Join a discoverable server)', value: 'discoverable' },
  { label: 'Applicant (Apply to Join)', value: 'apply' },
  { label: 'Applied (View Application Status)', value: 'pending' },
];

const ASSET_RESOLVERS: MessageResolvers = {
  getGuildIconURL: () => `${ASSETS}/icon.png`,
  getGuildDiscoverySplashURL: () => `${ASSETS}/wide.png`,
  getGameIconURL: ({ game }) => GAME_ICONS[game.id] ?? null,
  getEmojiURL: ({ id, name }) =>
    id == null && name != null && BUNDLED_EMOJIS.has(name) ? `${ASSETS}/emoji/${emojiFile(name)}.svg` : null,
  getCurrentUser: () => ME,
};

const describeArgument = (value: unknown) =>
  typeof value === 'object' && value != null && 'name' in value ? String(value.name) : JSON.stringify(value);

const wait = () => new Promise((resolve) => setTimeout(resolve, 1000));

/** Every action, each writing its call under the story (the buttons settle after a second). */
const useLoggedActions = () => {
  const [log, setLog] = useState<string | null>(null);
  const actions = useMemo((): GuildProfileActions => {
    const record =
      (name: string, settle?: () => Promise<unknown>) =>
      (...args: unknown[]) => {
        setLog(`${name}(${args.map(describeArgument).join(', ')})`);
        return settle?.();
      };
    return {
      onGoToGuild: record('onGoToGuild', wait),
      onJoinGuild: record('onJoinGuild', wait),
      onApplyToJoin: record('onApplyToJoin', wait),
      onViewApplication: record('onViewApplication', wait),
      onAdoptTag: record('onAdoptTag', wait),
      onRetryGuildProfile: record('onRetryGuildProfile'),
      onCreateGuildTag: record('onCreateGuildTag'),
      onOpenGame: record('onOpenGame'),
      onOpenGuildBoosting: record('onOpenGuildBoosting'),
    };
  }, []);
  const element =
    log != null ? <code style={{ color: 'var(--text-muted)', fontSize: 12 }}>{`Called ${log}`}</code> : null;
  return { actions, log: element };
};

const StoryProviders = ({
  resolvers,
  actions,
  children,
}: {
  resolvers: MessageResolvers;
  actions: GuildProfileActions;
  children: ReactNode;
}) => (
  <MediaContextProvider>
    <MessageResolversContext.Provider value={resolvers}>
      <GuildProfileActionsContext.Provider value={actions}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>{children}</div>
      </GuildProfileActionsContext.Provider>
    </MessageResolversContext.Provider>
  </MediaContextProvider>
);

StoryProviders.displayName = 'GuildProfileStoryProviders';

const withoutFeature = (profile: APIGuildProfile, feature: string) => ({
  ...profile,
  features: (profile.features ?? []).filter((value) => value !== feature),
});

const buildProfile = ({
  viewer,
  banner,
  description,
  games,
  traits,
}: {
  viewer: string;
  banner: boolean;
  description: boolean;
  games: boolean;
  traits: boolean;
}): APIGuildProfile => {
  let profile: APIGuildProfile = {
    ...FULL_PROFILE,
    description: description ? FULL_PROFILE.description : '',
    traits: traits ? FULL_PROFILE.traits : [],
    game_application_ids: games ? FULL_PROFILE.game_application_ids : [],
  };
  // Only discoverable servers show their banner.
  if (!banner) profile = withoutFeature(profile, 'DISCOVERABLE');
  if (viewer === 'apply')
    profile = {
      ...profile,
      features: [
        ...(profile.features ?? []),
        'MEMBER_VERIFICATION_GATE_ENABLED',
        'MEMBER_VERIFICATION_MANUAL_APPROVAL',
      ],
    };
  return profile;
};

const PopoutStory = ({
  viewer,
  banner,
  description,
  games,
  traits,
}: {
  viewer: string;
  banner: boolean;
  description: boolean;
  games: boolean;
  traits: boolean;
}) => {
  const logged = useLoggedActions();
  const profile = useMemo(
    () => buildProfile({ viewer, banner, description, games, traits }),
    [viewer, banner, description, games, traits],
  );
  return (
    <StoryProviders resolvers={ASSET_RESOLVERS} actions={logged.actions}>
      <GuildProfilePopout guildId={GUILD_ID} profile={profile} viewerState={VIEWERS[viewer]} />
      {logged.log}
    </StoryProviders>
  );
};

PopoutStory.displayName = 'GuildProfilePopoutStory';

const MinimalStory = ({ brandColor }: { brandColor: string }) => {
  const logged = useLoggedActions();
  const profile = useMemo(
    () => ({ ...MINIMAL_PROFILE, brand_color_primary: brandColor === '' ? null : brandColor }),
    [brandColor],
  );
  return (
    <StoryProviders resolvers={ASSET_RESOLVERS} actions={logged.actions}>
      <GuildProfilePopout guildId={GUILD_ID} profile={profile} viewerState={VIEWERS.member} />
      {logged.log}
    </StoryProviders>
  );
};

MinimalStory.displayName = 'GuildProfileMinimalStory';

const ViewerStory = ({ viewer }: { viewer: string }) => {
  const logged = useLoggedActions();
  return (
    <StoryProviders resolvers={ASSET_RESOLVERS} actions={logged.actions}>
      <GuildProfilePopout guildId={GUILD_ID} profile={FULL_PROFILE} viewerState={VIEWERS[viewer]} />
      {logged.log}
    </StoryProviders>
  );
};

ViewerStory.displayName = 'GuildProfileViewerStory';

const STATES: Record<string, APIGuildProfileError | null | undefined> = {
  loading: undefined,
  private: { code: 50001, message: 'Missing Access' },
  error: null,
};

const StatesStory = ({ state, name }: { state: string; name: string }) => {
  const logged = useLoggedActions();
  const resolvers = useMemo(
    (): MessageResolvers => ({ ...ASSET_RESOLVERS, getGuildProfile: () => STATES[state] }),
    [state],
  );
  return (
    <StoryProviders resolvers={resolvers} actions={logged.actions}>
      <GuildProfilePopout guildId={GUILD_ID} name={name === '' ? undefined : name} />
      {logged.log}
    </StoryProviders>
  );
};

StatesStory.displayName = 'GuildProfileStatesStory';

const TriggerStory = ({ viewer }: { viewer: string }) => {
  const logged = useLoggedActions();
  return (
    <StoryProviders resolvers={ASSET_RESOLVERS} actions={logged.actions}>
      <GuildProfilePopoutContainer guildId={GUILD_ID} profile={FULL_PROFILE} viewerState={VIEWERS[viewer]}>
        {(props) => (
          <span>
            <UserGuildTag primaryGuild={PRIMARY_GUILD} disableGuildProfile />
            <button type="button" {...props} style={{ marginInlineStart: 8 }}>
              Open the server profile
            </button>
          </span>
        )}
      </GuildProfilePopoutContainer>
      {logged.log}
    </StoryProviders>
  );
};

TriggerStory.displayName = 'GuildProfileTriggerStory';

const useTagResolvers = (viewer: string) =>
  useMemo(
    (): MessageResolvers => ({
      ...ASSET_RESOLVERS,
      getGuildProfile: (guildId) => (guildId === GUILD_ID ? FULL_PROFILE : null),
      getGuildViewerState: () => VIEWERS[viewer],
      getUserProfile: (userId): APIUserProfile | null =>
        userId === AUTHOR.id
          ? {
              user: AUTHOR,
              user_profile: { bio: 'Click my server tag to see the server’s profile.', pronouns: 'they/them' },
              badges: [],
              connected_accounts: [],
            }
          : null,
      resolveUser: (id) => (id === AUTHOR.id ? AUTHOR : null),
    }),
    [viewer],
  );

const MESSAGE: APIMessage = {
  id: '1400000000000000001',
  channel_id: '1400000000000000002',
  type: 0,
  content: 'Click my server tag to see the server’s profile.',
  author: AUTHOR,
  timestamp: '2026-06-01T12:00:00.000Z',
  edited_timestamp: null,
  mentions: [],
  attachments: [],
  embeds: [],
};

const MessageTagStory = ({ viewer }: { viewer: string }) => {
  const logged = useLoggedActions();
  const resolvers = useTagResolvers(viewer);
  return (
    <StoryProviders resolvers={resolvers} actions={logged.actions}>
      <div style={{ width: 640, maxWidth: '100%' }}>
        <ChatList>
          <MessageListItem message={MESSAGE}>
            <Message message={MESSAGE} renderMarkdown={renderMessageMarkdown} />
          </MessageListItem>
        </ChatList>
      </div>
      {logged.log}
    </StoryProviders>
  );
};

MessageTagStory.displayName = 'GuildProfileMessageTagStory';

const UserPopoutTagStory = ({ viewer }: { viewer: string }) => {
  const logged = useLoggedActions();
  const resolvers = useTagResolvers(viewer);
  return (
    <StoryProviders resolvers={resolvers} actions={logged.actions}>
      <UserPopout user={AUTHOR} currentUser={ME} />
      {logged.log}
    </StoryProviders>
  );
};

UserPopoutTagStory.displayName = 'GuildProfileUserPopoutTagStory';

const GuildProfileFixture = ({ fixture }: { fixture: string }) => {
  const data = fixtures[fixture];
  const logged = useLoggedActions();
  // The reference has no game profiles, and its tag upsell is an experiment that's off.
  const { onOpenGame: _onOpenGame, onCreateGuildTag: _onCreateGuildTag, ...actions } = logged.actions;
  const resolvers = useMemo((): MessageResolvers | null => {
    if (data == null) return null;
    return {
      getGuildProfile: () => (data.loading === true ? undefined : (data.error ?? data.profile ?? null)),
      getGuildViewerState: () => data.viewer,
      getCurrentUser: () => data.current_user ?? ME,
      resolveGuild: (id) => (data.guild?.id === id ? data.guild : null),
      getGuildIconURL: () => data.asset_urls?.icon,
      getGuildDiscoverySplashURL: () => data.asset_urls?.banner,
      getGameIconURL: ({ game }) => data.asset_urls?.games?.[game.id],
      getEmojiURL: ({ id, name }) => (id == null && name != null ? (data.emoji_urls?.[name] ?? null) : null),
    };
  }, [data]);
  if (data == null || resolvers == null) return null;
  return (
    // The reference renderer has no window store, so the client considers its window unfocused.
    <MediaContextProvider isWindowFocused={false}>
      <MessageResolversContext.Provider value={resolvers}>
        <GuildProfileActionsContext.Provider value={actions}>
          {data.tag != null ? (
            <div style={{ height: 600 }}>
              <UserGuildTag primaryGuild={data.tag} textVariant="body-xs/normal" />
            </div>
          ) : (
            <GuildProfilePopout guildId={data.profile?.id ?? GUILD_ID} name={data.name} />
          )}
        </GuildProfileActionsContext.Provider>
      </MessageResolversContext.Provider>
    </MediaContextProvider>
  );
};

GuildProfileFixture.displayName = 'GuildProfileFixture';

const fixtureOptions = Object.keys(fixtures).map((name) => ({ label: name, value: name }));

const viewerControl = (defaultValue: string) => ({
  label: 'Viewer',
  type: 'select' as const,
  defaultValue,
  options: VIEWER_OPTIONS,
});

const guildProfile: StoryGroup = {
  title: 'Server Profile',
  stories: [
    {
      name: 'Server Profile Popout',
      id: 'guild-profile-popout',
      component: PopoutStory,
      docs: 'The popout a server tag opens (GuildProfilePopout), here with the profile as a prop. The button depends on the viewer (getGuildViewerState or viewerState) and only shows when its GuildProfileActions action is given. The banner only shows for DISCOVERABLE servers.',
      controls: {
        viewer: viewerControl('member'),
        banner: { label: 'Banner', type: 'boolean', defaultValue: true },
        description: { label: 'Description', type: 'boolean', defaultValue: true },
        games: { label: 'Games', type: 'boolean', defaultValue: true },
        traits: { label: 'Traits', type: 'boolean', defaultValue: true },
      },
    },
    {
      name: 'No Banner or Description',
      id: 'guild-profile-popout-minimal',
      component: MinimalStory,
      docs: 'Without a banner image the banner is a gradient of the server’s brand color, else of its icon’s main color.',
      controls: { brandColor: { label: 'Brand color', type: 'color', defaultValue: '' } },
    },
    {
      name: 'Member',
      id: 'guild-profile-popout-member',
      component: ViewerStory,
      docs: 'A member sees Go to Server (onGoToGuild), and the server’s name goes there too.',
      controls: { viewer: { ...viewerControl('member'), isVisible: () => false } },
    },
    {
      name: 'Non-Member',
      id: 'guild-profile-popout-join',
      component: ViewerStory,
      docs: 'Someone with an invite sees Join (onJoinGuild with the invite).',
      controls: { viewer: { ...viewerControl('invite'), isVisible: () => false } },
    },
    {
      name: 'Loading, Private and Failed',
      id: 'guild-profile-popout-states',
      component: StatesStory,
      docs: 'getGuildProfile returns undefined while the profile loads, an API error with code 50001 for a server that keeps its profile private, and null when it failed (Retry calls onRetryGuildProfile).',
      controls: {
        state: {
          label: 'State',
          type: 'select',
          defaultValue: 'private',
          options: [
            { label: 'Loading', value: 'loading' },
            { label: 'Private', value: 'private' },
            { label: 'Failed', value: 'error' },
          ],
        },
        name: { label: 'Server name', type: 'text', defaultValue: 'Wumpus Club' },
      },
    },
    {
      name: 'Popout Trigger',
      id: 'guild-profile-popout-trigger',
      component: TriggerStory,
      docs: 'GuildProfilePopoutContainer opens the popout from any trigger, to its right like the client.',
      controls: { viewer: viewerControl('invite') },
    },
    {
      name: 'From a Server Tag in a Message',
      id: 'guild-profile-from-message',
      component: MessageTagStory,
      docs: 'With getGuildProfile in the resolvers, the server tag next to an author’s name opens the server’s profile. An onOpenGuildProfile action replaces the popout.',
      controls: { viewer: viewerControl('invite') },
    },
    {
      name: 'From a Server Tag in a User Popout',
      id: 'guild-profile-from-user-popout',
      component: UserPopoutTagStory,
      docs: 'The server tag under a user’s name in their popout opens the server’s profile next to it.',
      controls: { viewer: viewerControl('member') },
    },
    {
      name: 'Fixtures',
      id: 'guild-profile-fixture',
      component: GuildProfileFixture,
      docs: 'The payloads scripts/compare-messages.mjs renders with Discord’s modules.',
      controls: {
        fixture: { label: 'Fixture', type: 'select', defaultValue: fixtureOptions[0]?.value, options: fixtureOptions },
      },
    },
  ],
};

export default guildProfile;
