import { memo, type KeyboardEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import { Clickable, Text } from '@discord-mana/components';
import { ChevronSmallDownIcon } from '@discord-mana/icons';
import styles from './ExpressionPickerListSectionHeading.module.css';

export interface ExpressionPickerListSectionHeadingProps {
  children?: ReactNode;
  trailing?: ReactNode;
  className?: string;
  icon?: ReactNode;
  /** Collapsible sections show a chevron. */
  isCollapsed?: boolean;
  onClick?: () => void;
  'aria-label'?: string;
}

const stopPropagation = (event: KeyboardEvent) => {
  if (event.key !== 'Escape') event.stopPropagation();
};

/** The sticky heading of a section in the expression pickers' lists. */
export const ExpressionPickerListSectionHeading = memo(
  ({
    children,
    trailing,
    className,
    icon,
    isCollapsed,
    onClick,
    'aria-label': ariaLabel,
  }: ExpressionPickerListSectionHeadingProps) => (
    <div className={clsx(styles.wrapper, className)}>
      <Clickable
        onClick={onClick}
        onKeyDown={stopPropagation}
        className={clsx(styles.header, { [styles.interactive]: isCollapsed != null })}
        aria-expanded={isCollapsed != null ? !isCollapsed : undefined}
        aria-label={ariaLabel}
      >
        {icon != null && (
          <div aria-hidden className={styles.headerIcon}>
            {icon}
          </div>
        )}
        <Text tag="span" variant="body-sm/semibold" color="none" lineClamp={1} className={styles.headerLabel}>
          {children}
        </Text>
        {isCollapsed != null ? (
          <ChevronSmallDownIcon
            size="custom"
            color="currentColor"
            className={clsx(styles.headerCollapseIcon, { [styles.headerCollapseIconCollapsed]: isCollapsed })}
            height={16}
            width={16}
          />
        ) : null}
      </Clickable>
      {trailing}
    </div>
  ),
);

ExpressionPickerListSectionHeading.displayName = 'ExpressionPickerListSectionHeading';
