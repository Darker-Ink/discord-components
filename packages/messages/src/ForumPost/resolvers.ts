import { useMessageResolvers } from '../MessageComponents/resolvers';
import type { APIMessage } from '../Message/types';
import type { APIForumChannel, ForumPostDataProps, ForumPostReadState } from './types';

/**
 * What forum post cards read from the client's stores. They're part of `MessageResolvers`, so the same object
 * configures messages and forum posts.
 */
export interface ForumPostResolvers {
  /** A forum or media channel: its tags, default reaction and sort order. */
  resolveForumChannel?: (channelId: string) => APIForumChannel | null | undefined;
  /** A post's first message; `null` when it was deleted, `undefined` while it loads. */
  getForumPostFirstMessage?: (threadId: string) => APIMessage | null | undefined;
  getForumPostReadState?: (threadId: string) => ForumPostReadState | null | undefined;
}

/** The post's data: the props, falling back to the resolvers. */
export const useForumPostData = ({ thread, parentChannel, firstMessage, readState }: ForumPostDataProps) => {
  const resolvers = useMessageResolvers();
  const parent =
    parentChannel !== undefined
      ? parentChannel
      : thread.parent_id != null
        ? (resolvers.resolveForumChannel?.(thread.parent_id) ?? null)
        : null;
  const message = firstMessage !== undefined ? firstMessage : resolvers.getForumPostFirstMessage?.(thread.id);
  const state = (readState !== undefined ? readState : resolvers.getForumPostReadState?.(thread.id)) ?? null;
  // The client never shows archived posts as new or unread.
  const archived = thread.thread_metadata?.archived === true;
  return {
    parent,
    firstMessage: message ?? null,
    isFirstMessageLoaded: message !== undefined,
    isNew: !archived && state?.isNew === true,
    hasUnreads: !archived && state?.hasUnreads === true,
    unreadCount: state?.unreadCount,
  };
};
