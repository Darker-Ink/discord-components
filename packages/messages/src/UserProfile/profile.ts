import type { GuildTagBadgePreset } from '@discord-mana/icons/artwork';
import type { GuildTagBadgeValue } from './GuildTag';
import {
  CollectibleTypes,
  type APIAvatarDecorationData,
  type APIGuildMemberProfileMetadata,
  type APIPresence,
  type APIProfileBadge,
  type APIProfileUser,
  type APIUserPrimaryGuild,
  type APIUserProfile,
} from './types';

/** Nitro tiers of `premium_type`. */
export const PremiumTypes = { NONE: 0, TIER_1: 1, TIER_2: 2, TIER_0: 3 } as const;

const PREMIUM_RANK: Record<number, number> = { 0: 0, 3: 1, 1: 2, 2: 3 };

const isPremiumAtLeast = (premiumType: number | null | undefined, tier: number) =>
  premiumType != null && (PREMIUM_RANK[premiumType] ?? 0) >= (PREMIUM_RANK[tier] ?? 0);

const nonEmpty = (user: string | null | undefined, guild: string | null | undefined) =>
  guild == null || guild === '' ? (user ?? '') : guild;

/**
 * What a profile shows in a server: the server profile's bio, pronouns, banner and theme win over the user's,
 * like the client's display profile.
 */
export interface DisplayProfile {
  userId: string;
  guildId: string | undefined;
  banner: string | null | undefined;
  bio: string;
  pronouns: string;
  accentColor: number | null | undefined;
  themeColors: [number, number] | null | undefined;
  /** SKU of the equipped profile effect. */
  profileEffectSkuId: string | undefined;
  /** SKU of the equipped profile frame. */
  profileFrameSkuId: string | undefined;
  premiumType: number | null | undefined;
  premiumSince: Date | null;
  premiumGuildSince: Date | null;
  /** The theme's primary color, else the accent color. */
  primaryColor: number | null | undefined;
  /** Nitro (tier 2): banner, theme colors, effects. */
  canUsePremiumProfileCustomization: boolean;
  canEditThemes: boolean;
  isUsingGuildMemberBanner: boolean;
  badges: APIProfileBadge[];
  legacyUsername: string | null | undefined;
  application: APIUserProfile['application'];
}

// The client drops collectibles once they expire.
const findCollectible = (
  profile: { collectibles?: { sku_id: string; type: number; expires_at?: string | null }[] | null } | null | undefined,
  type: number,
) =>
  profile?.collectibles?.find(
    (collectible) =>
      collectible.type === type && (collectible.expires_at == null || Date.parse(collectible.expires_at) > Date.now()),
  )?.sku_id;

export const getDisplayProfile = (profile: APIUserProfile, guildId?: string | null): DisplayProfile => {
  const user = profile.user_profile ?? {};
  const guild: APIGuildMemberProfileMetadata | null | undefined =
    guildId != null && profile.guild_member_profile?.guild_id === guildId ? profile.guild_member_profile : null;
  const themeColors = guild?.theme_colors ?? user.theme_colors;
  const premiumType = profile.premium_type;
  const canUsePremiumProfileCustomization = isPremiumAtLeast(premiumType, PremiumTypes.TIER_2);
  return {
    userId: profile.user.id,
    guildId: guild != null ? (guildId ?? undefined) : undefined,
    banner: guild?.banner ?? user.banner ?? profile.user.banner,
    bio: nonEmpty(user.bio, guild?.bio),
    pronouns: nonEmpty(user.pronouns, guild?.pronouns),
    accentColor: user.accent_color ?? profile.user.accent_color,
    themeColors,
    profileEffectSkuId:
      findCollectible(guild, CollectibleTypes.PROFILE_EFFECT) ?? findCollectible(user, CollectibleTypes.PROFILE_EFFECT),
    profileFrameSkuId:
      findCollectible(guild, CollectibleTypes.PROFILE_FRAME) ?? findCollectible(user, CollectibleTypes.PROFILE_FRAME),
    premiumType,
    premiumSince: profile.premium_since != null ? new Date(profile.premium_since) : null,
    premiumGuildSince: profile.premium_guild_since != null ? new Date(profile.premium_guild_since) : null,
    primaryColor: themeColors?.[0] ?? user.accent_color ?? profile.user.accent_color,
    canUsePremiumProfileCustomization,
    canEditThemes: canUsePremiumProfileCustomization,
    isUsingGuildMemberBanner: guild?.banner != null,
    badges: [...(profile.badges ?? []), ...(guild?.badges ?? [])],
    legacyUsername: profile.legacy_username,
    application: profile.application,
  };
};

/** The server tag a user shows, or null when they have none or hid it. */
export const getPrimaryGuild = (user: Pick<APIProfileUser, 'primary_guild'> | null | undefined) => {
  const primaryGuild: APIUserPrimaryGuild | null | undefined = user?.primary_guild;
  if (primaryGuild == null || primaryGuild.identity_enabled !== true) return null;
  if (primaryGuild.identity_guild_id == null || primaryGuild.tag == null) return null;
  const badge: string | GuildTagBadgeValue | null =
    primaryGuild.badge_preset != null
      ? {
          preset: primaryGuild.badge_preset as GuildTagBadgePreset,
          primaryColor: primaryGuild.badge_color_primary,
          secondaryColor: primaryGuild.badge_color_secondary,
        }
      : primaryGuild.badge;
  return { guildId: primaryGuild.identity_guild_id, tag: primaryGuild.tag, badge };
};

const isExpired = (expiresAt: number | null | undefined) => expiresAt != null && expiresAt * 1000 < Date.now();

/** The avatar decoration a user shows (the server's overrides the user's). */
export const getAvatarDecoration = (
  user: Pick<APIProfileUser, 'avatar_decoration_data'> | null | undefined,
  member?: { avatar_decoration_data?: APIAvatarDecorationData | null } | null,
): APIAvatarDecorationData | null => {
  const decoration = member?.avatar_decoration_data ?? user?.avatar_decoration_data ?? null;
  return decoration == null || isExpired(decoration.expires_at) ? null : decoration;
};

/** The user's display name: server nickname, global name, then username. */
export const getUserDisplayName = (user: Pick<APIProfileUser, 'username' | 'global_name'>, nick?: string | null) =>
  nick != null && nick !== '' ? nick : (user.global_name ?? user.username);

/** The avatar status a presence shows (streaming wins over the user's status). */
export const getPresenceStatus = (presence: APIPresence | null | undefined) => {
  const clientStatus = presence?.client_status;
  const isStreaming = presence?.activities?.some((activity) => activity.type === 1 && activity.url != null) ?? false;
  const status = isStreaming ? 'streaming' : (presence?.status ?? 'offline');
  return {
    status: status === 'invisible' ? 'offline' : status,
    isMobileOnline:
      clientStatus?.mobile === 'online' && clientStatus.desktop !== 'online' && clientStatus.vr !== 'online',
    isVROnline: clientStatus?.vr === 'online',
  } as const;
};

/** The custom status activity (type 4) of a presence. */
export const getCustomStatus = (presence: APIPresence | null | undefined) =>
  presence?.activities?.find((activity) => activity.type === 4) ?? null;
