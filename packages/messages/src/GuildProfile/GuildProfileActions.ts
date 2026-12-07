import { createContext, useContext } from 'react';
import type { APIGuildProfileGame } from './types';

/**
 * What a server profile's buttons do. A button whose action is missing is left out, like the client leaves out
 * what the viewer can't do. Actions may return a promise: the button shows a spinner until it settles.
 */
export interface GuildProfileActions {
  /** Go to Server, and the server's name for members. */
  onGoToGuild?: (guildId: string) => void | Promise<unknown>;
  /** Join: through the viewer's invite, or previewing a `DISCOVERABLE` server without one. */
  onJoinGuild?: (guildId: string, inviteKey: string | null) => void | Promise<unknown>;
  /** Apply to Join (servers that review applications). */
  onApplyToJoin?: (guildId: string, inviteKey: string | null) => void | Promise<unknown>;
  /** View Application Status (the viewer already applied). */
  onViewApplication?: (guildId: string) => void | Promise<unknown>;
  /** Adopt Tag: members who don't wear the server's tag yet. */
  onAdoptTag?: (guildId: string) => void | Promise<unknown>;
  /** Retries a profile that failed to load. */
  onRetryGuildProfile?: (guildId: string) => void;
  /** "Want your own Server Tag? Create one" under profiles with a tag. */
  onCreateGuildTag?: () => void;
  /** A game's icon in the profile's games; without it the icons aren't buttons. */
  onOpenGame?: (game: APIGuildProfileGame) => void;
  /** The boost badge next to the name (members only). */
  onOpenGuildBoosting?: (guildId: string) => void;
}

export const GuildProfileActionsContext = createContext<GuildProfileActions>({});

GuildProfileActionsContext.displayName = 'GuildProfileActionsContext';

export const useGuildProfileActions = () => useContext(GuildProfileActionsContext);
