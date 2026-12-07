import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import clsx from 'clsx';
import { BlockInteractions, Clickable, HiddenVisually, Text, textVariantClassNames } from '@discord-mana/components';
import { useMessageActions } from '../MessageComponents/MessageActions';
import { createResolver, useMessageResolvers } from '../MessageComponents/resolvers';
import { BotTag } from './BotTag';
import { useRenderMarkdown } from './markdown';
import { getSnowflakeTimestamp } from './MessageContent';
import { getBotTagType, getMessageAuthor, MessageUsername } from './MessageHeader';
import { useMessageI18n, type MessageI18n } from './messageI18n';
import { getReplyPreview } from './RepliedMessage';
import type { APIMessage, APIThreadChannel } from './types';
import messageStyles from './Message.module.css';
import styles from './ThreadMessageAccessory.module.css';

// Threads created before this id counted their messages only up to 50, so the client shows "50+" for them.
const MESSAGE_COUNT_CUTOFF_ID = 992549565104128000n;

/** The client's capped message count: "0", the count, "50+" for old threads or "100k+". */
export const getThreadMessageCount = (count: number | null | undefined, threadId: string | null | undefined) => {
  if (count == null || count < 0) return '0';
  const isOld = threadId == null || BigInt(threadId) <= MESSAGE_COUNT_CUTOFF_ID;
  if (isOld && count >= 50) return '50+';
  return count >= 100000 ? '100k+' : `${count}`;
};

/** When the thread was last active: its last message, else its creation. */
const getThreadLastActivity = (thread: APIThreadChannel) => {
  if (thread.last_message_id != null) return getSnowflakeTimestamp(thread.last_message_id);
  const created = thread.thread_metadata?.create_timestamp;
  if (created != null) return Date.parse(created);
  return getSnowflakeTimestamp(thread.id);
};

/** "5m ago", "3h ago", "2d ago", ">30d ago", then the date. */
export const formatTimeAgo = (timestamp: number, now: number | undefined, i18n: MessageI18n) => {
  const seconds = Math.round(((now ?? Date.now()) - timestamp) / 1000);
  if (seconds < 60) return i18n.TIME_AGO_MINUTES(1);
  if (seconds < 3600) return i18n.TIME_AGO_MINUTES(Math.floor(seconds / 60));
  if (seconds < 86400) return i18n.TIME_AGO_HOURS(Math.floor(seconds / 3600));
  if (seconds < 2592000) return i18n.TIME_AGO_DAYS(Math.floor(seconds / 86400));
  if (seconds < 31104000) return i18n.TIME_AGO_MONTHS;
  return i18n.TIME_AGO_DATE(new Date(timestamp));
};

/** The thread's last message: avatar, author and a one-line preview. */
const ThreadMessageAccessoryMessage = ({ message }: { message: APIMessage }) => {
  const i18n = useMessageI18n();
  const renderMarkdown = useRenderMarkdown();
  const resolver = createResolver(useMessageResolvers(), message.resolved);
  const user = resolver.user(message.author.id) ?? message.author;
  const author = getMessageAuthor(user, resolver, message.member);
  const tagType = getBotTagType(message);
  const content =
    message.content != null && message.content !== ''
      ? renderMarkdown(message.content, {
          kind: 'reply-preview',
          messageId: message.id,
          channelId: message.channel_id,
        })
      : null;
  const { placeholder, rendered, trailingIcon } = getReplyPreview(message, content, i18n, {
    content: messageStyles.threadMessageAccessoryContent,
    trailingIcon: messageStyles.threadMessageAccessoryContentTrailingIcon,
  });
  return (
    <div className={messageStyles.threadMessageAccessory}>
      <img
        alt=""
        src={resolver.avatarURL(user, 16) ?? undefined}
        className={messageStyles.threadMessageAccessoryAvatar}
      />
      <MessageUsername
        compact
        author={author}
        systemTag={
          tagType != null ? (
            <BotTag className={clsx(messageStyles.botTagCompact, messageStyles.botTag)} type={tagType} useRemSizes />
          ) : null
        }
      />
      <div className={messageStyles.threadMessageAccessoryPreview}>
        {rendered ?? <span className={messageStyles.threadMessageAccessoryPlaceholder}>{placeholder}</span>}
        {trailingIcon}
      </div>
    </div>
  );
};

ThreadMessageAccessoryMessage.displayName = 'ThreadMessageAccessoryMessage';

export interface ThreadMessageAccessoryProps {
  /** The thread started from the message (the API's `message.thread`). */
  thread: APIThreadChannel;
  /** The thread's last message; without one the card says there are no recent messages. */
  mostRecentMessage?: APIMessage | null;
  /** Draws the card under a system message (no top margin, a shorter spine). */
  isSystemMessage?: boolean;
  compact?: boolean;
  /** "Now" for how long ago the thread was active (defaults to the current time). */
  now?: Date;
}

/**
 * The card under a message that started a thread: the thread's name, its message count, and its last message
 * with how long ago it was active. Clicking it calls `MessageActions.onOpenThread`.
 */
export const ThreadMessageAccessory = ({
  thread,
  mostRecentMessage,
  isSystemMessage = false,
  compact = false,
  now,
}: ThreadMessageAccessoryProps) => {
  const i18n = useMessageI18n();
  const actions = useMessageActions();
  const count = thread.message_count ?? 0;
  const timestamp = (
    <span className={styles.timestamp}>
      {formatTimeAgo(getThreadLastActivity(thread), now?.getTime(), i18n)}
    </span>
  );
  let bottomLine: ReactNode;
  if (thread.thread_metadata?.archived) bottomLine = i18n.THREAD_NO_RECENT_MESSAGES;
  else if (count === 0) bottomLine = i18n.THREAD_NO_MESSAGES;
  else if (mostRecentMessage == null)
    bottomLine = (
      <>
        <span>{i18n.THREAD_NO_RECENT_MESSAGES}</span>
        {timestamp}
      </>
    );
  else
    bottomLine = (
      <>
        <ThreadMessageAccessoryMessage message={mostRecentMessage} />
        {timestamp}
      </>
    );
  const onClick = (event: MouseEvent<HTMLElement>) => {
    event.stopPropagation();
    actions.onOpenThread?.(thread.id, event);
  };
  // The client opens the thread on Enter and Space (Shift too, to open it in a split view), but not with other
  // modifiers.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    event.stopPropagation();
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    event.currentTarget.dispatchEvent(
      new window.MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: event.shiftKey }),
    );
  };
  return (
    <>
      <div className={clsx(styles.spine, { [styles.cozy]: !compact, [styles.systemMessageSpine]: isSystemMessage })} />
      <Clickable
        onClick={onClick}
        onKeyDown={onKeyDown}
        aria-roledescription={i18n.OPEN_THREAD_BUTTON}
        className={clsx(styles.container, { [styles.systemMessageContainer]: isSystemMessage })}
      >
        <BlockInteractions>
          <div className={styles.topLine}>
            <HiddenVisually>{i18n.THREAD}</HiddenVisually>
            <Text variant="body-sm/semibold" color="text-strong" tag="span" className={styles.name}>
              {thread.name}
            </Text>
            <span className={clsx(styles.cta, textVariantClassNames['body-sm/semibold'])} aria-hidden={!(count > 0)}>
              {i18n.THREAD_MESSAGE_COUNT(getThreadMessageCount(count, thread.id))}
            </span>
          </div>
          <Text variant="body-sm/normal" aria-hidden lineClamp={1} color="text-default" className={styles.bottomLine}>
            {bottomLine}
          </Text>
        </BlockInteractions>
      </Clickable>
    </>
  );
};

ThreadMessageAccessory.displayName = 'ThreadMessageAccessory';
