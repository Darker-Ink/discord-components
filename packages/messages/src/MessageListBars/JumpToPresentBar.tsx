import { useContext, type MouseEvent } from 'react';
import clsx from 'clsx';
import { Button, FocusRing, Spinner, SpinnerTypes, textVariantClassNames } from '@discord-mana/components';
import { MediaInteractionContext } from '../media/MediaInteractionContext';
import { useMessageI18n } from '../Message/messageI18n';
import styles from './MessageListBars.module.css';

export const JumpToPresentBarTypes = {
  /** Scrolled up into older messages. */
  OLD_MESSAGES: 0,
  /** Jumped to a replied-to message. */
  REPLY: 1,
} as const;

export type JumpToPresentBarType = (typeof JumpToPresentBarTypes)[keyof typeof JumpToPresentBarTypes];

export interface JumpToPresentBarProps {
  type?: JumpToPresentBarType;
  /**
   * "Jump To Present" (or "Jump To Original Message" for a reply); clicking anywhere on the bar calls it too.
   * Without it the bar shows its loading dots, as while the client loads the present.
   */
  onClick?: () => void;
  className?: string;
}

/** The bar at the bottom of the chat while older messages are shown: "You're Viewing Older Messages". */
export const JumpToPresentBar = ({
  type = JumpToPresentBarTypes.OLD_MESSAGES,
  onClick,
  className,
}: JumpToPresentBarProps) => {
  const i18n = useMessageI18n();
  const { disableInteractions } = useContext(MediaInteractionContext);
  if (disableInteractions) return null;
  const handleClick = (event: MouseEvent) => {
    event.stopPropagation();
    onClick?.();
  };
  const isReply = type === JumpToPresentBarTypes.REPLY;
  return (
    <div
      onClick={onClick != null ? handleClick : undefined}
      className={clsx(styles.jumpToPresentBar, styles.bottomBar, styles.barBase, className)}
    >
      <div className={clsx(styles.barButtonMain, styles.barButtonBase, textVariantClassNames['body-sm/medium'])}>
        {isReply ? i18n.VIEWING_REPLY : i18n.VIEWING_OLDER_MESSAGES}
      </div>
      {onClick != null ? (
        <FocusRing offset={-2}>
          <Button
            variant="primary"
            size="sm"
            text={isReply ? i18n.JUMP_TO_ORIGINAL_MESSAGE : i18n.JUMP_TO_PRESENT}
            onClick={handleClick}
          />
        </FocusRing>
      ) : (
        <Spinner type={SpinnerTypes.PULSING_ELLIPSIS} className={styles.spinner} itemClassName={styles.spinnerItem} />
      )}
    </div>
  );
};

JumpToPresentBar.displayName = 'JumpToPresentBar';
