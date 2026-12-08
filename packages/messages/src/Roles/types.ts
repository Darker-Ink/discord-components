import type { APIResolvedGuild, APIResolvedRole } from '../MessageComponents/resolvers';

/** `tags` of a role. */
export interface APIRoleTags {
  bot_id?: string;
  integration_id?: string;
  /** `null` (present) for the server's booster role. */
  premium_subscriber?: null;
  /** A server subscription tier's role. */
  subscription_listing_id?: string;
  /** `null` (present) for a role members can buy. */
  available_for_purchase?: null;
  /** `null` (present) for a linked role (connections). */
  guild_connections?: null;
  /** Not part of the gateway's role payload as such: a role sold as a server product. */
  is_guild_product_role?: boolean;
}

/** A role (the gateway's and REST API's role object). */
export interface APIRole extends APIResolvedRole {
  hoist?: boolean;
  managed?: boolean;
  mentionable?: boolean;
  permissions?: string;
  flags?: number;
  tags?: APIRoleTags;
}

/** What role icons need of their server: `ROLE_ICONS` lets roles have icons. */
export type APIRoleGuild = Pick<APIResolvedGuild, 'id' | 'features'>;

export interface RoleResolvers {
  /** A role icon's image at a CSS pixel size; defaults to the CDN (`role-icons/{role id}/{icon}`). */
  getRoleIconURL?: (role: APIResolvedRole, size: number) => string | null | undefined;
}
