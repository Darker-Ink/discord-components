import { useContext, useId, type ReactNode } from 'react';
import clsx from 'clsx';
import { FocusRing, textVariantClassNames, useManaContext } from '@discord-mana/components';
import { ChatCheckIcon } from '@discord-mana/icons';
import { formatDate } from '../formatTimestamp';
import { MediaInteractionContext } from '../media/MediaInteractionContext';
import { useMessageI18n, type MessageI18n } from '../Message/messageI18n';
import styles from './MessageListBars.module.css';

const DAY = 864e5;

// The client's test: within a day of each other and on the same day of the month.
const isSameDay = (a: Date, b: Date) => Math.abs(a.getTime() - b.getTime()) <= DAY && a.getDate() === b.getDate();

/**
 * The bar's text the way the client words it: the unread count since the oldest unread message's time, with its
 * date when that isn't today, and a "+" when the count is a lower bound.
 */
export const getNewMessagesBarText = (
  i18n: MessageI18n,
  locale: string,
  {
    count,
    since,
    estimated = false,
    now = new Date(),
  }: Pick<NewMessagesBarProps, 'estimated' | 'now'> & {
    count: number;
    since: Date | number | string;
  },
) => {
  const date = new Date(since);
  const time = formatDate(date, 'LT', locale);
  if (isSameDay(now, date))
    return estimated ? i18n.NEW_MESSAGES_ESTIMATED_SINCE(count, time) : i18n.NEW_MESSAGES_SINCE(count, time);
  const day = formatDate(date, 'LL', locale);
  return estimated
    ? i18n.NEW_MESSAGES_ESTIMATED_SINCE_ON(count, time, day)
    : i18n.NEW_MESSAGES_SINCE_ON(count, time, day);
};

export interface NewMessagesBarProps {
  /** The bar's text. Without it the bar words `count` and `since` like the client. */
  content?: ReactNode;
  /** Unread messages in the channel. */
  count?: number;
  /** When the oldest unread message was sent. */
  since?: Date | number | string;
  /**
   * The count is a lower bound ("50+ new messages"), as when the client hasn't loaded every unread message: it
   * counts the loaded ones.
   */
  estimated?: boolean;
  /** The current time, for whether `since` is today. */
  now?: Date;
  /** Clicking the text: the client jumps to the oldest unread message. */
  onJumpToUnread?: () => void;
  /** "Mark As Read". */
  onMarkAsRead?: () => void;
}

/** The bar at the top of the chat while there are unread messages above: "12 new messages since 3:45 PM". */
export const NewMessagesBar = ({
  content,
  count,
  since,
  estimated,
  now,
  onJumpToUnread,
  onMarkAsRead,
}: NewMessagesBarProps) => {
  const i18n = useMessageI18n();
  const { locale } = useManaContext();
  const descriptionId = `NewMessagesBarJumpToNewMessages_${useId()}`;
  const { disableInteractions } = useContext(MediaInteractionContext);
  if (disableInteractions) return null;
  const text =
    content ??
    (count != null && since != null ? getNewMessagesBarText(i18n, locale, { count, since, estimated, now }) : null);
  const mainClassName = clsx(styles.barButtonMain, styles.barButtonBase, textVariantClassNames['body-sm/medium']);
  return (
    <div className={clsx(styles.newMessagesBar, styles.barBase)}>
      {onJumpToUnread != null ? (
        <FocusRing offset={4}>
          <button
            type="button"
            className={mainClassName}
            onClick={onJumpToUnread}
            aria-label={i18n.JUMP_TO_LAST_UNREAD_MESSAGE}
            aria-describedby={descriptionId}
          >
            <span id={descriptionId} className={styles.span}>
              {text}
            </span>
          </button>
        </FocusRing>
      ) : (
        <div className={mainClassName}>
          <span className={styles.span}>{text}</span>
        </div>
      )}
      {onMarkAsRead != null ? (
        <div className={styles.buttonWrapper}>
          <FocusRing offset={4}>
            <button
              type="button"
              onClick={onMarkAsRead}
              className={clsx(styles.barButtonAlt, styles.barButtonBase, textVariantClassNames['body-sm/medium'])}
            >
              <span className={styles.markAsReadText}>{i18n.MARK_AS_READ}</span>
              <ChatCheckIcon size="md" color="currentColor" className={styles.barButtonIcon} />
            </button>
          </FocusRing>
        </div>
      ) : null}
    </div>
  );
};

NewMessagesBar.displayName = 'NewMessagesBar';
