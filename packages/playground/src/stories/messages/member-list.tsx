import { useMemo, useState, type ReactNode } from 'react';
import {
  EveryoneRoleRow,
  LinkedRoleIcon,
  MediaContextProvider,
  MemberListItem,
  MemberListItemPlaceholder,
  MembersGroup,
  MembersGroupIds,
  MessageResolversContext,
  NameWithRole,
  RoleCircle,
  RoleDot,
  RoleIcon,
  RolePill,
  RoleRow,
  RoleShieldIcon,
  getRoleColorString,
  getRoleColorStrings,
  useMessageResolvers,
  type APIActivity,
  type APIMemberListMember,
  type APIPresence,
  type APIProfileUser,
  type APIResolvedGuild,
  type APIRole,
  type MessageResolvers,
  type RoleLockReason,
  type RoleStyle,
} from '@discord-mana/messages';
import type { StoryGroup } from '../../types';
import {
  DisplayNameStylesStoryContext,
  displayNameStylesFromProps,
  getDisplayNameStylesControls,
} from './display-name-styles';

const ASSETS = `${window.location.origin}/messages`;
const withAssets = <T,>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll('{{assets}}', ASSETS));

const GUILD_ID = '1100000000000000000';

const ROLES: Record<string, APIRole> = {
  none: { id: '1300000000000000000', name: 'Member', color: 0, position: 1 },
  solid: { id: '1300000000000000001', name: 'Moderator', color: 0x3498db, position: 2, hoist: true },
  gradient: {
    id: '1300000000000000002',
    name: 'Sunset',
    color: 0xff1c90,
    colors: { primary_color: 0xff1c90, secondary_color: 0xffa149 },
    position: 3,
  },
  holographic: {
    id: '1300000000000000003',
    name: 'Holographic',
    color: 11127295,
    colors: { primary_color: 11127295, secondary_color: 16759788, tertiary_color: 16761760 },
    position: 4,
  },
  icon: { id: '1300000000000000004', name: 'Artist', color: 0x2ecc71, position: 5, icon: 'icon' },
  emoji: { id: '1300000000000000005', name: 'Fire Starter', color: 0xe67e22, position: 6, unicode_emoji: '🔥' },
  linked: {
    id: '1300000000000000006',
    name: 'Verified Gamer',
    color: 0x9b59b6,
    position: 7,
    tags: { guild_connections: null },
  },
};

const ROLE_COLOR_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Solid', value: 'solid' },
  { label: 'Gradient', value: 'gradient' },
  { label: 'Holographic', value: 'holographic' },
];

const ROLE_STYLE_OPTIONS = [
  { label: 'In names', value: 'username' },
  { label: 'Dot', value: 'dot' },
  { label: 'Hidden', value: 'hidden' },
];

const GUILD: APIResolvedGuild = {
  id: GUILD_ID,
  name: 'Wumpus Club',
  features: ['ENHANCED_ROLE_COLORS', 'ROLE_ICONS'],
};

const EMOJI_URLS: Record<string, string> = { '🔥': `${ASSETS}/emoji/1f525.svg`, '🎉': `${ASSETS}/emoji/1f389.svg` };
const EMOJI_NAMES: Record<string, string> = { '🔥': 'fire', '🎉': 'tada' };

const useStoryResolvers = (extra?: MessageResolvers) => {
  const outer = useMessageResolvers();
  return useMemo(
    (): MessageResolvers => ({
      ...outer,
      resolveGuild: (id) => (id === GUILD_ID ? GUILD : null),
      resolveRole: (id) => Object.values(ROLES).find((role) => role.id === id) ?? null,
      getRoleIconURL: () => `${ASSETS}/icon.png`,
      getEmojiURL: ({ id, name }) => (id == null && name != null ? (EMOJI_URLS[name] ?? null) : null),
      getEmojiName: ({ id, name }) => (id == null && name != null ? (EMOJI_NAMES[name] ?? null) : null),
      ...extra,
    }),
    [outer, extra],
  );
};

const StoryResolvers = ({ resolvers, children }: { resolvers?: MessageResolvers; children: ReactNode }) => {
  const value = useStoryResolvers(resolvers);
  return (
    <MediaContextProvider>
      <MessageResolversContext.Provider value={value}>{children}</MessageResolversContext.Provider>
    </MediaContextProvider>
  );
};

StoryResolvers.displayName = 'MemberListStoryResolvers';

const MemberListColumn = ({ children }: { children: ReactNode }) => (
  <div
    style={
      {
        width: 264,
        '--custom-member-list-width': '264px',
        background: 'var(--background-base-lower)',
        padding: '8px 0',
      } as React.CSSProperties
    }
  >
    {children}
  </div>
);

MemberListColumn.displayName = 'MemberListColumn';

const SUBTEXTS: Record<string, APIActivity[]> = {
  none: [],
  custom: [{ id: 'custom', type: 4, name: 'Custom Status', state: 'Building things', emoji: { name: '🔥' } }],
  emoji: [{ id: 'custom', type: 4, name: 'Custom Status', emoji: { name: '🎉' } }],
  playing: [{ id: 'game', type: 0, name: 'Block Builder', application_id: '1200000000000000001' }],
  spotify: [
    {
      id: 'spotify:1',
      type: 2,
      name: 'Spotify',
      details: 'Ocean Drive',
      state: 'Wumpus; Clyde',
      party: { id: 'spotify:100000000000000002' },
    },
  ],
  watching: [{ id: 'watch', type: 3, name: 'YouTube' }],
  streaming: [
    { id: 'stream', type: 1, name: 'Twitch', details: 'Speedrunning Block Builder', url: 'https://twitch.tv/wumpus' },
  ],
  competing: [{ id: 'compete', type: 5, name: 'Arena Cup' }],
  'custom-playing': [
    { id: 'custom', type: 4, name: 'Custom Status', state: 'Building things', emoji: { name: '🔥' } },
    { id: 'game', type: 0, name: 'Block Builder', application_id: '1200000000000000001' },
  ],
  multiple: [
    { id: 'game', type: 0, name: 'Block Builder', application_id: '1200000000000000001' },
    { id: 'spotify:1', type: 2, name: 'Spotify', state: 'Wumpus', party: { id: 'spotify:100000000000000002' } },
  ],
};

const SUBTEXT_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Custom status', value: 'custom' },
  { label: 'Custom status (emoji only)', value: 'emoji' },
  { label: 'Playing', value: 'playing' },
  { label: 'Listening to Spotify', value: 'spotify' },
  { label: 'Watching', value: 'watching' },
  { label: 'Streaming', value: 'streaming' },
  { label: 'Competing', value: 'competing' },
  { label: 'Custom status and playing', value: 'custom-playing' },
  { label: 'Two activities', value: 'multiple' },
  { label: 'In voice', value: 'voice' },
  { label: 'Sharing their screen', value: 'screen' },
];

const NAMEPLATE_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Crimson', value: 'crimson' },
  { label: 'Sky', value: 'sky' },
  { label: 'Violet', value: 'violet' },
  { label: 'Forest', value: 'forest' },
  { label: 'Lemon', value: 'lemon' },
  { label: 'Bubble Gum', value: 'bubble_gum' },
];

const STATUS_OPTIONS = [
  { label: 'Online', value: 'online' },
  { label: 'Idle', value: 'idle' },
  { label: 'Do Not Disturb', value: 'dnd' },
  { label: 'Offline', value: 'offline' },
];

const BOT_OPTIONS = [
  { label: 'User', value: 'user' },
  { label: 'App', value: 'bot' },
  { label: 'Verified app', value: 'verified' },
];

interface MemberStoryProps {
  name: string;
  nickname: string;
  status: APIPresence['status'];
  mobile: boolean;
  roleColor: string;
  roleStyle: RoleStyle;
  subtext: string;
  guildTag: boolean;
  bot: string;
  owner: boolean;
  boosting: boolean;
  decoration: boolean;
  nameplate: string;
  animatedNameplate: boolean;
  typing: boolean;
  selected: boolean;
  lostPermission: boolean;
  loading: boolean;
  popout: boolean;
  inServer?: boolean;
  [displayNameStylesControl: `displayName${string}`]: unknown;
}

const buildMember = ({
  name,
  nickname,
  status,
  mobile,
  roleColor,
  subtext,
  guildTag,
  bot,
  boosting,
  decoration,
  nameplate,
  ...props
}: MemberStoryProps) => {
  const user: APIProfileUser = {
    id: '100000000000000002',
    username: name.toLowerCase().replace(/[^a-z0-9_.]/g, '') || 'wumpus',
    global_name: name,
    discriminator: '0',
    avatar: null,
    avatar_url: `${ASSETS}/avatar.png`,
    bot: bot !== 'user',
    public_flags: bot === 'verified' ? 1 << 16 : 0,
    primary_guild: guildTag
      ? { identity_guild_id: GUILD_ID, identity_enabled: true, tag: 'WMPS', badge: null, badge_preset: 3 }
      : null,
    avatar_decoration_data: decoration
      ? { asset: 'a_6aeaf1d4e1dbc1fd4c6f14fb0ab2bbb5', sku_id: '1144058522808614923' }
      : null,
    display_name_styles: displayNameStylesFromProps(props),
    collectibles:
      nameplate !== 'none'
        ? {
            nameplate: {
              sku_id: '1349486948942745691',
              asset: 'nameplates/nameplates_v3/bonsai/',
              label: 'Bonsai',
              palette: nameplate,
            },
          }
        : null,
  };
  const member: APIMemberListMember = {
    nick: nickname !== '' ? nickname : null,
    roles: roleColor === 'none' ? [] : [ROLES[roleColor]!.id],
    premium_since: boosting ? '2024-03-14T00:00:00.000Z' : null,
  };
  const activities = SUBTEXTS[subtext] ?? [];
  const presence: APIPresence = {
    status,
    client_status: mobile ? { mobile: status } : { desktop: status },
    activities,
  };
  return { user, member, presence };
};

const MemberListItemStory = (props: MemberStoryProps) => {
  const { roleStyle, owner, typing, selected, lostPermission, loading, popout, subtext, animatedNameplate, inServer } =
    props;
  const { user, member, presence } = useMemo(() => buildMember(props), [props]);
  const [log, setLog] = useState<string | null>(null);
  const resolvers = useMemo(
    (): MessageResolvers => ({
      // The shop's art isn't reachable here: a still image, and a short clip that plays on hover.
      getNameplateURL: ({ format }) =>
        format === 'video' && animatedNameplate ? `${ASSETS}/gifv.mp4` : `${ASSETS}/wide.png`,
      ...(popout
        ? {
            getUserProfile: (userId) =>
              userId === user.id
                ? {
                    user,
                    guild_member: { ...member, roles: member.roles ?? [], joined_at: '2020-01-01T00:00:00.000Z' },
                  }
                : null,
            getUserPresence: (userId) => (userId === user.id ? presence : null),
          }
        : {}),
    }),
    [popout, user, member, presence, animatedNameplate],
  );
  return (
    <StoryResolvers resolvers={resolvers}>
      <DisplayNameStylesStoryContext enabled={props.displayNameStylesEnabled}>
        <MemberListColumn>
          <MemberListItem
            user={loading ? null : user}
            member={inServer !== false ? member : null}
            presence={presence}
            guildId={inServer !== false ? GUILD_ID : null}
            roleStyle={roleStyle}
            isOwner={owner}
            isTyping={typing}
            selected={selected ? true : undefined}
            lostPermissionTooltipText={lostPermission ? 'Cannot view this thread' : undefined}
            voiceChannel={
              subtext === 'voice' ? { id: '1400000000000000001', type: 2, name: 'Lounge', guild_id: GUILD_ID } : null
            }
            applicationStream={subtext === 'screen' ? { channelId: '1400000000000000001' } : null}
            onClick={popout ? undefined : () => setLog('onClick()')}
            onContextMenu={(event) => {
              event.preventDefault();
              setLog('onContextMenu()');
            }}
            onClickPremiumGuildIcon={() => setLog('onClickPremiumGuildIcon()')}
          />
        </MemberListColumn>
      </DisplayNameStylesStoryContext>
      {log != null && <code style={{ color: 'var(--text-muted)', fontSize: 12 }}>{`Called ${log}`}</code>}
    </StoryResolvers>
  );
};

MemberListItemStory.displayName = 'MemberListItemStory';

const MembersGroupStory = ({ title, count, roleIcon }: { title: string; count: number; roleIcon: boolean }) => (
  <StoryResolvers>
    <MemberListColumn>
      <MembersGroup
        id={roleIcon ? ROLES.icon!.id : MembersGroupIds.ONLINE}
        title={title}
        count={count}
        role={roleIcon ? ROLES.icon : null}
        guildId={GUILD_ID}
      />
    </MemberListColumn>
  </StoryResolvers>
);

MembersGroupStory.displayName = 'MembersGroupStory';

const SECTION_MEMBERS = [
  { name: 'Wumpus', roleColor: 'holographic', status: 'online', subtext: 'custom', owner: true },
  { name: 'Clyde', roleColor: 'solid', status: 'dnd', subtext: 'playing', bot: 'verified' },
  { name: 'Nelly', roleColor: 'gradient', status: 'idle', subtext: 'spotify', boosting: true },
  { name: 'Phibi', roleColor: 'none', status: 'offline', subtext: 'none' },
] as const;

const MembersSectionStory = () => {
  const rows = useMemo(
    () =>
      SECTION_MEMBERS.map((entry, index) => {
        const built = buildMember({
          name: entry.name,
          nickname: '',
          status: entry.status,
          mobile: false,
          roleColor: entry.roleColor,
          roleStyle: 'username',
          subtext: entry.subtext,
          guildTag: index === 0,
          bot: 'bot' in entry ? entry.bot : 'user',
          owner: false,
          boosting: 'boosting' in entry,
          decoration: false,
          nameplate: 'none',
          animatedNameplate: false,
          typing: false,
          selected: false,
          lostPermission: false,
          loading: false,
          popout: false,
        });
        return { ...built, user: { ...built.user, id: `10000000000000001${index}` }, owner: 'owner' in entry };
      }),
    [],
  );
  return (
    <StoryResolvers>
      <MemberListColumn>
        <MembersGroup id={MembersGroupIds.ONLINE} title="Online" count={3} guildId={GUILD_ID} />
        {rows.slice(0, 3).map(({ user, member, presence, owner }) => (
          <MemberListItem
            key={user.id}
            user={user}
            member={member}
            presence={presence}
            guildId={GUILD_ID}
            isOwner={owner}
          />
        ))}
        <MembersGroup id={MembersGroupIds.OFFLINE} title="Offline" count={1} guildId={GUILD_ID} />
        {rows.slice(3).map(({ user, member, presence }) => (
          <MemberListItem key={user.id} user={user} member={member} presence={presence} guildId={GUILD_ID} />
        ))}
        <MemberListItemPlaceholder />
      </MemberListColumn>
    </StoryResolvers>
  );
};

MembersSectionStory.displayName = 'MembersSectionStory';

const ROLE_OPTIONS = Object.keys(ROLES).map((key) => ({ label: ROLES[key]!.name, value: key }));

const RolePillStory = ({ role, roleStyle, enhanced }: { role: string; roleStyle: RoleStyle; enhanced: boolean }) => (
  <StoryResolvers>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxWidth: 268 }}>
      <RolePill
        role={ROLES[role]!}
        guild={enhanced ? GUILD : { id: GUILD_ID, features: [] }}
        roleStyle={roleStyle === 'dot' ? 'dot' : 'username'}
      />
    </div>
  </StoryResolvers>
);

RolePillStory.displayName = 'RolePillStory';

const RoleColorsStory = ({ role, roleStyle, name }: { role: string; roleStyle: RoleStyle; name: string }) => {
  const color = getRoleColorString(ROLES[role]!);
  const colors = getRoleColorStrings(ROLES[role]!);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <RoleDot color={color} colors={colors} name={ROLES[role]!.name} />
        <RoleDot color={color} colors={colors} name={ROLES[role]!.name} background={false} />
        <RoleCircle color={color} colors={colors} />
      </div>
      <div style={{ fontSize: 16, fontWeight: 500 }}>
        <NameWithRole
          name={name}
          colorString={color}
          colorStrings={colors}
          roleName={ROLES[role]!.name}
          roleStyle={roleStyle}
        />
      </div>
    </div>
  );
};

RoleColorsStory.displayName = 'RoleColorsStory';

const RoleIconsStory = ({ role, size }: { role: string; size: number }) => (
  <StoryResolvers>
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <RoleIcon name="Artist" src={`${ASSETS}/icon.png`} size={size} />
      <RoleIcon name="Fire Starter" unicodeEmoji={{ url: EMOJI_URLS['🔥']!, allNamesString: ':fire:' }} size={size} />
      <RoleShieldIcon role={ROLES[role]!} guild={GUILD} size={size} />
      <LinkedRoleIcon color={getRoleColorString(ROLES[role]!)} size={size} />
    </div>
  </StoryResolvers>
);

RoleIconsStory.displayName = 'RoleIconsStory';

interface RoleRowStoryProps {
  role: string;
  memberCount: number;
  locked: RoleLockReason | 'none';
  state: 'default' | 'dragging' | 'before' | 'after' | 'no-hover' | 'no-drag';
  enhanced: boolean;
}

const RoleRowStory = ({ role, memberCount, locked, state, enhanced }: RoleRowStoryProps) => {
  const [log, setLog] = useState<string | null>(null);
  const guild = enhanced ? GUILD : { id: GUILD_ID, features: ['ROLE_ICONS'] };
  return (
    <StoryResolvers>
      <div style={{ paddingInline: '32px 8px', maxWidth: 660 }}>
        <RoleRow
          role={ROLES[role]!}
          guild={guild}
          memberCount={memberCount}
          locked={locked === 'none' ? null : locked}
          isDragging={state === 'dragging'}
          dropIndicator={state === 'before' || state === 'after' ? state : null}
          disableHover={state === 'no-hover'}
          disableDrag={state === 'no-drag'}
          onClick={() => setLog('onClick()')}
          onClickMembers={() => setLog('onClickMembers()')}
          onContextMenu={(event) => {
            event.preventDefault();
            setLog('onContextMenu()');
          }}
        />
        <RoleRow role={ROLES.solid!} guild={guild} memberCount={12} onClick={() => setLog('onClick()')} />
      </div>
      {log != null && <code style={{ color: 'var(--text-muted)', fontSize: 12 }}>{`Called ${log}`}</code>}
    </StoryResolvers>
  );
};

RoleRowStory.displayName = 'RoleRowStory';

const EveryoneRoleRowStory = () => {
  const [log, setLog] = useState<string | null>(null);
  return (
    <div style={{ maxWidth: 660 }}>
      <EveryoneRoleRow role={{ name: '@everyone' }} onClick={() => setLog('onClick()')} />
      {log != null && <code style={{ color: 'var(--text-muted)', fontSize: 12 }}>{`Called ${log}`}</code>}
    </div>
  );
};

EveryoneRoleRowStory.displayName = 'EveryoneRoleRowStory';

interface FixtureEntry {
  component: string;
  user?: APIProfileUser | null;
  member?: APIMemberListMember | null;
  presence?: APIPresence | null;
  role?: string | APIRole;
  props?: Record<string, unknown>;
}

interface MemberListFixtureData extends FixtureEntry {
  guild?: APIResolvedGuild & { roles?: APIRole[] };
  rows?: FixtureEntry[];
  role_style?: RoleStyle;
  wrapper?: React.CSSProperties;
  emoji_urls?: Record<string, string>;
  emoji_names?: Record<string, string>;
}

const fixtureFiles = import.meta.glob<{ story: string; data: MemberListFixtureData }>(
  '../../../../../scripts/fixtures/member-list/*.json',
  { eager: true, import: 'default' },
);

const fixtures = Object.fromEntries(
  Object.entries(fixtureFiles)
    .map(
      ([file, fixture]) =>
        [
          `member-list/${file
            .split('/')
            .pop()!
            .replace(/\.json$/, '')}`,
          fixture.data,
        ] as const,
    )
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })),
);

const FixtureEntryView = ({ entry, data }: { entry: FixtureEntry; data: MemberListFixtureData }) => {
  const guild = data.guild;
  const role =
    typeof entry.role === 'string' ? guild?.roles?.find(({ id }) => id === entry.role) : (entry.role ?? undefined);
  const props = entry.props ?? {};
  switch (entry.component) {
    case 'MemberListItem':
      return (
        <MemberListItem
          user={entry.user ?? null}
          member={entry.member ?? null}
          presence={entry.presence ?? null}
          guildId={guild?.id}
          roleStyle={data.role_style}
          {...props}
        />
      );
    case 'MembersGroup': {
      const { id, title, count } = props as { id: string; title: string; count?: number };
      return (
        <MembersGroup
          id={id}
          title={title}
          count={count}
          guildId={guild?.id}
          role={guild?.roles?.find((item) => item.id === id)}
        />
      );
    }
    case 'RolePill':
      return <RolePill role={role!} guildId={guild?.id} roleStyle={data.role_style} {...props} />;
    case 'RoleDot':
      return <RoleDot {...(props as object)} />;
    case 'RoleCircle':
      return <RoleCircle {...(props as object)} />;
    case 'NameWithRole':
      return <NameWithRole name="" roleStyle={data.role_style} {...(props as object)} />;
    case 'RoleRow':
      return (
        <RoleRow
          role={role!}
          guildId={guild?.id}
          memberCount={0}
          onClick={() => {}}
          onClickMembers={() => {}}
          onContextMenu={() => {}}
          {...props}
        />
      );
    case 'EveryoneRoleRow':
      return <EveryoneRoleRow role={role!} onClick={() => {}} />;
    default:
      return null;
  }
};

FixtureEntryView.displayName = 'MemberListFixtureEntry';

const MemberListFixture = ({ fixture }: { fixture: string }) => {
  const raw = fixtures[fixture];
  const data = useMemo(() => (raw != null ? withAssets(raw) : null), [raw]);
  const resolvers = useMemo(
    (): MessageResolvers => ({
      resolveGuild: (id) => (data?.guild?.id === id ? data.guild : null),
      resolveRole: (id) => data?.guild?.roles?.find((role) => role.id === id) ?? null,
      getEmojiURL: ({ id, name }) => {
        const key = id ?? name;
        return key != null ? (data?.emoji_urls?.[key] ?? null) : null;
      },
      getEmojiName: ({ id, name }) => (id == null && name != null ? (data?.emoji_names?.[name] ?? null) : null),
    }),
    [data],
  );
  if (data == null) return null;
  const entries = data.rows ?? [data];
  return (
    // The reference renderer has no window store, so the client considers its window unfocused.
    <MediaContextProvider isWindowFocused={false}>
      <MessageResolversContext.Provider value={resolvers}>
        <div style={data.wrapper ?? ({ width: 264, '--custom-member-list-width': '264px' } as React.CSSProperties)}>
          {entries.map((entry, index) => (
            <FixtureEntryView key={index} entry={entry} data={data} />
          ))}
        </div>
      </MessageResolversContext.Provider>
    </MediaContextProvider>
  );
};

MemberListFixture.displayName = 'MemberListFixture';

const fixtureOptions = Object.keys(fixtures).map((name) => ({ label: name, value: name }));

const memberList: StoryGroup = {
  title: 'Member List',
  stories: [
    {
      name: 'Member List Item',
      id: 'member-list-item',
      component: MemberListItemStory,
      docs: 'MemberListItem takes the user, member and presence as the API sends them (else the resolveMember and getUserPresence resolvers). Role colors come from the member’s roles through resolveRole; gradients need ENHANCED_ROLE_COLORS on the server (resolveGuild). With getUserProfile in the resolvers, clicking opens the user popout to the left and the row stays selected while it’s open. Nameplates come from the member’s or the user’s collectibles, with their art from getNameplateURL (the CDN by default); they play while the row is hovered or selected.',
      controls: {
        name: { label: 'Display name', type: 'text', defaultValue: 'Wumpus' },
        nickname: { label: 'Server nickname', type: 'text', defaultValue: '' },
        status: { label: 'Status', type: 'select', defaultValue: 'online', options: STATUS_OPTIONS },
        mobile: { label: 'On mobile', type: 'boolean', defaultValue: false },
        roleColor: { label: 'Role color', type: 'select', defaultValue: 'holographic', options: ROLE_COLOR_OPTIONS },
        roleStyle: { label: 'Role color style', type: 'select', defaultValue: 'username', options: ROLE_STYLE_OPTIONS },
        subtext: { label: 'Subtext', type: 'select', defaultValue: 'custom', options: SUBTEXT_OPTIONS },
        guildTag: { label: 'Server tag', type: 'boolean', defaultValue: true },
        bot: { label: 'Account', type: 'select', defaultValue: 'user', options: BOT_OPTIONS },
        owner: { label: 'Server owner', type: 'boolean', defaultValue: true },
        boosting: { label: 'Boosting', type: 'boolean', defaultValue: true },
        decoration: { label: 'Avatar decoration', type: 'boolean', defaultValue: false },
        nameplate: { label: 'Nameplate', type: 'select', defaultValue: 'none', options: NAMEPLATE_OPTIONS },
        animatedNameplate: {
          label: 'Animated nameplate',
          type: 'boolean',
          defaultValue: true,
          isVisible: (props) => props.nameplate !== 'none',
        },
        typing: { label: 'Typing', type: 'boolean', defaultValue: false },
        selected: { label: 'Selected', type: 'boolean', defaultValue: false },
        lostPermission: { label: 'Lost access', type: 'boolean', defaultValue: false },
        loading: { label: 'Loading', type: 'boolean', defaultValue: false },
        popout: { label: 'User popout', type: 'boolean', defaultValue: true },
        inServer: { label: 'In a server', type: 'boolean', defaultValue: true },
        ...getDisplayNameStylesControls(),
      },
    },
    {
      name: 'Section Heading',
      id: 'members-group',
      component: MembersGroupStory,
      docs: 'MembersGroup is the heading above each group of the member list: a hoisted role (with its icon) or Online and Offline, with the member count.',
      controls: {
        title: { label: 'Title', type: 'text', defaultValue: 'Online' },
        count: { label: 'Count', type: 'number', defaultValue: 12 },
        roleIcon: { label: 'Role icon', type: 'boolean', defaultValue: false },
      },
    },
    {
      name: 'Composing a Section',
      id: 'members-section',
      component: MembersSectionStory,
      docs: 'Headings and rows compose into a member list of your own; MemberListItemPlaceholder stands in for members that are still loading.',
    },
    {
      name: 'Role Pill',
      id: 'role-pill',
      component: RolePillStory,
      docs: 'The role pill of profiles: the role’s color (a circle, or a dot with the dot role style), its name and its icon. Linked roles get a link icon.',
      controls: {
        role: { label: 'Role', type: 'select', defaultValue: 'holographic', options: ROLE_OPTIONS },
        roleStyle: { label: 'Role color style', type: 'select', defaultValue: 'username', options: ROLE_STYLE_OPTIONS },
        enhanced: { label: 'Enhanced role colors', type: 'boolean', defaultValue: true },
      },
    },
    {
      name: 'Role Colors',
      id: 'role-colors',
      component: RoleColorsStory,
      docs: 'RoleDot, RoleCircle and NameWithRole draw a role’s color or gradient; gradients animate on hover.',
      controls: {
        role: { label: 'Role', type: 'select', defaultValue: 'gradient', options: ROLE_OPTIONS },
        roleStyle: { label: 'Role color style', type: 'select', defaultValue: 'username', options: ROLE_STYLE_OPTIONS },
        name: { label: 'Name', type: 'text', defaultValue: 'Wumpus 🎉' },
      },
    },
    {
      name: 'Role Icons',
      id: 'role-icons',
      component: RoleIconsStory,
      docs: 'RoleIcon (an image or a unicode emoji), RoleShieldIcon (the role list’s shield for roles without an icon) and LinkedRoleIcon.',
      controls: {
        role: { label: 'Shield role', type: 'select', defaultValue: 'holographic', options: ROLE_OPTIONS },
        size: { label: 'Size', type: 'number', defaultValue: 24 },
      },
    },
    {
      name: 'Role Row',
      id: 'role-row',
      component: RoleRowStory,
      docs: 'A row of the server settings role list. Edit and More only show with onClick and onContextMenu; drag and drop is up to the app, the row only draws its states.',
      controls: {
        role: { label: 'Role', type: 'select', defaultValue: 'gradient', options: ROLE_OPTIONS },
        memberCount: { label: 'Members', type: 'number', defaultValue: 3 },
        locked: {
          label: 'Locked',
          type: 'select',
          defaultValue: 'none',
          options: [
            { label: 'No', value: 'none' },
            { label: 'Highest role', value: 'highest-role' },
            { label: 'Higher role', value: 'higher-role' },
          ],
        },
        state: {
          label: 'State',
          type: 'select',
          defaultValue: 'default',
          options: [
            { label: 'Default', value: 'default' },
            { label: 'Dragging', value: 'dragging' },
            { label: 'Drop above', value: 'before' },
            { label: 'Drop below', value: 'after' },
            { label: 'No hover', value: 'no-hover' },
            { label: 'No drag handle', value: 'no-drag' },
          ],
        },
        enhanced: { label: 'Enhanced role colors', type: 'boolean', defaultValue: true },
      },
    },
    {
      name: '@everyone Role Row',
      id: 'everyone-role-row',
      component: EveryoneRoleRowStory,
      docs: 'The Default Permissions card above the role list, which opens the @everyone role.',
    },
    {
      name: 'Fixtures',
      id: 'member-list-fixture',
      component: MemberListFixture,
      docs: 'The payloads scripts/compare-messages.mjs renders with Discord’s modules.',
      controls: {
        fixture: { label: 'Fixture', type: 'select', defaultValue: fixtureOptions[0]?.value, options: fixtureOptions },
      },
    },
  ],
};

export default memberList;
