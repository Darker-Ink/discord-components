import type { HTMLAttributes, ReactNode, Ref } from 'react';
import clsx from 'clsx';
import { useMessageI18n } from '../Message/messageI18n';
import listItemStyles from '../Message/MessageListItem.module.css';
import styles from './MessageDivider.module.css';

const UnreadPillCap = ({ className, foreground }: { className?: string; foreground?: string }) => (
  <svg className={className} aria-hidden role="img" width={8} height={13} viewBox="0 0 8 13">
    <path
      className={foreground}
      stroke="currentColor"
      fill="transparent"
      d="M8.16639 0.5H9C10.933 0.5 12.5 2.067 12.5 4V9C12.5 10.933 10.933 12.5 9 12.5H8.16639C7.23921 12.5 6.34992 12.1321 5.69373 11.4771L0.707739 6.5L5.69373 1.52292C6.34992 0.86789 7.23921 0.5 8.16639 0.5Z"
    />
  </svg>
);

UnreadPillCap.displayName = 'UnreadPillCap';

export interface MessageDividerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The label in the middle of the line, e.g. the date of the messages below ("November 26, 2026"). */
  children?: ReactNode;
  /** The first unread message follows: the line turns red and ends in a "new" pill. */
  isUnread?: boolean;
  /** No label and the next message starts a group (the line takes the group's spacing). */
  isBeforeGroup?: boolean;
  contentClassName?: string;
  ref?: Ref<HTMLDivElement>;
}

/** The line between messages in the chat: a date change, the start of unread messages, or both. */
export const MessageDivider = ({
  className,
  contentClassName,
  isBeforeGroup = false,
  isUnread,
  children,
  ref,
  ...props
}: MessageDividerProps) => {
  const i18n = useMessageI18n();
  const label =
    typeof children === 'string' && isUnread
      ? `${i18n.NEW_MESSAGES_DIVIDER}, ${children}`
      : typeof children === 'string'
        ? children
        : isUnread
          ? i18n.NEW_MESSAGES_DIVIDER
          : undefined;
  return (
    <div
      {...props}
      ref={ref}
      role="separator"
      aria-label={label}
      className={clsx(
        clsx(className, {
          [listItemStyles.divider]: true,
          [listItemStyles.hasContent]: children != null,
          [listItemStyles.beforeGroup]: isBeforeGroup,
        }),
        { [styles.divider]: true, [styles.isUnread]: isUnread, [styles.hasContent]: children != null },
      )}
    >
      {children != null ? <span className={clsx(styles.content, contentClassName)}>{children}</span> : null}
      {isUnread ? (
        <span className={clsx(styles.unreadPill, styles.endCap)}>
          <UnreadPillCap foreground={styles.unreadPillCapStroke} className={styles.unreadPillCap} />
          {i18n.NEW_MESSAGES_DIVIDER}
        </span>
      ) : null}
    </div>
  );
};

MessageDivider.displayName = 'MessageDivider';
