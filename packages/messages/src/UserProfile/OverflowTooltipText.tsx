import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Tooltip } from '@discord-mana/components';
import styles from './OverflowTooltipText.module.css';

/** One line of text that shows its full text in a tooltip when it's cut off. */
export const OverflowTooltipText = ({
  children,
  delay = 500,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) => (
  <>
    <Tooltip text={typeof children === 'string' ? children : null} position="top" delay={delay} overflowOnly ariaHidden>
      <div className={clsx(className, styles.overflow)}>{children}</div>
    </Tooltip>
    {/* The client's overflow tooltip leaves this empty anchor next to the text. */}
    <span style={{ display: 'none' }} />
  </>
);

OverflowTooltipText.displayName = 'OverflowTooltipText';
