import type { APIResolvedRole, APIResolvedUser } from '../MessageComponents/resolvers';
import type { APIGuildProfile, GuildPremiumTier } from '../GuildProfile/types';

/** `type` of an invite. */
export const InviteTypes = {
  GUILD: 0,
  GROUP_DM: 1,
  FRIEND: 2,
} as const;

export type InviteType = (typeof InviteTypes)[keyof typeof InviteTypes];

/** `target_type` of an invite. */
export const InviteTargetTypes = {
  STREAM: 1,
  EMBEDDED_APPLICATION: 2,
  ROLE_SUBSCRIPTIONS_PURCHASE: 3,
} as const;

/** `flags` of an invite. */
export const InviteFlags = {
  IS_GUEST_INVITE: 1 << 0,
  IS_VIEWED: 1 << 1,
  IS_ENHANCED: 1 << 2,
  IS_APPLICATION_BYPASS: 1 << 3,
} as const;

/** The server of an invite (GET /invites/{code}). */
export interface APIInviteGuild {
  id: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  splash?: string | null;
  banner?: string | null;
  features?: string[] | null;
  verification_level?: number;
  premium_subscription_count?: number | null;
  premium_tier?: GuildPremiumTier | null;
  approximate_presence_count?: number | null;
  approximate_member_count?: number | null;
}

/** A group DM's member as an invite lists it (only the username is guaranteed). */
export interface APIInviteRecipient {
  username: string;
  id?: string;
  avatar?: string | null;
  global_name?: string | null;
}

/** The channel of an invite. */
export interface APIInviteChannel {
  id: string;
  type: number;
  name?: string | null;
  /** A group DM's icon hash. */
  icon?: string | null;
  recipients?: APIInviteRecipient[];
}

/** A role the invite grants (`roles`). */
export type APIInviteRole = Pick<
  APIResolvedRole,
  'id' | 'name' | 'color' | 'colors' | 'position' | 'icon' | 'unicode_emoji'
>;

/** An invite (GET /invites/{code}?with_counts=true). */
export interface APIInvite {
  code: string;
  type?: InviteType;
  guild?: APIInviteGuild | null;
  channel?: APIInviteChannel | null;
  inviter?: APIResolvedUser | null;
  target_type?: number | null;
  target_user?: APIResolvedUser | null;
  approximate_member_count?: number | null;
  approximate_presence_count?: number | null;
  expires_at?: string | null;
  flags?: number;
  /** The server's profile, which the server invite card draws. */
  profile?: APIGuildProfile | null;
  roles?: APIInviteRole[] | null;
}

/** An API error for an invite; `USER_BANNED` (40007) shows the banned card. */
export interface APIInviteError {
  code: number;
  message?: string;
}

/** API error codes the invite card explains when accepting an invite fails. */
export const InviteErrorCodes = {
  USER_BANNED: 40007,
  TOO_MANY_USER_GUILDS: 30001,
  GUILD_AT_CAPACITY: 30019,
  GUILD_JOIN_INVITE_LIMITED_ACCESS: 400002,
  USER_GUILD_JOIN_LARGE_GUILD_UNDERAGE_DISALLOWED: 700000,
  UNDER_MINIMUM_AGE: 20024,
  AGE_GROUP_UNVERIFIED: 20086,
} as const;

/** A server template (GET /guilds/templates/{code}). */
export interface APIGuildTemplate {
  code: string;
  name: string;
  description?: string | null;
  usage_count?: number | null;
  creator_id?: string;
  source_guild_id?: string;
  serialized_source_guild?: { name: string; [key: string]: unknown };
}

/** One target of a build override: a branch or a commit. */
export interface BuildOverrideTarget {
  type: 'branch' | 'id';
  id: string;
}

/** What a build override link applies (the `/__development/link?meta=true` response). */
export interface BuildOverrideLinkMeta {
  /** Targets by name (`discord_web`, `discord_developers`, `discord_marketing`, `discord_campaign_builder`…). */
  targetBuildOverride: Record<string, BuildOverrideTarget>;
  releaseChannel?: string | null;
  /** Users the link is for; empty for everyone. */
  validForUserIds: string[];
  allowedVersions?: string[] | null;
  /** An HTTP date, or empty for no expiry. */
  expiresAt: string;
}

/** The data the link cards read from the client's stores. They're part of `MessageResolvers`. */
export interface LinkEmbedResolvers {
  /**
   * An invite (GET /invites/{code}?with_counts=true). Return `undefined` while it loads, `null` for an unknown or
   * expired invite and an API error when it fails (`USER_BANNED` shows the banned card).
   */
  getInvite?: (code: string) => APIInvite | APIInviteError | null | undefined;
  /** A server template. Return `undefined` while it loads and `null` for an unknown one. */
  getGuildTemplate?: (code: string) => APIGuildTemplate | null | undefined;
  /** What a build override link applies. Return `undefined` while it loads and `null` for an invalid link. */
  getBuildOverride?: (url: string) => BuildOverrideLinkMeta | null | undefined;
  /** The build override the viewer runs, which turns the button into "Clear Build Override". */
  getCurrentBuildOverride?: () => Record<string, BuildOverrideTarget> | null | undefined;
  /** A server's invite splash (`splash`) at a pixel width; defaults to the CDN. */
  getGuildSplashURL?: (options: { guildId: string; splash: string; size: number }) => string | null | undefined;
  /** A group DM's icon at a CSS pixel size; defaults to the CDN. */
  getChannelIconURL?: (options: { channelId: string; icon: string; size: number }) => string | null | undefined;
}

/**
 * What the link cards' buttons do. A button only shows when its action is given; an action may return a promise,
 * and the button spins until it settles. An invite action that rejects with an API error (`{ code, message }`)
 * shows the "Unable to accept invite" card.
 */
export interface LinkEmbedActions {
  /** Join (a server or group DM invite), Apply to Join, Accept (roles an invite grants) and Add Friend. */
  onAcceptInvite?: (invite: APIInvite) => void | Promise<unknown>;
  /** Joined: goes to the invite's server or group DM, which the viewer is already in. */
  onTransitionToInviteChannel?: (invite: APIInvite) => void;
  /** "Join here" under a Hub invite (the client's school email verification). */
  onJoinHub?: (invite: APIInvite) => void;
  /** Send a Message: a friend link from someone who is already a friend. */
  onOpenPrivateChannel?: (user: APIResolvedUser) => void;
  /** View Template. */
  onUseGuildTemplate?: (template: APIGuildTemplate) => void | Promise<unknown>;
  /** Apply Build Override. */
  onApplyBuildOverride?: (url: string, override: BuildOverrideLinkMeta) => void | Promise<unknown>;
  /** Clear Build Override. */
  onClearBuildOverride?: () => void | Promise<unknown>;
  /** Open in Browser (Ads Manager links). Defaults to `openLink`. */
  onOpenBuildOverrideLink?: (url: string) => void;
}
