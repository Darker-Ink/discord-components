import clsx from 'clsx';
import { Text, Tooltip } from '@discord-mana/components';
import { ChatIcon } from '@discord-mana/icons';
import { useMediaContext } from '../media/MediaContext';
import { Reaction, ReactionType, type ReactionsProps } from '../Message/Reactions';
import type { APIMessage, APIThreadChannel } from '../Message/types';
import { getThreadMessageCount } from '../Message/ThreadMessageAccessory';
import { useForumPostI18n } from './forumPostI18n';
import {
  formatForumPostTime,
  getDefaultReactionEmoji,
  getForumPostActivityTime,
  getTopReaction,
  getUnreadCountText,
  isArchivedLockedPost,
} from './forumPostUtils';
import { ForumSortOrder, type APIForumChannel } from './types';
import styles from './ForumPost.module.css';

export interface ForumPostMessageCountProps {
  thread: APIThreadChannel;
  iconSize: number;
  /** Dims the count once the viewer read every message (the gallery card). */
  showReadState?: boolean;
  /** Unread messages: "(3 New)" after the count. */
  unreadCount?: number | null;
}

/** The chat bubble and the post's message count ("50+" for old posts), with "(3 New)" when it has unreads. */
export const ForumPostMessageCount = ({
  thread,
  iconSize,
  showReadState = false,
  unreadCount,
}: ForumPostMessageCountProps) => {
  const i18n = useForumPostI18n();
  const count = thread.message_count ?? 0;
  const unread = getUnreadCountText(unreadCount, count);
  return (
    <div className={clsx(styles.messageCountBox, { [styles.hasRead]: showReadState && unread == null })}>
      <span className={styles.messageCountIcon}>
        <ChatIcon size="custom" color="currentColor" width={iconSize} height={iconSize} />
      </span>
      <div className={styles.messageCountText}>{getThreadMessageCount(count, thread.id)}</div>
      {unread == null ? null : (
        <Text className={styles.newMessageCount} variant="body-sm/semibold" color="text-brand">
          ({i18n.NEW_MESSAGE_COUNT(unread)})
        </Text>
      )}
    </div>
  );
};

ForumPostMessageCount.displayName = 'ForumPostMessageCount';

export interface ForumPostReactionProps {
  thread: APIThreadChannel;
  firstMessage: APIMessage;
  /** Reacts with the emoji, or removes the viewer's reaction (`me`). */
  onReactionClick?: ReactionsProps['onReactionClick'];
}

export interface ForumPostDefaultReactionProps extends ForumPostReactionProps {
  parentChannel: APIForumChannel | null | undefined;
}

/**
 * The forum's default reaction without a count, for posts nobody reacted to yet. Like any action it only shows
 * with its handler.
 */
export const ForumPostDefaultReaction = ({ thread, parentChannel, onReactionClick }: ForumPostDefaultReactionProps) => {
  const emoji = getDefaultReactionEmoji(parentChannel);
  if (emoji == null || onReactionClick == null) return null;
  return (
    <Reaction
      className={styles.updateReactionButton}
      reaction={{ emoji, count: 0, burstCount: 0, me: false, meBurst: false, type: ReactionType.NORMAL }}
      readOnly={isArchivedLockedPost(thread)}
      useChatFontScaling={false}
      hideCount
      onReactionClick={onReactionClick}
    />
  );
};

ForumPostDefaultReaction.displayName = 'ForumPostDefaultReaction';

/** The post's most used reaction, with its count. */
export const ForumPostTopReaction = ({ thread, firstMessage, onReactionClick }: ForumPostReactionProps) => {
  const reaction = getTopReaction(firstMessage);
  if (reaction == null) return null;
  return (
    <Reaction
      className={styles.updateReactionButton}
      reaction={reaction}
      readOnly={onReactionClick == null || isArchivedLockedPost(thread)}
      useChatFontScaling={false}
      onReactionClick={onReactionClick}
    />
  );
};

ForumPostTopReaction.displayName = 'ForumPostTopReaction';

export interface ForumPostActivityProps {
  thread: APIThreadChannel;
  /** Which time to show: the creation when the forum sorts by it, else the last activity. */
  sortOrder?: ForumSortOrder;
  /** "Now" for how long ago (defaults to the current time). */
  now?: Date;
}

/** "5m ago": the post's last activity (or creation), with the creation date in a tooltip. */
export const ForumPostActivity = ({
  thread,
  sortOrder = ForumSortOrder.LATEST_ACTIVITY,
  now,
}: ForumPostActivityProps) => {
  const i18n = useForumPostI18n();
  const created = thread.thread_metadata?.create_timestamp;
  const text = created == null ? null : i18n.POSTED_AT(i18n.DATE_TIME(new Date(Date.parse(created))));
  return (
    <Tooltip text={text}>
      <Text variant="body-sm/normal" color="text-default">
        {formatForumPostTime(getForumPostActivityTime(thread, sortOrder), now?.getTime(), i18n)}
      </Text>
    </Tooltip>
  );
};

ForumPostActivity.displayName = 'ForumPostActivity';

/** Whether animated media may play: the window has focus (or isn't tracked). */
export const useCanAnimateMedia = () => {
  const { isWindowFocused } = useMediaContext();
  return isWindowFocused ?? (typeof document === 'undefined' || document.hasFocus());
};
