/** Who can see a server's profile (`visibility`). */
export const GuildProfileVisibility = {
  NOT_SPECIFIED: 0,
  PUBLIC: 1,
  RESTRICTED: 2,
  PUBLIC_WITH_RECRUITMENT: 3,
} as const;

export type GuildProfileVisibilityType = (typeof GuildProfileVisibility)[keyof typeof GuildProfileVisibility];

/** A server's boost level (`premium_tier`). */
export const GuildPremiumTiers = {
  NONE: 0,
  TIER_1: 1,
  TIER_2: 2,
  TIER_3: 3,
} as const;

export type GuildPremiumTier = (typeof GuildPremiumTiers)[keyof typeof GuildPremiumTiers];

/** How active a server is in a game (`game_activity[].activity_level`). */
export const GuildGameActivityLevels = {
  NONE: 0,
  LOW: 1,
  HIGH: 2,
} as const;

export type GuildGameActivityLevel = (typeof GuildGameActivityLevels)[keyof typeof GuildGameActivityLevels];

/** One of up to five traits a server lists on its profile. */
export interface APIGuildProfileTrait {
  label: string;
  /** 0 to 4. */
  position: number;
  emoji_id?: string | null;
  /** A custom emoji's name, or a unicode emoji's name (`fire`) or the emoji itself. */
  emoji_name?: string | null;
  emoji_animated?: boolean | null;
}

export interface APIGuildProfileGameActivity {
  activity_level: GuildGameActivityLevel;
  activity_score: number;
}

/** An image of a game (`media.icon`): a hash on the CDN or a URL. */
export interface APIGameMediaAsset {
  type: 'hash' | 'url';
  value: string;
}

/** A game a server plays, as the profile endpoint sends it. */
export interface APIGuildProfileGame {
  id: string;
  name: string;
  media?: { icon?: APIGameMediaAsset | null } | null;
}

/** A server's profile (GET /guilds/{guild.id}/profile). */
export interface APIGuildProfile {
  id: string;
  name: string;
  description?: string | null;
  icon_hash?: string | null;
  /** The discovery splash hash; the banner only shows for `DISCOVERABLE` servers. */
  custom_banner_hash?: string | null;
  online_count: number;
  member_count: number;
  /** The banner color (`#rrggbb`) when there's no banner image. */
  brand_color_primary?: string | null;
  visibility?: GuildProfileVisibilityType;
  traits?: APIGuildProfileTrait[] | null;
  game_application_ids?: string[] | null;
  game_activity?: Record<string, APIGuildProfileGameActivity> | null;
  /** The games of `game_application_ids` (the endpoint sends them to signed-out viewers). */
  games?: APIGuildProfileGame[] | null;
  features?: string[] | null;
  /** The server tag, up to four characters. */
  tag?: string | null;
  /** The tag's preset badge (`GuildTagBadgePresets`). */
  badge?: number | null;
  badge_color_primary?: string | null;
  badge_color_secondary?: string | null;
  /** The tag badge's image on the CDN (`clan-badges/{guild id}/{badge_hash}.png`). */
  badge_hash?: string | null;
  premium_subscription_count?: number | null;
  premium_tier?: GuildPremiumTier | null;
}

/** The guild of an invite (GET /invites/{code}), which profiles fall back to without a `profile`. */
export interface APIInviteGuildProfileSource {
  guild?: {
    id: string;
    name: string;
    description?: string | null;
    icon?: string | null;
    banner?: string | null;
    features?: string[] | null;
    approximate_presence_count?: number | null;
    approximate_member_count?: number | null;
    premium_subscription_count?: number | null;
    premium_tier?: GuildPremiumTier | null;
  } | null;
  profile?: APIGuildProfile | null;
  approximate_presence_count?: number | null;
  approximate_member_count?: number | null;
}
