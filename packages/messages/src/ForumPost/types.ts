import type { APIMessage, APIThreadChannel } from '../Message/types';

/** The order a forum lists its posts in (`default_sort_order`). */
export const ForumSortOrder = { LATEST_ACTIVITY: 0, CREATION_DATE: 1 } as const;

export type ForumSortOrder = (typeof ForumSortOrder)[keyof typeof ForumSortOrder];

/** A forum or media channel's layout (`default_forum_layout`). */
export const ForumLayout = { DEFAULT: 0, LIST: 1, GRID: 2 } as const;

export type ForumLayout = (typeof ForumLayout)[keyof typeof ForumLayout];

/** The channel flag of a post pinned to the top of its forum. */
export const THREAD_PINNED_FLAG = 1 << 1;

/** A tag a forum offers its posts (`available_tags`). */
export interface APIForumTag {
  id: string;
  name: string;
  /** Only members who can manage threads can apply it. */
  moderated: boolean;
  emoji_id: string | null;
  /** The unicode emoji. */
  emoji_name: string | null;
  /** Undocumented: a preset color the client draws the pill in. */
  color?: 'danger' | 'success' | 'warning' | null;
}

/** The emoji posts offer as their first reaction (`default_reaction_emoji`). */
export interface APIDefaultReaction {
  emoji_id: string | null;
  emoji_name: string | null;
}

/** A forum (15) or media (16) channel, as the API sends it. */
export interface APIForumChannel {
  id: string;
  /** 15: forum, 16: media. */
  type: number;
  guild_id?: string;
  name: string;
  flags?: number;
  available_tags?: APIForumTag[];
  default_reaction_emoji?: APIDefaultReaction | null;
  default_sort_order?: ForumSortOrder | null;
  default_forum_layout?: ForumLayout;
}

/** A forum post: the thread channel, with the tag ids it has applied. */
export type APIForumPostThread = APIThreadChannel;

/** What the viewer has read of a post (the client's read states). */
export interface ForumPostReadState {
  /** Created since the viewer last opened the forum: the "New" badge. */
  isNew?: boolean;
  /** Has messages the viewer hasn't read: the title and preview show in the strong color. */
  hasUnreads?: boolean;
  /**
   * Unread messages since the viewer last opened the post: "(3 New)" next to the count. `0` means the count isn't
   * known yet ("1+"); `null` or missing shows nothing.
   */
  unreadCount?: number | null;
}

/** The post's media the cards preview: an attachment, an embed's image or a Components v2 media item. */
export interface ForumPostMedia {
  type: 'attachment' | 'embed' | 'component';
  src: string;
  width: number;
  height: number;
  spoiler: boolean;
  alt?: string;
  isVideo: boolean;
  /** Media channels use the attachment flagged as the thumbnail. */
  isThumbnail?: boolean;
  srcIsAnimated: boolean;
}

/** The data a forum post card reads; each one falls back to the resolvers when missing. */
export interface ForumPostDataProps {
  /** The post. */
  thread: APIForumPostThread;
  /** The forum or media channel; overrides `resolveForumChannel`. */
  parentChannel?: APIForumChannel | null;
  /**
   * The post's first message; overrides `getForumPostFirstMessage`. `null` means it was deleted, `undefined` defers
   * to the resolver.
   */
  firstMessage?: APIMessage | null;
  /** The viewer's read state of the post; overrides `getForumPostReadState`. */
  readState?: ForumPostReadState | null;
}
