import {
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { animated } from '@react-spring/web';
import clsx from 'clsx';
import {
  AccessibilityPreferencesContext,
  AppReferencePositionLayer,
  useTransition,
  type ReferenceAlign,
  type ReferencePosition,
} from '@discord-mana/components';
import styles from './LegacyTooltip.module.css';

export const LegacyTooltipColors = {
  PRIMARY: 'primary',
  GREY: 'grey',
  BRAND: 'brand',
  GREEN: 'green',
  RED: 'red',
} as const;

export type LegacyTooltipColor = (typeof LegacyTooltipColors)[keyof typeof LegacyTooltipColors];

const CLASS_NAMES: Record<string, string | undefined> = {
  top: styles.tooltipTop,
  bottom: styles.tooltipBottom,
  left: styles.tooltipLeft,
  right: styles.tooltipRight,
  center: styles.tooltipCenter,
  window_center: styles.tooltipCenter,
  primary: styles.tooltipPrimary,
  grey: styles.tooltipGrey,
  brand: styles.tooltipBrand,
  green: styles.tooltipGreen,
  red: styles.tooltipRed,
};

const SPRING = { tension: 2400, friction: 52 };
const HIDDEN = { scale: 0.95, opacity: 0 };
const HIDDEN_REDUCED = { scale: 1, opacity: 0 };
const SHOWN = { scale: 1, opacity: 1 };

const getPointerStyle = (position: ReferencePosition, align: ReferenceAlign, nudge: number) => {
  const horizontal = position === 'left' || position === 'right';
  let base = '50%';
  let offset = nudge;
  if (align === (horizontal ? 'top' : 'left')) {
    base = '0%';
    offset += 16;
  } else if (align === (horizontal ? 'bottom' : 'right')) {
    base = '100%';
    offset -= 20;
  }
  return { [horizontal ? 'top' : 'left']: `calc(${base} + ${offset}px)` };
};

export interface LegacyTooltipTriggerProps {
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onContextMenu?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  'aria-label'?: string;
}

export interface LegacyTooltipProps {
  children: (props: LegacyTooltipTriggerProps) => ReactNode;
  text?: ReactNode | (() => ReactNode);
  'aria-label'?: string | false;
  position?: ReferencePosition;
  align?: ReferenceAlign;
  color?: LegacyTooltipColor;
  spacing?: number;
  delay?: number;
  shouldShow?: boolean;
  forceOpen?: boolean;
  hideOnClick?: boolean;
  allowOverflow?: boolean;
  tooltipClassName?: string;
  tooltipStyle?: CSSProperties;
  tooltipContentClassName?: string;
  tooltipPointerClassName?: string;
}

/** The client's older tooltip: its trigger is a render prop, and it renders next to it in the app layer. */
export const LegacyTooltip = ({
  children,
  text,
  'aria-label': ariaLabel,
  position = 'top',
  align = 'center',
  color = 'primary',
  spacing = 8,
  delay,
  shouldShow = true,
  forceOpen = false,
  hideOnClick = true,
  allowOverflow = false,
  tooltipClassName,
  tooltipStyle,
  tooltipContentClassName,
  tooltipPointerClassName,
}: LegacyTooltipProps) => {
  const { reducedMotion, keyboardModeEnabled } = useContext(AccessibilityPreferencesContext);
  const siblingRef = useRef<HTMLSpanElement | null>(null);
  const targetRef = useRef<Element | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [show, setShow] = useState(false);
  const [hasTarget, setHasTarget] = useState(false);
  const visible = shouldShow && (show || forceOpen) && text != null;
  useLayoutEffect(() => {
    if (!visible) return;
    const element = siblingRef.current?.previousElementSibling ?? null;
    targetRef.current = element;
    setHasTarget(element != null);
  }, [visible]);
  useEffect(() => () => clearTimeout(timeoutRef.current ?? undefined), []);
  const toggle = useCallback((next: boolean) => flushSync(() => setShow(next)), []);
  const showTooltip = useCallback(() => {
    if (delay != null) timeoutRef.current = setTimeout(() => toggle(true), delay);
    else toggle(true);
  }, [delay, toggle]);
  const hideTooltip = useCallback(() => {
    clearTimeout(timeoutRef.current ?? undefined);
    toggle(false);
  }, [toggle]);
  const isVisible = visible && hasTarget;
  const transition = useTransition(isVisible, {
    keys: (value: boolean) => (value ? 'tooltip' : 'empty'),
    config: SPRING,
    from: reducedMotion.enabled ? HIDDEN_REDUCED : HIDDEN,
    enter: SHOWN,
    leave: reducedMotion.enabled ? HIDDEN_REDUCED : HIDDEN,
  });
  if (text == null) return <>{children({})}</>;
  const label =
    typeof ariaLabel === 'string' ? ariaLabel : typeof text === 'string' && ariaLabel !== false ? text : null;
  const triggerProps: LegacyTooltipTriggerProps = {
    onClick: () => {
      if (hideOnClick) hideTooltip();
    },
    onMouseEnter: showTooltip,
    onMouseLeave: hideTooltip,
    onContextMenu: hideTooltip,
    onFocus: () => {
      if (keyboardModeEnabled) showTooltip();
    },
    onBlur: hideTooltip,
  };
  if (label != null) triggerProps['aria-label'] = label;
  const content = typeof text === 'function' ? (isVisible ? text() : null) : text;
  return (
    <Fragment>
      {/* The trigger's handlers only touch the show timer when they're called. */}
      {/* eslint-disable-next-line react-hooks/refs */}
      {children(triggerProps)}
      <span ref={siblingRef} style={{ display: 'none' }} />
      {transition((style, item) =>
        item ? (
          <AppReferencePositionLayer
            disablePointerEvents
            targetRef={targetRef}
            position={position}
            autoInvert
            align={align}
            positionKey={`${typeof content === 'string' ? content : ''}:${position}`}
            spacing={spacing}
            nudgeAlignIntoViewport
          >
            {({ position: resolved, nudge }) => (
              <animated.div
                className={clsx(
                  styles.tooltip,
                  CLASS_NAMES[resolved ?? position],
                  CLASS_NAMES[color],
                  styles.tooltipDisablePointerEvents,
                  tooltipClassName,
                )}
                style={{ ...style, ...tooltipStyle }}
              >
                <div
                  className={clsx(styles.tooltipPointer, styles.tooltipPointerBg, tooltipPointerClassName)}
                  style={getPointerStyle(resolved ?? position, align, nudge)}
                />
                <div
                  className={clsx(styles.tooltipPointer, tooltipPointerClassName)}
                  style={getPointerStyle(resolved ?? position, align, nudge)}
                />
                <div
                  className={clsx(
                    styles.tooltipContent,
                    { [styles.tooltipContentAllowOverflow]: allowOverflow },
                    tooltipContentClassName,
                  )}
                >
                  {content}
                </div>
              </animated.div>
            )}
          </AppReferencePositionLayer>
        ) : null,
      )}
    </Fragment>
  );
};

LegacyTooltip.displayName = 'LegacyTooltip';
