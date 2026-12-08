import type { MouseEvent } from 'react';
import type { APIMessage, APIMessageReference, APIStickerItem, APIUser } from '../Message/types';

/**
 * What clicking the links and buttons of system messages does (joins, pins, boosts, threads…). The client
 * navigates, opens popouts or sends messages; apps can hook in through `MessageActions`. Links still render
 * (and do nothing) without a handler, like the client's.
 */
export interface SystemMessageActions {
  /** A user's name in a system message (the client opens their profile popout). */
  onClickUser?: (user: APIUser, event: MouseEvent<HTMLElement>) => void;
  /**
   * "a message" of a pin, a closed poll's title or "View Poll", and a forwarded message's origin (the client jumps
   * to the message).
   */
  onJumpToMessage?: (reference: APIMessageReference, event: MouseEvent<HTMLElement>) => void;
  /** "See all pinned messages" (the client opens the channel's pins). */
  onOpenPins?: (channelId: string) => void;
  /**
   * "Wave to say hi!" under a join, or the sticker button under a role subscription purchase: the client replies
   * to the message with the sticker.
   */
  onWave?: (sticker: APIStickerItem, message: APIMessage) => void;
  /** "Join the call" of an ongoing call. */
  onJoinCall?: (channelId: string) => void;
  /** "Join Stream" of a live notice (the client opens the user's stream in the voice channel). */
  onJoinStream?: (stream: { ownerId: string; channelId: string; guildId: string }) => void;
  /** A thread's name in "started a thread" (the client opens the thread). */
  onOpenThread?: (threadId: string, event: MouseEvent<HTMLElement>) => void;
  /** "See all threads" (the client opens the channel's thread list). */
  onViewThreads?: (channelId: string) => void;
  /** A server's name (the client opens it, or its server popout for a followed channel's server). */
  onOpenGuild?: (guildId: string, event: MouseEvent<HTMLElement>) => void;
  /** "Server Settings" of a Discovery removal (the client opens the server's Discovery settings). */
  onOpenGuildSettings?: (guildId: string) => void;
  /** "Edit Group" of a group DM's name or icon change. */
  onEditGroup?: (channelId: string) => void;
  /** A boost message or its gem (the client opens the server's boosting perks). */
  onClickBoost?: (guildId: string) => void;
  /** The server link of a role subscription purchase (the client opens the server's subscriptions). */
  onOpenRoleSubscriptions?: (guildId: string, listingId: string | null) => void;
  /** The product of a purchase notification (the client opens the server shop's listing). */
  onOpenGuildProduct?: (guildId: string, listingId: string) => void;
  /**
   * "See the leaderboard" and "Check it out" of a server space update (leaderboard, Popular Music, whiteboard): the
   * client opens the server's space.
   */
  onOpenGuildSpace?: (guildId: string) => void;
}
