import { createContext, useContext, useEffect, useId, useState, type MouseEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import type { APIMessage } from '../Message/types';
import { useMessageI18n } from '../Message/messageI18n';
import listItemStyles from '../Message/MessageListItem.module.css';
import { HoverBar } from './HoverBar';
import styles from './MessageHoverBar.module.css';

export interface MessageHoverBarContextValue {
  /** The message the bar belongs to. */
  message: APIMessage | null;
  /** Reports one of the bar's popouts opening or closing: the message stays highlighted while one is open. */
  setPopoutOpen: (key: string, open: boolean) => void;
}

export const MessageHoverBarContext = createContext<MessageHoverBarContextValue>({
  message: null,
  setPopoutOpen: () => {},
});

MessageHoverBarContext.displayName = 'MessageHoverBarContext';

export const useMessageHoverBar = () => useContext(MessageHoverBarContext);

/** Open state for a popout of the hover bar, reported to the message so it keeps its highlight. */
export const useHoverBarPopout = () => {
  const key = useId();
  const { setPopoutOpen } = useMessageHoverBar();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setPopoutOpen(key, open);
    return () => setPopoutOpen(key, false);
  }, [key, open, setPopoutOpen]);
  return [open, setOpen] as const;
};

const stopPropagation = (event: MouseEvent) => event.stopPropagation();

export interface MessageHoverBarProps {
  /** The message starts a group (the bar sits lower, over the header). */
  isHeader?: boolean;
  /** The message is a reply (the bar stays above the reply bar). */
  isReply?: boolean;
  className?: string;
  innerClassName?: string;
  children?: ReactNode;
}

/** Where the hover bar sits on a message: the top right corner, shown while the message is hovered or selected. */
export const MessageHoverBar = ({
  isHeader = false,
  isReply = false,
  className,
  innerClassName,
  children,
}: MessageHoverBarProps) => {
  const i18n = useMessageI18n();
  return (
    <div
      className={clsx(className, { [styles.container]: true, [styles.isHeader]: isHeader, [styles.isReply]: isReply })}
      onClick={stopPropagation}
      onContextMenu={stopPropagation}
      role="group"
      aria-label={i18n.MESSAGE_ACTIONS}
    >
      <HoverBar className={innerClassName}>{children}</HoverBar>
    </div>
  );
};

MessageHoverBar.displayName = 'MessageHoverBar';

/** The bar inside a `Message`, with the chat list's show-on-hover classes. */
export const MessageListHoverBar = (props: Omit<MessageHoverBarProps, 'className' | 'innerClassName'>) => (
  <MessageHoverBar {...props} className={listItemStyles.buttons} innerClassName={listItemStyles.buttonsInner} />
);

MessageListHoverBar.displayName = 'MessageListHoverBar';
