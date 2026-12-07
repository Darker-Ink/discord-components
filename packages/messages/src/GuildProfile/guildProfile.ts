import chroma from 'chroma-js';
import { CDN_URL, getImageSize } from '../MessageComponents/resolvers';
import {
  GuildPremiumTiers,
  GuildProfileVisibility,
  type APIGuildProfile,
  type APIGuildProfileGame,
  type APIInviteGuildProfileSource,
  type GuildGameActivityLevel,
  type GuildPremiumTier,
  type GuildProfileVisibilityType,
} from './types';

export const GuildFeatures = {
  COMMUNITY: 'COMMUNITY',
  DISCOVERABLE: 'DISCOVERABLE',
  GUILD_TAGS: 'GUILD_TAGS',
  INTERNAL_EMPLOYEE_ONLY: 'INTERNAL_EMPLOYEE_ONLY',
  MEMBER_VERIFICATION_GATE_ENABLED: 'MEMBER_VERIFICATION_GATE_ENABLED',
  MEMBER_VERIFICATION_MANUAL_APPROVAL: 'MEMBER_VERIFICATION_MANUAL_APPROVAL',
  PARTNERED: 'PARTNERED',
  VERIFIED: 'VERIFIED',
} as const;

export interface GuildProfileTraitEmoji {
  id: string | null;
  name: string | null;
  animated: boolean;
}

export interface GuildProfileTrait {
  label: string;
  emoji?: GuildProfileTraitEmoji;
}

/** A server profile as the client keeps it (its `GuildProfileStore` record), built from the API shape. */
export interface GuildProfileRecord {
  id: string;
  name: string;
  description: string;
  icon: string | null;
  customBanner: string | null;
  onlineCount: number;
  memberCount: number;
  brandColorPrimary: string | null;
  visibility: GuildProfileVisibilityType;
  /** Always five slots; empty ones have an empty label. */
  traits: GuildProfileTrait[];
  gameApplicationIds: string[];
  gameActivity: Record<string, { level: GuildGameActivityLevel; score: number }>;
  games: APIGuildProfileGame[] | null;
  features: string[];
  tag: string | null;
  badge: number | null;
  badgeColorPrimary: string | null;
  badgeColorSecondary: string | null;
  badgeHash: string | null;
  premiumSubscriberCount: number;
  premiumTier: GuildPremiumTier;
}

const EMPTY_TRAIT: GuildProfileTrait = { label: '' };

const getTraits = (traits: APIGuildProfile['traits']) => {
  const slots: GuildProfileTrait[] = Array.from({ length: 5 }, () => EMPTY_TRAIT);
  for (const trait of traits ?? []) {
    if (trait.position < 0 || trait.position >= 5) continue;
    const hasEmoji = trait.emoji_id != null || trait.emoji_name != null;
    slots[trait.position] = {
      label: trait.label,
      emoji: hasEmoji
        ? { id: trait.emoji_id ?? null, name: trait.emoji_name ?? null, animated: trait.emoji_animated === true }
        : undefined,
    };
  }
  return slots;
};

/** The client's record of a server profile (GET /guilds/{id}/profile). */
export const getGuildProfileRecord = (profile: APIGuildProfile): GuildProfileRecord => ({
  id: profile.id,
  name: profile.name,
  description: profile.description ?? '',
  icon: profile.icon_hash ?? null,
  customBanner: profile.custom_banner_hash ?? null,
  onlineCount: profile.online_count,
  memberCount: profile.member_count,
  brandColorPrimary:
    profile.brand_color_primary == null || profile.brand_color_primary === '' ? null : profile.brand_color_primary,
  visibility: profile.visibility ?? GuildProfileVisibility.NOT_SPECIFIED,
  traits: getTraits(profile.traits),
  gameApplicationIds: profile.game_application_ids ?? [],
  gameActivity: Object.fromEntries(
    Object.entries(profile.game_activity ?? {}).map(([id, activity]) => [
      id,
      { level: activity.activity_level, score: activity.activity_score },
    ]),
  ),
  games: profile.games ?? null,
  features: profile.features ?? [],
  tag: profile.tag ?? null,
  badge: profile.badge ?? null,
  badgeColorPrimary: profile.badge_color_primary ?? null,
  badgeColorSecondary: profile.badge_color_secondary ?? null,
  badgeHash: profile.badge_hash ?? null,
  premiumSubscriberCount: profile.premium_subscription_count ?? 0,
  premiumTier: profile.premium_tier ?? GuildPremiumTiers.NONE,
});

/** The profile an invite shows: its server's `profile`, else one built from the invite's guild. */
export const getGuildProfileRecordFromInvite = (invite: APIInviteGuildProfileSource): GuildProfileRecord | null => {
  if (invite.profile != null) return getGuildProfileRecord(invite.profile);
  const { guild } = invite;
  if (guild == null) return null;
  return {
    id: guild.id,
    name: guild.name,
    description: guild.description ?? '',
    icon: guild.icon ?? null,
    customBanner: guild.banner ?? null,
    onlineCount: guild.approximate_presence_count ?? invite.approximate_presence_count ?? 0,
    memberCount: guild.approximate_member_count ?? invite.approximate_member_count ?? 0,
    visibility: GuildProfileVisibility.NOT_SPECIFIED,
    traits: [],
    gameApplicationIds: [],
    gameActivity: {},
    games: null,
    features: guild.features ?? [],
    brandColorPrimary: null,
    tag: null,
    badge: null,
    badgeHash: null,
    badgeColorPrimary: null,
    badgeColorSecondary: null,
    premiumSubscriberCount: guild.premium_subscription_count ?? 0,
    premiumTier: guild.premium_tier ?? GuildPremiumTiers.NONE,
  };
};

export const isDataURL = (value: string | null | undefined) => value != null && /^data:/.test(value);

export interface GuildDiscoverySplashURLOptions {
  guildId: string;
  splash: string;
  /** Pixel width the client asks for (512 times the device pixel ratio). */
  size: number;
}

export const getDefaultGuildDiscoverySplashURL = ({ guildId, splash, size }: GuildDiscoverySplashURLOptions) =>
  `${CDN_URL}/discovery-splashes/${guildId}/${splash}.jpg?size=${getImageSize(size)}`;

export interface GuildIconURLOptions {
  guildId: string;
  icon: string;
  size: number;
  canAnimate?: boolean;
}

export const getDefaultGuildIconURL = ({ guildId, icon, size, canAnimate = false }: GuildIconURLOptions) => {
  const animated = canAnimate && icon.startsWith('a_');
  return `${CDN_URL}/icons/${guildId}/${icon}.webp?size=${getImageSize(size)}${animated ? '&animated=true' : ''}`;
};

export interface GameIconURLOptions {
  game: APIGuildProfileGame;
  size: number;
}

export const getDefaultGameIconURL = ({ game, size }: GameIconURLOptions) => {
  const icon = game.media?.icon;
  if (icon == null || icon.value.trim() === '') return null;
  if (icon.type === 'url') return icon.value;
  return `${CDN_URL}/app-icons/${game.id}/${icon.value}.png?size=${getImageSize(size)}`;
};

/** The gradient the banner draws from one color (the client's `radial-gradient` over a brightened copy). */
export const getGuildProfileBannerGradient = (color: string) => {
  const [r, g, b, a] = chroma(color).brighten(1.75).rgba();
  return `radial-gradient(105.43% 127.05% at 50.1% 127.05%, rgba(${r}, ${g}, ${b}, ${a}) 20.65%, ${color} 85.16%)`;
};

/** The server's visibility as its badge tooltips describe it. */
export const GuildVisibilities = {
  PUBLIC: 'PUBLIC',
  INVITE_ONLY: 'INVITE_ONLY',
  APPLY_TO_JOIN: 'APPLY_TO_JOIN',
} as const;

export type GuildVisibility = (typeof GuildVisibilities)[keyof typeof GuildVisibilities];

/** What the server's badge shows: verification, partnership, community, boosts. */
export const getGuildTraits = (guild: { features: string[]; premiumSubscriberCount: number; premiumTier: number }) => {
  const features = new Set(guild.features);
  let visibility: GuildVisibility = GuildVisibilities.INVITE_ONLY;
  if (features.has(GuildFeatures.COMMUNITY) && features.has(GuildFeatures.DISCOVERABLE))
    visibility = GuildVisibilities.PUBLIC;
  else if (
    features.has(GuildFeatures.MEMBER_VERIFICATION_MANUAL_APPROVAL) &&
    features.has(GuildFeatures.MEMBER_VERIFICATION_GATE_ENABLED)
  )
    visibility = GuildVisibilities.APPLY_TO_JOIN;
  const premium = guild.premiumSubscriberCount > 0 || guild.premiumTier > GuildPremiumTiers.NONE;
  return {
    verified: features.has(GuildFeatures.VERIFIED),
    partnered: features.has(GuildFeatures.PARTNERED),
    community: features.has(GuildFeatures.COMMUNITY),
    staff: features.has(GuildFeatures.INTERNAL_EMPLOYEE_ONLY),
    visibility,
    premium,
    premiumSubscriberCount: premium ? guild.premiumSubscriberCount : 0,
    premiumTier: guild.premiumTier,
  };
};

export type GuildTraits = ReturnType<typeof getGuildTraits>;

export const GuildBadgeTypes = {
  PARTNERED: 0,
  VERIFIED: 1,
  VERIFIED_AND_PARTNERED: 2,
  COMMUNITY: 3,
  DISCOVERABLE: 4,
  STAFF: 5,
  NONE: 6,
} as const;

export type GuildBadgeType = (typeof GuildBadgeTypes)[keyof typeof GuildBadgeTypes];

export const getGuildBadgeType = (traits: GuildTraits): GuildBadgeType => {
  if (traits.staff) return GuildBadgeTypes.STAFF;
  if (traits.verified && traits.partnered) return GuildBadgeTypes.VERIFIED_AND_PARTNERED;
  if (traits.verified) return GuildBadgeTypes.VERIFIED;
  if (traits.partnered) return GuildBadgeTypes.PARTNERED;
  if (traits.community && traits.visibility === GuildVisibilities.PUBLIC) return GuildBadgeTypes.DISCOVERABLE;
  if (traits.community) return GuildBadgeTypes.COMMUNITY;
  return GuildBadgeTypes.NONE;
};
