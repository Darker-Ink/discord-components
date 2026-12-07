import type { ComponentType, MouseEvent, MouseEventHandler, ReactNode, Ref } from 'react';
import clsx from 'clsx';
import { Clickable, Tooltip, type ClickableProps } from '@discord-mana/components';
import buttonStyles from './HoverBarButtons.module.css';
import styles from './HoverBar.module.css';

/** An icon component of @discord-mana/icons (or anything taking the same `className` and `color`). */
export type HoverBarIconComponent = ComponentType<{ className?: string; color?: string }>;

export interface HoverBarProps {
  className?: string;
  children?: ReactNode;
}

/** The floating bar of buttons drawn over a message's top right corner (the client's message hover bar). */
export const HoverBar = ({ className, children }: HoverBarProps) => (
  <div className={clsx(clsx(className, styles.popover), buttonStyles.wrapper)}>{children}</div>
);

HoverBar.displayName = 'HoverBar';

export interface HoverBarSeparatorProps {
  className?: string;
}

/** The divider between the quick reactions and the other buttons. */
export const HoverBarSeparator = ({ className }: HoverBarSeparatorProps) => (
  <div className={clsx(styles.separator, className)} />
);

HoverBarSeparator.displayName = 'HoverBarSeparator';

export interface HoverBarButtonProps extends Omit<
  ClickableProps,
  'onClick' | 'children' | 'className' | 'ref' | 'innerRef'
> {
  /** The tooltip and the accessible name. */
  label: string;
  /** Overrides the accessible name. */
  ariaLabel?: string;
  /** Rich tooltip content in place of `label`. */
  tooltipText?: ReactNode;
  icon?: HoverBarIconComponent;
  iconProps?: Record<string, unknown>;
  onClick: (event: MouseEvent<HTMLElement>) => void;
  onContextMenu?: MouseEventHandler<HTMLElement>;
  onTooltipShow?: () => void;
  onTooltipHide?: () => void;
  /** Highlighted, e.g. while the button's popout is open. */
  selected?: boolean;
  disabled?: boolean;
  /** Red, for destructive actions such as Delete. */
  dangerous?: boolean;
  /** Draws a separator after the button. */
  separator?: boolean;
  buttonClassName?: string;
  /** Content in place of (or after) the icon, e.g. an emoji. */
  children?: ReactNode;
  ref?: Ref<HTMLElement>;
}

/** A hover bar button: an icon (or custom content) with its label in a tooltip. */
export const HoverBarButton = ({
  label,
  ariaLabel,
  tooltipText,
  icon: Icon,
  iconProps,
  onClick,
  onTooltipShow,
  onTooltipHide,
  disabled = false,
  dangerous,
  separator,
  buttonClassName,
  children,
  ref,
  selected = false,
  onContextMenu,
  ...props
}: HoverBarButtonProps) => (
  <Tooltip
    asContainer
    __unsupportedReactNodeAsText={tooltipText ?? label}
    onTooltipShow={onTooltipShow}
    onTooltipHide={onTooltipHide}
  >
    <>
      <Clickable
        innerRef={ref}
        onClick={disabled ? undefined : (event) => onClick(event)}
        onContextMenu={disabled ? undefined : onContextMenu}
        aria-disabled={disabled || undefined}
        className={clsx(clsx(styles.hoverBarButton, buttonClassName), {
          [buttonStyles.button]: true,
          [buttonStyles.selected]: selected,
          [buttonStyles.disabled]: disabled,
          [buttonStyles.dangerous]: dangerous,
        })}
        aria-label={ariaLabel ?? label}
        {...props}
      >
        {Icon != null ? <Icon className={styles.icon} color="currentColor" {...iconProps} /> : null}
        {children != null ? <div className={clsx(styles.icon, styles.buttonContent)}>{children}</div> : null}
      </Clickable>
      {separator ? <div className={buttonStyles.separator} /> : null}
    </>
  </Tooltip>
);

HoverBarButton.displayName = 'HoverBarButton';
