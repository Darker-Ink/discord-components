import type { MouseEventHandler, ReactNode } from 'react';
import clsx from 'clsx';
import { Anchor } from '@discord-mana/components';
import { MessageTimestamp } from '../Message/MessageTimestamp';
import styles from './SystemMessage.module.css';

export interface SystemMessageProps {
  /** URL of a 16px image shown as the icon. */
  icon?: string;
  /** An icon element (e.g. from `@discord-mana/icons`), in place of `icon`. */
  iconNode?: ReactNode;
  /** When the message was sent; shown after the text. */
  timestamp?: string | Date;
  className?: string;
  children?: ReactNode;
  contentClassName?: string;
  iconClassName?: string;
  iconContainerClassName?: string;
  timestampClassName?: string;
  compact?: boolean;
  /** Content after the text and timestamp, inside the content column. */
  additionalContent?: ReactNode;
}

/**
 * The layout of a system message (joins, pins, boosts…): an icon in the avatar column, then the text with the
 * timestamp after it.
 */
export const SystemMessage = ({
  icon,
  iconNode,
  timestamp,
  className,
  children,
  contentClassName,
  iconClassName,
  iconContainerClassName,
  timestampClassName,
  compact = false,
  additionalContent,
}: SystemMessageProps) => (
  <div className={clsx(className, { [styles.container]: true, [styles.compact]: compact, [styles.cozy]: !compact })}>
    {iconNode != null && <div className={clsx(styles.iconContainer, iconContainerClassName)}>{iconNode}</div>}
    {icon != null && (
      <div className={styles.iconContainer}>
        <div
          data-accessibility="desaturate"
          className={clsx(styles.icon, styles.iconSize, iconClassName)}
          style={{ backgroundImage: `url("${icon}")` }}
        />
      </div>
    )}
    <div className={clsx(contentClassName, styles.content)}>
      <div>
        {children}
        {timestamp != null && <MessageTimestamp timestamp={timestamp} className={timestampClassName} />}
      </div>
      {additionalContent}
    </div>
  </div>
);

SystemMessage.displayName = 'SystemMessage';

/** "— Join the call": a link after the text. */
const SystemMessageAction = ({
  onClick,
  children,
}: {
  onClick?: MouseEventHandler<HTMLElement>;
  children: ReactNode;
}) => (
  <span className={styles.action}>
    —
    <Anchor onClick={onClick} className={styles.actionAnchor}>
      {children}
    </Anchor>
  </span>
);

SystemMessageAction.displayName = 'SystemMessage.Action';

SystemMessage.Action = SystemMessageAction;
