import { useContext } from 'react';
import clsx from 'clsx';
import { Clickable, Spinner, SpinnerTypes, textVariantClassNames } from '@discord-mana/components';
import { MediaInteractionContext } from '../media/MediaInteractionContext';
import { useMessageI18n } from '../Message/messageI18n';
import styles from './MessageListBars.module.css';

export interface MessagesErrorBarProps {
  /** "Try Again": the whole bar is the button. Without it the bar only reports the error. */
  onClick?: () => void;
  /** Retrying: loading dots in place of "Try Again". */
  loading?: boolean;
  className?: string;
}

/** The bar at the bottom of the chat when messages couldn't be loaded: "Messages Failed To Load". */
export const MessagesErrorBar = ({ onClick, loading, className }: MessagesErrorBarProps) => {
  const i18n = useMessageI18n();
  const { disableInteractions } = useContext(MediaInteractionContext);
  if (disableInteractions) return null;
  const barClassName = clsx(styles.messagesErrorBar, styles.bottomBar, styles.barBase, className);
  const children = (
    <>
      <div className={clsx(styles.barButtonMain, styles.barButtonBase, textVariantClassNames['body-sm/medium'])}>
        {i18n.MESSAGES_FAILED_TO_LOAD}
      </div>
      {loading ? (
        <Spinner type={SpinnerTypes.PULSING_ELLIPSIS} className={styles.spinner} itemClassName={styles.spinnerItem} />
      ) : onClick != null ? (
        <div
          className={clsx(
            styles.barButtonAlt,
            styles.barButtonBase,
            textVariantClassNames['body-sm/medium'],
            styles.errorLoadingBarAlt,
          )}
        >
          {i18n.TRY_AGAIN}
        </div>
      ) : null}
    </>
  );
  if (onClick == null) return <div className={barClassName}>{children}</div>;
  return (
    <Clickable
      className={barClassName}
      onClick={onClick}
      focusProps={{ offset: { top: 4, right: 4, bottom: 12, left: 4 } }}
    >
      {children}
    </Clickable>
  );
};

MessagesErrorBar.displayName = 'MessagesErrorBar';
