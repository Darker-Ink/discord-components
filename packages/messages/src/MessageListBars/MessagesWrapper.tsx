import type { HTMLAttributes, ReactNode, Ref } from 'react';
import clsx from 'clsx';
import styles from './MessagesWrapper.module.css';

export interface MessagesWrapperProps extends HTMLAttributes<HTMLDivElement> {
  /** The chat's scroller with the message list. The bars are positioned over it. */
  children?: ReactNode;
  /** Shown at the top, over the list: a `NewMessagesBar`. */
  newMessagesBar?: ReactNode;
  /** Shown at the bottom, over the list: a `JumpToPresentBar` or a `MessagesErrorBar`. */
  jumpToPresentBar?: ReactNode;
  /** Space between message groups in pixels (Appearance > Space between message groups). */
  messageGroupSpacing?: 0 | 4 | 8 | 16 | 24;
  ref?: Ref<HTMLDivElement>;
}

/** The chat's message area: the box the message list scrolls in, with its bars on top. */
export const MessagesWrapper = ({
  children,
  newMessagesBar,
  jumpToPresentBar,
  messageGroupSpacing = 16,
  className,
  ref,
  ...props
}: MessagesWrapperProps) => (
  <div {...props} ref={ref} className={clsx(styles.messagesWrapper, className, `group-spacing-${messageGroupSpacing}`)}>
    {newMessagesBar}
    {children}
    {jumpToPresentBar}
  </div>
);

MessagesWrapper.displayName = 'MessagesWrapper';
