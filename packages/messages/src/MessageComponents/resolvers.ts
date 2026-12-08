import { createContext, useContext } from 'react';
import type { StatusType } from '@discord-mana/components';
import type { UserProfileResolvers } from '../UserProfile/resolvers';
import type { GuildProfileResolvers } from '../GuildProfile/resolvers';
import type { LinkEmbedResolvers } from '../CodedLinks/types';
import type { ForumPostResolvers } from '../ForumPost/resolvers';
import type { APIAvatarDecorationData, APIUserCollectibles, APIUserPrimaryGuild } from '../UserProfile/types';
import type { APIMessage } from '../Message/types';
import type { RoleResolvers } from '../Roles/types';
import type { NameplateResolvers } from '../Nameplate/assets';
import type { APIDisplayNameStyles } from '../DisplayNameStyles/displayNameStyles';

// Users, roles and channels the client reads from its stores. Apps pass resolvers (and the message's
// `resolved` data is used as a fallback) so selects, mentions and headers can show names, avatars and colors.

export interface APIResolvedUser {
  id: string;
  username: string;
  global_name?: string | null;
  discriminator?: string;
  avatar?: string | null;
  bot?: boolean;
  system?: boolean;
  /** Not part of the API: a ready-made avatar URL that wins over the CDN URL built from `avatar`. */
  avatar_url?: string;
  /** The server tag next to the name (messages, profiles). */
  primary_guild?: APIUserPrimaryGuild | null;
  avatar_decoration_data?: APIAvatarDecorationData | null;
  collectibles?: APIUserCollectibles | null;
  /** The font, effect and colors of the user's display name. */
  display_name_styles?: APIDisplayNameStyles | null;
}

export interface APIResolvedMember {
  nick?: string | null;
  avatar?: string | null;
  roles?: string[];
  /** The server's avatar decoration, which wins over the user's. */
  avatar_decoration_data?: APIAvatarDecorationData | null;
  /** The server's display name styles, which win over the user's. */
  display_name_styles?: APIDisplayNameStyles | null;
}

export interface APIResolvedRole {
  id: string;
  name: string;
  color: number;
  /** Gradient role colors; markdown role mentions draw them when the server has enhanced role colors. */
  colors?: { primary_color: number; secondary_color?: number | null; tertiary_color?: number | null } | null;
  position?: number;
  icon?: string | null;
  unicode_emoji?: string | null;
}

export interface APIResolvedChannel {
  id: string;
  name?: string | null;
  type: number;
  parent_id?: string | null;
  /** The channel's server; markdown channel mentions show the server for channels of other servers. */
  guild_id?: string | null;
  nsfw?: boolean;
  /** Channel flags (media channels, spoiler channels). */
  flags?: number;
  /** Not part of the API: false when the viewer can't see the channel (mentions then show "No Access"). */
  can_view?: boolean;
  /** Not part of the API: false when the viewer can't connect to a voice or stage channel (a locked icon). */
  can_connect?: boolean;
  /** Not part of the API: false when the viewer can't send messages (no "Wave to say hi!" under joins). */
  can_send_messages?: boolean;
  /** The other users of a DM or group DM. */
  recipients?: APIResolvedUser[];
}

/** A server, as markdown and forwarded messages show it. */
export interface APIResolvedGuild {
  id: string;
  name: string;
  icon?: string | null;
  /** Server features; `ENHANCED_ROLE_COLORS` makes role mentions draw gradient colors. */
  features?: string[];
  /** System channel flags; `SUPPRESS_JOIN_NOTIFICATION_REPLIES` (1 << 3) hides the sticker replies under joins. */
  system_channel_flags?: number;
}

/** An application command, for `</name:id>` mentions; a resolvable command renders as a clickable mention. */
export interface APIResolvedCommand {
  id: string;
  name: string;
  description?: string;
  application_id?: string;
}

/** The `resolved` object of a message (auto-populated select menus) or an interaction. */
export interface APIResolvedData {
  users?: Record<string, APIResolvedUser>;
  members?: Record<string, APIResolvedMember>;
  roles?: Record<string, APIResolvedRole>;
  channels?: Record<string, APIResolvedChannel>;
}

export interface EmojiURLOptions {
  id?: string | null;
  name?: string | null;
  animated?: boolean;
  /** CSS pixel size the client asks for. */
  size: number;
}

/** An emoji's tile on a sprite sheet: the sheet and the tile's column and row in a grid of equal tiles. */
export interface EmojiSprite {
  url: string;
  column: number;
  row: number;
  columns: number;
  rows: number;
}

export interface MessageResolvers
  extends
    UserProfileResolvers,
    GuildProfileResolvers,
    LinkEmbedResolvers,
    ForumPostResolvers,
    RoleResolvers,
    NameplateResolvers {
  resolveUser?: (id: string) => APIResolvedUser | null | undefined;
  /** The author's guild member (nickname, roles for the name color). */
  resolveMember?: (userId: string) => APIResolvedMember | null | undefined;
  resolveRole?: (id: string) => APIResolvedRole | null | undefined;
  resolveChannel?: (id: string) => APIResolvedChannel | null | undefined;
  /** A server, for the origin of forwarded messages from other servers and channel mentions. */
  resolveGuild?: (id: string) => APIResolvedGuild | null | undefined;
  /** An application command by id, for slash command mentions (`</name:id>`). */
  resolveCommand?: (id: string, name: string) => APIResolvedCommand | null | undefined;
  /** Options for user and mentionable selects (the client searches the guild's members). */
  searchUsers?: (query: string) => APIResolvedUser[];
  /** Options for role and mentionable selects. */
  searchRoles?: (query: string) => APIResolvedRole[];
  /** A user's presence for the status dot on user options ("online", "idle", "dnd", "offline"…). */
  getUserStatus?: (userId: string) => StatusType | null | undefined;
  /** The game a user is playing, for "Now streaming {game}" in live notices (the client says "unknown" without one). */
  getPlayingActivityName?: (userId: string) => string | null | undefined;
  /** Members with a role, shown next to role options. */
  getRoleMemberCount?: (roleId: string) => number | null | undefined;
  /** Options for channel selects, already filtered to `channelTypes` when given. */
  searchChannels?: (query: string, channelTypes?: number[]) => APIResolvedChannel[];
  /**
   * Image URL for an emoji. Custom emojis default to the CDN; unicode emojis default to no image (the client's
   * text fallback), since the client ships its emoji artwork as bundled assets.
   */
  getEmojiURL?: (emoji: EmojiURLOptions) => string | null | undefined;
  /**
   * Artwork for a unicode emoji (`name` is the emoji itself) as a sprite sheet tile, used when `getEmojiURL` has no
   * image for it. `@discord-mana/emoji` provides it.
   */
  getEmojiSprite?: (emoji: { name: string }) => EmojiSprite | null | undefined;
  /**
   * An emoji's name for labels: the client names unicode emojis by their shortcode ("thumbsup"). Defaults to
   * the custom emoji's name or the unicode emoji itself.
   */
  getEmojiName?: (emoji: { id?: string | null; name?: string | null }) => string | null | undefined;
  /** Avatar URL for a user at a CSS pixel size; defaults to the CDN (or the default avatar). */
  getAvatarURL?: (user: APIResolvedUser, size: number) => string | null | undefined;
  /**
   * The last message of a thread, for the thread card under the message that started it (the client keeps the
   * thread's most recent message from the gateway). `<Message threadMostRecentMessage>` wins over it.
   */
  getThreadMostRecentMessage?: (threadId: string) => APIMessage | null | undefined;
}

export const MessageResolversContext = createContext<MessageResolvers>({});

MessageResolversContext.displayName = 'MessageResolversContext';

export const useMessageResolvers = () => useContext(MessageResolversContext);

export const CDN_URL = 'https://cdn.discordapp.com';

// The CDN serves these sizes; the client rounds requests (times the device pixel ratio) up to one of them.
const IMAGE_SIZES = [
  16, 20, 22, 24, 28, 32, 40, 44, 48, 56, 60, 64, 80, 96, 100, 128, 160, 240, 256, 300, 320, 480, 512, 600, 640, 1024,
  1280, 1536, 2048, 3072, 4096,
];

export const getImageSize = (size: number) => {
  const ratio = typeof window !== 'undefined' ? (window.devicePixelRatio ?? 1) : 1;
  const wanted = size * ratio;
  return IMAGE_SIZES.find((value) => value >= wanted) ?? IMAGE_SIZES[IMAGE_SIZES.length - 1];
};

export const getDefaultEmojiURL = ({ id, animated = false, size }: EmojiURLOptions) =>
  id != null ? `${CDN_URL}/emojis/${id}.webp?size=${getImageSize(size)}${animated ? '&animated=true' : ''}` : null;

/** The default avatar index: the new username system uses the id, legacy accounts the discriminator. */
export const getDefaultAvatarIndex = (user: Pick<APIResolvedUser, 'id' | 'discriminator'>) => {
  const discriminator = Number(user.discriminator ?? 0);
  if (discriminator > 0) return discriminator % 5;
  return Number((BigInt(user.id) >> 22n) % 6n);
};

export const getDefaultAvatarURL = (user: APIResolvedUser, size: number) => {
  if (user.avatar_url != null) return user.avatar_url;
  if (user.avatar != null) {
    const animated = user.avatar.startsWith('a_');
    return `${CDN_URL}/avatars/${user.id}/${user.avatar}.${animated ? 'gif' : 'webp'}?size=${getImageSize(size)}`;
  }
  return `${CDN_URL}/embed/avatars/${getDefaultAvatarIndex(user)}.png`;
};

/** Looks up resolved data first in the resolvers, then in the message's or modal's `resolved` object. */
export const createResolver = (resolvers: MessageResolvers, resolved: APIResolvedData | null | undefined) => ({
  user: (id: string) => resolvers.resolveUser?.(id) ?? resolved?.users?.[id] ?? null,
  member: (id: string) => resolvers.resolveMember?.(id) ?? resolved?.members?.[id] ?? null,
  role: (id: string) => resolvers.resolveRole?.(id) ?? resolved?.roles?.[id] ?? null,
  channel: (id: string) => resolvers.resolveChannel?.(id) ?? resolved?.channels?.[id] ?? null,
  emojiURL: (emoji: EmojiURLOptions) =>
    resolvers.getEmojiURL != null ? resolvers.getEmojiURL(emoji) : getDefaultEmojiURL(emoji),
  avatarURL: (user: APIResolvedUser, size: number) =>
    resolvers.getAvatarURL?.(user, size) ?? getDefaultAvatarURL(user, size),
});

export type Resolver = ReturnType<typeof createResolver>;
