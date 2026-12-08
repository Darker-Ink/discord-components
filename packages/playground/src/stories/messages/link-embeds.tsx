import { useMemo, useState, type ReactNode } from 'react';
import {
  GuildProfileActionsContext,
  MediaContextProvider,
  Message,
  MessageListItem,
  RelationshipTypes,
  type APIGuildProfile,
  type APIGuildTemplate,
  type APIInvite,
  type APIInviteError,
  type APIMessage,
  type APIResolvedChannel,
  type APIUser,
  type BuildOverrideLinkMeta,
  type BuildOverrideTarget,
  type GuildProfileActions,
  type MessageActions,
  type MessageResolvers,
} from '@discord-mana/messages';
import { renderMessageMarkdown } from '@discord-mana/markdown';
import type { StoryGroup } from '../../types';
import { BASE_MESSAGE, ChatList } from './message';

const ASSETS = `${window.location.origin}/messages`;
const withAssets = <T,>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll('{{assets}}', ASSETS));

type Loading = 'loading';

/** What the link cards of a message read, as the fixtures under scripts/fixtures/link-embeds describe it. */
interface LinkEmbedData {
  message: Partial<APIMessage> & Pick<APIMessage, 'author' | 'content'>;
  invites?: Record<string, APIInvite | APIInviteError | null | Loading>;
  templates?: Record<string, APIGuildTemplate | null | Loading>;
  build_overrides?: Record<string, BuildOverrideLinkMeta | null | Loading>;
  current_build_override?: Record<string, BuildOverrideTarget> | null;
  current_user?: APIUser;
  /** Users the client's user store knows. */
  users?: APIUser[];
  /** Servers the viewer is in, with their roles there. */
  member_guilds?: Record<string, { roles?: string[] }>;
  /** Channels the viewer knows, e.g. a group DM they're in. */
  channels?: APIResolvedChannel[];
  friends?: string[];
  asset_urls?: {
    icon?: string;
    splash?: string;
    banner?: string;
    channel_icon?: string;
    games?: Record<string, string>;
  };
  markdown?: boolean;
}

const fixtureFiles = import.meta.glob<{ story: string; data: LinkEmbedData }>(
  '../../../../../scripts/fixtures/link-embeds/*.json',
  { eager: true, import: 'default' },
);

const fixtures = Object.fromEntries(
  Object.entries(fixtureFiles)
    .map(
      ([file, fixture]) =>
        [
          `link-embeds/${file
            .split('/')
            .pop()!
            .replace(/\.json$/, '')}`,
          withAssets(fixture.data),
        ] as const,
    )
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })),
);

const ME: APIUser = { id: '100000000000000001', username: 'me', global_name: 'Me', avatar: null, discriminator: '0' };

const settle = <T,>(value: T | Loading | undefined) => (value === 'loading' ? undefined : value);

const toResolvers = (data: LinkEmbedData): MessageResolvers => {
  const me = data.current_user ?? ME;
  return {
    getInvite: (code) => (data.invites != null && code in data.invites ? settle(data.invites[code]) : undefined),
    getGuildTemplate: (code) =>
      data.templates != null && code in data.templates ? settle(data.templates[code]) : undefined,
    getBuildOverride: (url) =>
      data.build_overrides != null && url in data.build_overrides ? settle(data.build_overrides[url]) : null,
    getCurrentBuildOverride: () => data.current_build_override ?? null,
    getCurrentUser: () => me,
    resolveUser: (id) => [data.message.author, me, ...(data.users ?? [])].find((user) => user.id === id),
    getGuildViewerState: (guildId) => {
      const membership = data.member_guilds?.[guildId];
      return membership != null ? { isMember: true, roles: membership.roles ?? [] } : null;
    },
    getRelationshipType: (userId) =>
      data.friends?.includes(userId) === true ? RelationshipTypes.FRIEND : RelationshipTypes.NONE,
    resolveChannel: (id) => data.channels?.find((channel) => channel.id === id),
    getGuildIconURL: () => data.asset_urls?.icon,
    getGuildSplashURL: () => data.asset_urls?.splash,
    getGuildDiscoverySplashURL: () => data.asset_urls?.banner,
    getGameIconURL: ({ game }) => data.asset_urls?.games?.[game.id],
    getChannelIconURL: () => data.asset_urls?.channel_icon,
  };
};

const wait = () => new Promise((resolve) => setTimeout(resolve, 1000));

const describeArgument = (value: unknown) =>
  typeof value === 'object' && value != null
    ? 'code' in value
      ? `{ code: ${JSON.stringify(value.code)} }`
      : 'username' in value
        ? String(value.username)
        : JSON.stringify(value).slice(0, 40)
    : JSON.stringify(value);

/** The link cards' actions, each writing its call under the story (buttons settle after a second). */
const TOO_MANY_GUILDS = { code: 30001, message: 'Maximum number of guilds reached (100)' };

const useLoggedActions = (enabled: boolean, acceptFails = false) => {
  const [log, setLog] = useState<string | null>(null);
  const actions = useMemo((): { message: Partial<MessageActions>; guildProfile: GuildProfileActions } => {
    if (!enabled) return { message: {}, guildProfile: {} };
    const record =
      (name: string, settleAfter?: () => Promise<unknown>) =>
      (...args: unknown[]) => {
        setLog(`${name}(${args.map(describeArgument).join(', ')})`);
        return settleAfter?.();
      };
    return {
      message: {
        onAcceptInvite: record('onAcceptInvite', () =>
          acceptFails ? wait().then(() => Promise.reject(TOO_MANY_GUILDS)) : wait(),
        ),
        onTransitionToInviteChannel: record('onTransitionToInviteChannel'),
        onOpenPrivateChannel: record('onOpenPrivateChannel'),
        onUseGuildTemplate: record('onUseGuildTemplate', wait),
        onApplyBuildOverride: record('onApplyBuildOverride', wait),
        onClearBuildOverride: record('onClearBuildOverride', wait),
        onOpenBuildOverrideLink: record('onOpenBuildOverrideLink'),
        onJoinHub: record('onJoinHub'),
      },
      guildProfile: { onGoToGuild: record('onGoToGuild'), onViewApplication: record('onViewApplication') },
    };
  }, [enabled, acceptFails]);
  const element =
    log != null ? <code style={{ color: 'var(--text-muted)', fontSize: 12 }}>{`Called ${log}`}</code> : null;
  return { actions, log: element };
};

const LinkEmbedMessage = ({
  data,
  actions,
  guildProfileActions = {},
  footer,
  renderCodedLinks,
}: {
  data: LinkEmbedData;
  actions?: Partial<MessageActions>;
  guildProfileActions?: GuildProfileActions;
  footer?: ReactNode;
  renderCodedLinks?: boolean;
}) => {
  const message = useMemo((): APIMessage => ({ ...BASE_MESSAGE, ...data.message }), [data]);
  const resolvers = useMemo(() => toResolvers(data), [data]);
  return (
    // The reference renderer has no window store, so the client considers its window unfocused.
    <MediaContextProvider isWindowFocused={false}>
      <GuildProfileActionsContext.Provider value={guildProfileActions}>
        <ChatList>
          <MessageListItem message={message}>
            <Message
              message={message}
              resolvers={resolvers}
              actions={actions}
              currentUserId={(data.current_user ?? ME).id}
              renderMarkdown={data.markdown === true ? renderMessageMarkdown : undefined}
              renderCodedLinks={renderCodedLinks}
            />
          </MessageListItem>
        </ChatList>
      </GuildProfileActionsContext.Provider>
      {footer}
    </MediaContextProvider>
  );
};

LinkEmbedMessage.displayName = 'LinkEmbedMessage';

const AUTHOR: APIUser & { avatar_url: string } = {
  id: '1000000000000000001',
  username: 'wumpus',
  global_name: 'Wumpus',
  avatar: null,
  discriminator: '0',
  avatar_url: `${ASSETS}/avatar.png`,
};

const GUILD_ID = '1100000000000000000';

const PROFILE: APIGuildProfile = {
  id: GUILD_ID,
  name: 'Wumpus Club',
  description: 'A cozy place for Wumpus fans to hang out, share art and play games together every weekend.',
  icon_hash: 'icon',
  custom_banner_hash: 'banner',
  online_count: 1234,
  member_count: 56789,
  visibility: 1,
  traits: [
    { label: 'Art', position: 0 },
    { label: 'Games', position: 1 },
    { label: 'Friendly', position: 2 },
  ],
  game_application_ids: ['1200000000000000001', '1200000000000000002'],
  games: [
    { id: '1200000000000000001', name: 'Wumpus Kart', media: { icon: { type: 'hash', value: 'kart' } } },
    { id: '1200000000000000002', name: 'Nelly’s Quest', media: { icon: { type: 'hash', value: 'quest' } } },
  ],
  features: ['COMMUNITY', 'DISCOVERABLE', 'PARTNERED'],
  premium_subscription_count: 14,
  premium_tier: 2,
};

const GUILD = {
  id: GUILD_ID,
  name: 'Wumpus Club',
  icon: 'icon',
  splash: 'splash',
  features: ['COMMUNITY', 'DISCOVERABLE', 'PARTNERED'],
  premium_subscription_count: 14,
  premium_tier: 2 as const,
};

const ASSET_URLS = {
  icon: `${ASSETS}/icon.png`,
  splash: `${ASSETS}/wide.png`,
  banner: `${ASSETS}/wide.png`,
  channel_icon: `${ASSETS}/square.png`,
  games: { '1200000000000000001': `${ASSETS}/thumbnail.png`, '1200000000000000002': `${ASSETS}/square.png` },
};

const ROLES = [
  { id: '1100000000000000010', name: 'Artist', color: 0xe67e22, position: 2 },
  { id: '1100000000000000011', name: 'Gamer', color: 0x3498db, position: 1 },
];

const ServerInviteStory = ({
  state,
  profile,
  roles,
  withActions,
  acceptFails,
}: {
  state: string;
  profile: string;
  roles: boolean;
  withActions: boolean;
  acceptFails: boolean;
}) => {
  const logged = useLoggedActions(withActions, acceptFails);
  const data = useMemo((): LinkEmbedData => {
    const invite: APIInvite = {
      code: 'wumpus',
      type: 0,
      guild: GUILD,
      channel: { id: '1200000000000000001', type: 0, name: 'general' },
      inviter: AUTHOR,
      approximate_member_count: 56789,
      approximate_presence_count: 1234,
      profile:
        profile === 'full'
          ? PROFILE
          : profile === 'short'
            ? { ...PROFILE, description: '', traits: [], games: [], game_application_ids: [] }
            : null,
      roles: roles ? ROLES : null,
    };
    const result: APIInvite | APIInviteError | null | Loading =
      state === 'loading' ? 'loading' : state === 'expired' ? null : state === 'banned' ? { code: 40007 } : invite;
    return {
      markdown: true,
      message: { author: AUTHOR, content: 'Come hang out with us! https://discord.gg/wumpus' },
      invites: { wumpus: result },
      member_guilds: state === 'joined' ? { [GUILD_ID]: { roles: [] } } : undefined,
      asset_urls: ASSET_URLS,
    };
  }, [state, profile, roles]);
  return (
    <LinkEmbedMessage
      data={data}
      actions={logged.actions.message}
      guildProfileActions={logged.actions.guildProfile}
      footer={logged.log}
    />
  );
};

ServerInviteStory.displayName = 'ServerInviteStory';

const CHANNEL_TYPES: Record<string, number> = { hub: 0, voice: 2, stage: 13 };

const ClassicInviteStory = ({ kind, joined, withActions }: { kind: string; joined: boolean; withActions: boolean }) => {
  const logged = useLoggedActions(withActions);
  const data = useMemo(
    (): LinkEmbedData => ({
      markdown: true,
      message: { author: AUTHOR, content: 'Hop in! https://discord.gg/lounge' },
      invites: {
        lounge: {
          code: 'lounge',
          type: 0,
          guild: { ...GUILD, features: kind === 'hub' ? ['HUB'] : GUILD.features },
          channel: {
            id: '1200000000000000002',
            type: CHANNEL_TYPES[kind] ?? 2,
            name: kind === 'hub' ? 'welcome' : 'Lounge',
          },
          inviter: AUTHOR,
          approximate_member_count: 56789,
          approximate_presence_count: 1234,
        },
      },
      member_guilds: joined ? { [GUILD_ID]: {} } : undefined,
      asset_urls: ASSET_URLS,
    }),
    [kind, joined],
  );
  return <LinkEmbedMessage data={data} actions={logged.actions.message} footer={logged.log} />;
};

ClassicInviteStory.displayName = 'ClassicInviteStory';

const FRIENDS: APIUser[] = [
  { id: '1000000000000000002', username: 'nelly', global_name: 'Nelly', avatar: null, discriminator: '0' },
  { id: '1000000000000000003', username: 'clyde', global_name: 'Clyde', avatar: null, discriminator: '0' },
];

const GroupDMInviteStory = ({
  joined,
  own,
  named,
  withActions,
}: {
  joined: boolean;
  own: boolean;
  named: boolean;
  withActions: boolean;
}) => {
  const logged = useLoggedActions(withActions);
  const data = useMemo((): LinkEmbedData => {
    const channel = {
      id: '1200000000000000003',
      type: 3,
      name: named ? 'Weekend Raid' : null,
      icon: 'icon',
      recipients: [AUTHOR, ...FRIENDS].map(({ id, username, global_name }) => ({ id, username, global_name })),
    };
    return {
      markdown: true,
      message: { author: AUTHOR, content: 'Join our group! https://discord.gg/raidgroup' },
      invites: { raidgroup: { code: 'raidgroup', type: 1, channel, inviter: AUTHOR } },
      channels: joined ? [{ id: channel.id, type: 3, name: channel.name, recipients: [AUTHOR, ...FRIENDS] }] : [],
      current_user: own ? AUTHOR : undefined,
      asset_urls: ASSET_URLS,
    };
  }, [joined, own, named]);
  return <LinkEmbedMessage data={data} actions={logged.actions.message} footer={logged.log} />;
};

GroupDMInviteStory.displayName = 'GroupDMInviteStory';

const FriendInviteStory = ({ friend, own, withActions }: { friend: boolean; own: boolean; withActions: boolean }) => {
  const logged = useLoggedActions(withActions);
  const data = useMemo(
    (): LinkEmbedData => ({
      markdown: true,
      message: { author: AUTHOR, content: 'Add me! https://discord.gg/wumpusfriend' },
      invites: { wumpusfriend: { code: 'wumpusfriend', type: 2, inviter: AUTHOR } },
      friends: friend ? [AUTHOR.id] : [],
      current_user: own ? AUTHOR : undefined,
    }),
    [friend, own],
  );
  return <LinkEmbedMessage data={data} actions={logged.actions.message} footer={logged.log} />;
};

FriendInviteStory.displayName = 'FriendInviteStory';

const TemplateStory = ({ state, usage, withActions }: { state: string; usage: number; withActions: boolean }) => {
  const logged = useLoggedActions(withActions);
  const data = useMemo(
    (): LinkEmbedData => ({
      markdown: true,
      message: { author: AUTHOR, content: 'Use my template: https://discord.new/wumpusclub' },
      templates: {
        wumpusclub:
          state === 'loading'
            ? 'loading'
            : state === 'invalid'
              ? null
              : {
                  code: 'wumpusclub',
                  name: 'Wumpus Club',
                  description: 'Channels and roles for a fan club.',
                  usage_count: usage,
                  serialized_source_guild: { name: 'Wumpus Club' },
                },
      },
    }),
    [state, usage],
  );
  return <LinkEmbedMessage data={data} actions={logged.actions.message} footer={logged.log} />;
};

TemplateStory.displayName = 'TemplateStory';

const BUILD_OVERRIDE_URL = 'https://discord.com/__development/link?s=signature.payload';
const BRANCH: BuildOverrideTarget = { type: 'branch', id: 'wumpus/new-feature' };
const ADS_MANAGER_URL =
  'https://dads.discord.tools/__development/link?s=c2lnbmF0dXJl.eyJ0YXJnZXRCdWlsZE92ZXJyaWRlIjogeyJkaXNjb3JkX2NhbXBhaWduX2J1aWxkZXIiOiB7InR5cGUiOiAiYnJhbmNoIiwgImlkIjogImFkcy9uZXctY2FtcGFpZ24tZmxvdyJ9fSwgImV4cGlyZXNBdCI6ICIyMDM4LTAxLTAxVDAwOjAwOjAwLjAwMFoifQ%3D%3D';

const BuildOverrideStory = ({ state, withActions }: { state: string; withActions: boolean }) => {
  const logged = useLoggedActions(withActions);
  const data = useMemo((): LinkEmbedData => {
    const meta: BuildOverrideLinkMeta = {
      targetBuildOverride: { discord_web: BRANCH },
      releaseChannel: null,
      validForUserIds: [],
      expiresAt: state === 'expired' ? 'Mon, 1 Jan 2024 00:00:00 GMT' : 'Mon, 1 Jan 2038 00:00:00 GMT',
    };
    return {
      markdown: true,
      message: {
        author: AUTHOR,
        content: `Try my branch: ${state === 'ads-manager' ? ADS_MANAGER_URL : BUILD_OVERRIDE_URL}`,
      },
      build_overrides: {
        [BUILD_OVERRIDE_URL]: state === 'loading' ? 'loading' : state === 'invalid' ? null : meta,
      },
      current_build_override: state === 'current' ? { discord_web: BRANCH } : null,
    };
  }, [state]);
  return <LinkEmbedMessage data={data} actions={logged.actions.message} footer={logged.log} />;
};

BuildOverrideStory.displayName = 'BuildOverrideStory';

const DisabledStory = () => {
  const data = useMemo(
    (): LinkEmbedData => ({
      message: {
        author: AUTHOR,
        content: 'No cards for these: https://discord.gg/wumpus https://discord.new/wumpusclub',
      },
      invites: { wumpus: 'loading' },
      templates: { wumpusclub: 'loading' },
    }),
    [],
  );
  return <LinkEmbedMessage data={data} renderCodedLinks={false} />;
};

DisabledStory.displayName = 'LinkEmbedsDisabledStory';

const LinkEmbedFixture = ({ fixture }: { fixture: string }) => {
  const data = fixtures[fixture];
  const noop = useMemo((): Partial<MessageActions> => {
    const accept = () => {};
    return {
      onAcceptInvite: accept,
      onTransitionToInviteChannel: accept,
      onOpenPrivateChannel: accept,
      onUseGuildTemplate: accept,
      onApplyBuildOverride: accept,
      onClearBuildOverride: accept,
      onJoinHub: accept,
    };
  }, []);
  if (data == null) return null;
  return (
    <LinkEmbedMessage
      data={data}
      actions={noop}
      guildProfileActions={{ onGoToGuild: () => {}, onOpenGuildBoosting: () => {} }}
    />
  );
};

LinkEmbedFixture.displayName = 'LinkEmbedFixture';

const actionsControl = { label: 'Actions', type: 'boolean' as const, defaultValue: true };
const fixtureOptions = Object.keys(fixtures).map((name) => ({ label: name, value: name }));

const linkEmbeds: StoryGroup = {
  title: 'Link Embeds',
  stories: [
    {
      name: 'Server Invite',
      id: 'link-embeds-server-invite',
      component: ServerInviteStory,
      docs: 'A message with an invite link (discord.gg/…, discord.com/invite/…) gets the invite card. getInvite returns the invite (undefined while it loads, null when it’s invalid or expired, { code: 40007 } when the viewer is banned). Servers show their profile; tall ones collapse until clicked. Members (getGuildViewerState) get Go to Server. Join needs onAcceptInvite, Go to Server onTransitionToInviteChannel.',
      controls: {
        state: {
          label: 'State',
          type: 'select',
          defaultValue: 'valid',
          options: [
            { label: 'Valid', value: 'valid' },
            { label: 'Joined', value: 'joined' },
            { label: 'Loading', value: 'loading' },
            { label: 'Invalid or expired', value: 'expired' },
            { label: 'Banned', value: 'banned' },
          ],
        },
        profile: {
          label: 'Profile',
          type: 'select',
          defaultValue: 'full',
          options: [
            { label: 'Full profile', value: 'full' },
            { label: 'Short profile', value: 'short' },
            { label: 'No profile (from the invite’s server)', value: 'none' },
          ],
        },
        roles: { label: 'Grants roles', type: 'boolean', defaultValue: false },
        withActions: actionsControl,
        acceptFails: {
          label: 'Joining fails',
          type: 'boolean',
          defaultValue: false,
          isVisible: (props) => props.withActions === true,
        },
      },
    },
    {
      name: 'Hub and Voice Invite',
      id: 'link-embeds-classic-invite',
      component: ClassicInviteStory,
      docs: 'Invites to Hubs and voice or stage channels keep the compact card: splash, icon, name (opens the server’s profile) and Join.',
      controls: {
        kind: {
          label: 'Invite to',
          type: 'select',
          defaultValue: 'voice',
          options: [
            { label: 'Voice channel', value: 'voice' },
            { label: 'Stage channel', value: 'stage' },
            { label: 'Hub', value: 'hub' },
          ],
        },
        joined: { label: 'Joined', type: 'boolean', defaultValue: false },
        withActions: actionsControl,
      },
    },
    {
      name: 'Group DM Invite',
      id: 'link-embeds-group-dm-invite',
      component: GroupDMInviteStory,
      docs: 'A group DM invite shows the group’s icon, name (or its members’ names), member count and avatars. The viewer is in the group when resolveChannel knows the channel.',
      controls: {
        joined: { label: 'Joined', type: 'boolean', defaultValue: false },
        own: { label: 'Sent by the viewer', type: 'boolean', defaultValue: false },
        named: { label: 'Named group', type: 'boolean', defaultValue: true },
        withActions: actionsControl,
      },
    },
    {
      name: 'Friend Invite',
      id: 'link-embeds-friend-invite',
      component: FriendInviteStory,
      docs: 'A friend link shows the inviter with Add Friend (onAcceptInvite), or Send a Message (onOpenPrivateChannel) when getRelationshipType says they’re already friends.',
      controls: {
        friend: { label: 'Already friends', type: 'boolean', defaultValue: false },
        own: { label: 'Sent by the viewer', type: 'boolean', defaultValue: false },
        withActions: actionsControl,
      },
    },
    {
      name: 'Server Template',
      id: 'link-embeds-server-template',
      component: TemplateStory,
      docs: 'A server template link (discord.new/…, discord.com/template/…) reads getGuildTemplate. View Template needs onUseGuildTemplate.',
      controls: {
        state: {
          label: 'State',
          type: 'select',
          defaultValue: 'valid',
          options: [
            { label: 'Valid', value: 'valid' },
            { label: 'Loading', value: 'loading' },
            { label: 'Invalid', value: 'invalid' },
          ],
        },
        usage: { label: 'Uses', type: 'number', defaultValue: 42, minValue: 0 },
        withActions: actionsControl,
      },
    },
    {
      name: 'Build Override',
      id: 'link-embeds-build-override',
      component: BuildOverrideStory,
      docs: 'The markdown renderer draws build override links (discord.com/__development/link?s=…) as this card in place of the link. getBuildOverride returns what the link applies; when it matches getCurrentBuildOverride the button clears it.',
      controls: {
        state: {
          label: 'State',
          type: 'select',
          defaultValue: 'valid',
          options: [
            { label: 'Valid', value: 'valid' },
            { label: 'Applied', value: 'current' },
            { label: 'Loading', value: 'loading' },
            { label: 'Expired', value: 'expired' },
            { label: 'Invalid', value: 'invalid' },
            { label: 'Ads Manager link', value: 'ads-manager' },
          ],
        },
        withActions: actionsControl,
      },
    },
    {
      name: 'Turned Off',
      id: 'link-embeds-disabled',
      component: DisabledStory,
      docs: 'renderCodedLinks={false} leaves the cards out.',
    },
    {
      name: 'Fixtures',
      id: 'link-embeds-fixtures',
      component: LinkEmbedFixture,
      docs: 'The payloads scripts/compare-messages.mjs renders with Discord’s modules.',
      controls: {
        fixture: { label: 'Fixture', type: 'select', defaultValue: fixtureOptions[0]?.value, options: fixtureOptions },
      },
    },
  ],
};

export default linkEmbeds;
