import { useMemo } from 'react';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import {
  getDefaultGameIconURL,
  getDefaultGuildDiscoverySplashURL,
  getDefaultGuildIconURL,
  type GameIconURLOptions,
  type GuildDiscoverySplashURLOptions,
  type GuildIconURLOptions,
} from './guildProfileUtils';
import type { APIGuildProfile } from './types';

/** An API error (`{ code, message }`); code 50001 (Missing Access) is a profile the server keeps private. */
export interface APIGuildProfileError {
  code: number;
  message?: string;
}

/** The viewer's standing with a server, which picks the profile's button. */
export interface GuildProfileViewerState {
  /** The viewer is a member: Go to Server (or Adopt Tag). */
  isMember?: boolean;
  /** The viewer applied to join and waits for review: View Application Status. */
  hasJoinRequest?: boolean;
  /** A valid invite to the server (not expired, the viewer isn't banned): Join or Apply to Join. */
  inviteKey?: string | null;
  /** The invite lets the viewer skip the application (`IS_APPLICATION_BYPASS`). */
  isBypassInvite?: boolean;
  /** The viewer's roles in the server (members), for invites that grant roles. */
  roles?: string[] | null;
  /** The roles the invite grants; members missing one of them get Accept on invite cards. */
  inviteRoleIds?: string[] | null;
}

/**
 * What server profiles read from the client's stores and the CDN. They're part of `MessageResolvers`, so
 * the same object configures messages, user profiles and server profiles.
 */
export interface GuildProfileResolvers {
  /**
   * A server's profile (GET /guilds/{id}/profile). Return `undefined` while it loads (the popout shows a spinner),
   * `null` or an API error when it fails. Server tags open the built-in `GuildProfilePopout` when it's given.
   */
  getGuildProfile?: (guildId: string) => APIGuildProfile | APIGuildProfileError | null | undefined;
  /** The viewer's standing with a server; without it they're not a member and have no invite. */
  getGuildViewerState?: (guildId: string) => GuildProfileViewerState | null | undefined;
  getGuildIconURL?: (options: GuildIconURLOptions) => string | null | undefined;
  /** The banner of `DISCOVERABLE` servers (`custom_banner_hash`). */
  getGuildDiscoverySplashURL?: (options: GuildDiscoverySplashURLOptions) => string | null | undefined;
  /** A game's icon in the profile's games; defaults to its `media.icon`. */
  getGameIconURL?: (options: GameIconURLOptions) => string | null | undefined;
}

/** The server profile resolvers with their CDN defaults filled in. */
export const useGuildProfileAssets = () => {
  const resolvers = useMessageResolvers();
  return useMemo(
    () => ({
      guildIconURL: (options: GuildIconURLOptions) =>
        resolvers.getGuildIconURL?.(options) ?? getDefaultGuildIconURL(options),
      guildDiscoverySplashURL: (options: GuildDiscoverySplashURLOptions) =>
        resolvers.getGuildDiscoverySplashURL?.(options) ?? getDefaultGuildDiscoverySplashURL(options),
      gameIconURL: (options: GameIconURLOptions) =>
        resolvers.getGameIconURL?.(options) ?? getDefaultGameIconURL(options),
    }),
    [resolvers],
  );
};

export const isGuildProfileError = (
  value: APIGuildProfile | APIGuildProfileError | null | undefined,
): value is APIGuildProfileError => value != null && !('id' in value) && 'code' in value;
