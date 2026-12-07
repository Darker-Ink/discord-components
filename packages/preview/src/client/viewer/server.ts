import type {
  APIAvatarDecorationData,
  APIConnectedAccount,
  APIGuildProfile,
  APIMessage,
  APIPresence,
  APIProfileBadge,
  APIProfileGuild,
  APIProfileGuildMember,
  APIProfileUser,
  APIResolvedMember,
  APIResolvedRole,
  APIUserPrimaryGuild,
  APIUserProfile,
  MessageResolvers,
} from '@discord-mana/messages';
import type { ServerData } from '../../shared/api';
import { isHttpUrl } from '../../shared/urls';

// The viewer's stand-ins for the client's user, member, role, guild and presence stores, built from the preview's
// messages and its `members`, `roles` and `guild` (validated by the Worker, see shared/members.ts).

/** A `data.members` entry: a guild member with the optional profile and presence data of a fuller popout. */
interface PreviewMember {
  user: APIProfileUser;
  nick?: string | null;
  roles?: string[];
  joined_at?: string | null;
  avatar?: string | null;
  avatar_decoration_data?: APIAvatarDecorationData | null;
  bio?: string | null;
  pronouns?: string | null;
  banner?: string | null;
  accent_color?: number | null;
  theme_colors?: [number, number] | null;
  premium_type?: number | null;
  premium_since?: string | null;
  badges?: APIProfileBadge[];
  connected_accounts?: APIConnectedAccount[];
  presence?: APIPresence | null;
}

type PreviewGuild = APIProfileGuild & {
  icon?: string | null;
  description?: string | null;
  approximate_member_count?: number | null;
  approximate_presence_count?: number | null;
};

// Stands in for the server of previews that have members or roles but no `guild`: the client only shows
// nicknames and roles inside a server.
const UNNAMED_GUILD_ID = '0';

const hasGradient = (role: APIResolvedRole) => role.colors?.secondary_color != null;

/** Hand-written server tags may leave out the fields the API always sends. */
const fillPrimaryGuild = (primaryGuild: APIUserPrimaryGuild, guildId: string): APIUserPrimaryGuild => ({
  ...primaryGuild,
  identity_enabled: primaryGuild.identity_enabled ?? true,
  identity_guild_id: primaryGuild.identity_guild_id ?? guildId,
});

const withPrimaryGuild = (user: APIProfileUser, guildId: string) =>
  user.primary_guild != null && user.primary_guild.tag != null
    ? { ...user, primary_guild: fillPrimaryGuild(user.primary_guild, guildId) }
    : user;

/** An image field's own URL, or null for a hash (which the CDN default turns into a URL). */
const ownURL = (value: string | null | undefined) => (isHttpUrl(value) ? value : null);

/** The resolvers messages and popouts read users, members, roles, the server, presences and image URLs from. */
export const createServerResolvers = (
  messages: APIMessage[],
  server: ServerData,
  channelName: string | null,
): MessageResolvers => {
  const members = new Map<string, PreviewMember>();
  for (const member of (server.members ?? []) as PreviewMember[]) {
    if (!members.has(member.user.id)) members.set(member.user.id, member);
  }
  const roles = new Map<string, APIResolvedRole>();
  for (const role of (server.roles ?? []) as APIResolvedRole[]) if (!roles.has(role.id)) roles.set(role.id, role);

  const sentGuild = (server.guild ?? null) as PreviewGuild | null;
  const guild: PreviewGuild | null =
    sentGuild != null || members.size > 0 || roles.size > 0
      ? {
          id: UNNAMED_GUILD_ID,
          name: channelName ?? 'Server',
          ...sentGuild,
          roles: [...roles.values()],
          // Gradient roles only draw as gradients in servers with enhanced role colors.
          features:
            sentGuild?.features ?? ([...roles.values()].some(hasGradient) ? ['ENHANCED_ROLE_COLORS'] : undefined),
        }
      : null;
  const guildId = guild?.id ?? null;

  // Users as the messages show them (authors, mentions), with a member's `user` taking over.
  const users = new Map<string, APIProfileUser>();
  const channelIds = new Set<string>();
  const addUser = (user: APIProfileUser) => {
    if (!users.has(user.id)) users.set(user.id, user);
  };
  for (const message of messages) {
    channelIds.add(message.channel_id);
    addUser(message.author);
    for (const user of message.mentions ?? []) addUser(user);
    if (message.referenced_message != null) addUser(message.referenced_message.author);
  }
  for (const [id, member] of members) users.set(id, { ...users.get(id), ...member.user });
  if (guildId != null) for (const [id, user] of users) users.set(id, withPrimaryGuild(user, guildId));

  const resolveMember = (userId: string): APIResolvedMember | null => {
    const member = members.get(userId);
    if (member == null) return null;
    return {
      nick: member.nick ?? null,
      avatar: member.avatar ?? null,
      roles: member.roles ?? [],
      avatar_decoration_data: member.avatar_decoration_data ?? null,
    };
  };

  const getUserProfile = (userId: string, profileGuildId: string | null): APIUserProfile | null => {
    const user = users.get(userId);
    if (user == null) return null;
    const member = members.get(userId);
    // Users outside `members` get what their message author object holds, as the client shows a non-member.
    if (member == null) return { user };
    const guildMember: APIProfileGuildMember | null =
      profileGuildId != null && profileGuildId === guildId
        ? {
            user: { id: userId },
            nick: member.nick ?? null,
            avatar: member.avatar ?? null,
            roles: member.roles ?? [],
            joined_at: member.joined_at ?? '',
            avatar_decoration_data: member.avatar_decoration_data ?? null,
          }
        : null;
    return {
      user,
      user_profile: {
        bio: member.bio ?? null,
        pronouns: member.pronouns ?? null,
        banner: member.banner ?? user.banner ?? null,
        accent_color: member.accent_color ?? user.accent_color ?? null,
        theme_colors: member.theme_colors ?? null,
      },
      badges: member.badges ?? [],
      connected_accounts: member.connected_accounts ?? [],
      // The API only sends theme colors for Nitro profiles, which the client needs to draw them.
      premium_type: member.premium_type ?? (member.theme_colors != null ? 2 : null),
      premium_since: member.premium_since ?? null,
      guild_member: guildMember,
    };
  };

  // The profile a server tag opens: the preview's server, with the tag its members wear. Only a server the preview
  // sent has one; its counts default to the preview's members.
  const getGuildProfile = (id: string): APIGuildProfile | null => {
    if (sentGuild == null || guild == null || id !== guild.id) return null;
    const tag = [...users.values()]
      .map((user) => user.primary_guild)
      .find((primaryGuild) => primaryGuild?.identity_guild_id === id && primaryGuild.tag != null);
    const online = [...members.values()].filter(
      (member) => member.presence?.status != null && member.presence.status !== 'offline',
    ).length;
    return {
      id,
      name: guild.name,
      description: guild.description ?? null,
      icon_hash: guild.icon ?? null,
      online_count: guild.approximate_presence_count ?? online,
      member_count: guild.approximate_member_count ?? members.size,
      features: guild.features ?? [],
      tag: tag?.tag ?? null,
      badge: tag?.badge_preset ?? null,
      badge_color_primary: tag?.badge_color_primary ?? null,
      badge_color_secondary: tag?.badge_color_secondary ?? null,
      badge_hash: tag?.badge ?? null,
    };
  };

  return {
    resolveUser: (id) => users.get(id),
    resolveMember,
    resolveRole: (id) => roles.get(id),
    resolveGuild: (id) => (guild != null && id === guild.id ? guild : null),
    // The preview's channels are in its server; nobody can send messages in them.
    resolveChannel: (id) =>
      guildId != null && channelIds.has(id) ? { id, type: 0, guild_id: guildId, can_send_messages: false } : null,
    getUserProfile,
    getGuildProfile,
    getUserPresence: (userId) => members.get(userId)?.presence ?? null,
    // Only the creator's own http(s) URLs; hashes fall back to Discord's CDN (and no avatar to a default one).
    getAvatarURL: (user) => ownURL(user.avatar_url) ?? ownURL(user.avatar),
    getBannerURL: ({ banner }) => ownURL(banner),
    getGuildMemberAvatarURL: ({ avatar }) => ownURL(avatar),
    getAvatarDecorationURL: ({ decoration }) => ownURL(decoration.asset),
    getBadgeIconURL: (badge) => ownURL(badge.icon),
    getGuildTagBadgeURL: ({ badge }) => ownURL(badge),
    getGuildIconURL: ({ icon }) => ownURL(icon),
    getActivityAssetURL: ({ asset }) => ownURL(asset),
  };
};
