import { z } from 'zod';
import { imageRef, int, snowflake, timestamp, userSchema } from './messages';
import { isHttpUrl } from './urls';

// The server a transcript comes from: its members (users with their member and profile data), roles and the
// server itself, in the API's shapes. Like messages, the fields the viewer reads are type-checked and anything
// else passes through untouched. Images are never re-hosted: image fields take `imageRef`s.

export const MAX_MEMBERS = 1000;
export const MAX_ROLES = 250;

const httpUrl = z.string().max(2048).refine(isHttpUrl, 'Expected an absolute http(s) URL');

const color = int(0, 0xffffff);
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, 'Expected a color like #ff1c90');

const avatarDecoration = z.looseObject({
  asset: imageRef,
  sku_id: snowflake.optional(),
  expires_at: int().nullish(),
});

// The server tag. `identity_enabled` and `identity_guild_id` may be left out of hand-written data.
const primaryGuild = z.looseObject({
  identity_guild_id: snowflake.nullish(),
  identity_enabled: z.boolean().nullish(),
  tag: z.string().min(1).max(4).nullish(),
  badge: imageRef.nullish(),
  // One of the client's preset badges and its colors, drawn without loading anything.
  badge_preset: int(0, 255).nullish(),
  badge_color_primary: hexColor.nullish(),
  badge_color_secondary: hexColor.nullish(),
});

export const profileUserSchema = userSchema.extend({
  banner: imageRef.nullish(),
  accent_color: color.nullish(),
  public_flags: int().optional(),
  avatar_decoration_data: avatarDecoration.nullish(),
  primary_guild: primaryGuild.nullish(),
});

const badge = z.looseObject({
  id: z.string().min(1).max(64),
  description: z.string().max(256),
  icon: imageRef,
  link: httpUrl.optional(),
});

const connectedAccount = z.looseObject({
  type: z.string().min(1).max(32),
  id: z.string().max(256),
  name: z.string().min(1).max(256),
  verified: z.boolean().default(false),
  metadata: z.record(z.string().max(64), z.string().max(256)).optional(),
});

const activityText = z.string().max(128).nullish();

const activity = z.looseObject({
  id: z.string().max(64).optional(),
  name: z.string().min(1).max(128),
  type: int(0, 6),
  url: httpUrl.nullish(),
  created_at: int().optional(),
  timestamps: z.looseObject({ start: int().optional(), end: int().optional() }).nullish(),
  application_id: snowflake.nullish(),
  details: activityText,
  details_url: httpUrl.nullish(),
  state: activityText,
  state_url: httpUrl.nullish(),
  emoji: z
    .looseObject({ name: z.string().min(1).max(64), id: snowflake.nullish(), animated: z.boolean().optional() })
    .nullish(),
  party: z.looseObject({ id: z.string().max(128).nullish(), size: z.array(int()).length(2).nullish() }).nullish(),
  // An app's asset id, Discord's `mp:`, `spotify:`… ids, or an absolute http(s) URL.
  assets: z
    .looseObject({
      large_image: z.string().max(2048).nullish(),
      large_text: activityText,
      large_url: httpUrl.nullish(),
      small_image: z.string().max(2048).nullish(),
      small_text: activityText,
      small_url: httpUrl.nullish(),
    })
    .nullish(),
  buttons: z
    .array(z.union([z.string().max(32), z.looseObject({ label: z.string().max(32), url: httpUrl.nullish() })]))
    .max(2)
    .nullish(),
});

const STATUSES = ['online', 'idle', 'dnd', 'offline', 'invisible', 'streaming'] as const;

const presence = z.looseObject({
  status: z.enum(STATUSES).default('online'),
  client_status: z
    .looseObject({
      desktop: z.enum(STATUSES).optional(),
      mobile: z.enum(STATUSES).optional(),
      web: z.enum(STATUSES).optional(),
      embedded: z.enum(STATUSES).optional(),
      vr: z.enum(STATUSES).optional(),
    })
    .optional(),
  activities: z.array(activity).max(10).optional(),
});

/** A guild member (`user`, `nick`, `roles`…) with the optional profile and presence data of a fuller popout. */
export const memberSchema = z.looseObject({
  user: profileUserSchema,
  nick: z.string().max(32).nullish(),
  roles: z.array(snowflake).max(MAX_ROLES).default([]),
  joined_at: timestamp.nullish(),
  avatar: imageRef.nullish(),
  avatar_decoration_data: avatarDecoration.nullish(),
  // Only the user profile endpoint and the gateway have these.
  bio: z.string().max(400).nullish(),
  pronouns: z.string().max(40).nullish(),
  banner: imageRef.nullish(),
  accent_color: color.nullish(),
  theme_colors: z.tuple([color, color]).nullish(),
  premium_type: int(0, 3).nullish(),
  premium_since: timestamp.nullish(),
  badges: z.array(badge).max(50).optional(),
  connected_accounts: z.array(connectedAccount).max(50).optional(),
  presence: presence.nullish(),
});

export type ValidMember = z.infer<typeof memberSchema>;

export const roleSchema = z.looseObject({
  id: snowflake,
  name: z.string().min(1).max(100),
  color: color.default(0),
  // Gradient role colors (the server's enhanced role colors).
  colors: z
    .looseObject({ primary_color: color, secondary_color: color.nullish(), tertiary_color: color.nullish() })
    .nullish(),
  icon: imageRef.nullish(),
  unicode_emoji: z.string().max(32).nullish(),
  position: int().default(0),
});

export type ValidRole = z.infer<typeof roleSchema>;

export const guildSchema = z.looseObject({
  id: snowflake,
  name: z.string().min(1).max(100),
  icon: imageRef.nullish(),
  features: z.array(z.string().max(64)).max(100).optional(),
  // What the server profile a server tag opens shows; the counts default to the preview's members.
  description: z.string().max(300).nullish(),
  approximate_member_count: int().nullish(),
  approximate_presence_count: int().nullish(),
});

export type ValidGuild = z.infer<typeof guildSchema>;

/** The `members`, `roles` and `guild` fields of a preview's `data`. */
export const serverDataShape = {
  members: z.array(memberSchema).max(MAX_MEMBERS, `A preview holds at most ${MAX_MEMBERS} members`).optional(),
  roles: z.array(roleSchema).max(MAX_ROLES, `A preview holds at most ${MAX_ROLES} roles`).optional(),
  guild: guildSchema.nullish(),
};
