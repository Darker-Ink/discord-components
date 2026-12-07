import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { animated } from '@react-spring/web';
import clsx from 'clsx';
import {
  AccessibilityPreferencesContext,
  Clickable,
  HiddenVisually,
  Text,
  Tooltip,
  useSpring,
} from '@discord-mana/components';
import { ArrowAngleLeftUpIcon, ChevronSmallDownIcon, ReactionIcon } from '@discord-mana/icons';
import { Emoji } from '../Emoji/Emoji';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { UserProfileThemeTypes, type UserProfileThemeType } from './theme';
import type { APIActivityEmoji, APIProfileUser } from './types';
import { useUserProfileActions } from './UserProfileActions';
import { useUserProfileI18n } from './userProfileI18n';
import activityEmojiStyles from './ActivityEmoji.module.css';
import miniToolbarStyles from './MiniToolbar.module.css';
import toolbarStyles from './ProfileToolbar.module.css';
import styles from './CustomStatusBubble.module.css';

const StatusEmoji = ({ emoji, animate }: { emoji: APIActivityEmoji; animate: boolean }) => {
  const resolvers = useMessageResolvers();
  const name = emoji.id != null ? emoji.name : (resolvers.getEmojiName?.({ name: emoji.name }) ?? emoji.name);
  const alt = `:${name}:`;
  return (
    <Tooltip text={alt} delay={300} ariaHidden>
      <Emoji
        className={clsx(activityEmojiStyles.emoji, styles.statusEmoji)}
        emojiId={emoji.id}
        emojiName={emoji.name}
        animated={emoji.animated}
        shouldAnimate={animate}
        alt={alt}
      />
    </Tooltip>
  );
};

StatusEmoji.displayName = 'StatusEmoji';

const getLayoutHeight = (element: HTMLElement) => parseFloat(getComputedStyle(element).height);

export interface CustomStatusBubbleProps {
  emoji: APIActivityEmoji | null;
  text: string | null;
  /** The bubble's group label ("{name}'s custom status"). */
  statusLabel: string;
  themeType: UserProfileThemeType;
  animate?: boolean;
  className?: string;
  referenceClassName?: string;
  /** The hover toolbar; it gets whether the bubble can expand. */
  renderToolbar?: (isExpandable: boolean) => ReactNode;
  onShowToolbar?: (show: boolean) => void;
  /**
   * Whether the profile has finished opening. The bubble measures its text only then: while a modal scales in,
   * the measured heights are scaled too and would clip the text.
   */
  hasEntered?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/**
 * The thought bubble beside the avatar. It shows two lines and expands on hover (up to 144px in popouts) when the
 * status is longer; hidden copies of the content measure both heights.
 */
export const CustomStatusBubble = ({
  emoji,
  text,
  statusLabel,
  themeType,
  animate = false,
  className,
  referenceClassName,
  renderToolbar,
  onShowToolbar,
  hasEntered = true,
  ref,
}: CustomStatusBubbleProps) => {
  const i18n = useUserProfileI18n();
  const { reducedMotion } = useContext(AccessibilityPreferencesContext);
  const contentId = useId();
  const emojiAllowance = emoji != null ? 1.25 : 0;
  const collapsedMax = 36 + emojiAllowance;
  const expandedMax = 144 + emojiAllowance;
  const clampedRef = useRef<HTMLDivElement>(null);
  const unclampedRef = useRef<HTMLDivElement>(null);
  const clampedHeight = useRef(collapsedMax);
  const fullHeight = useRef(collapsedMax);
  const isEmojiOnly = emoji != null && text == null;
  const [collapsed, setCollapsed] = useState(true);
  const [expandable, setExpandable] = useState(!isEmojiOnly && hasEntered);
  const [expanded, setExpanded] = useState(false);
  const isModal = themeType === UserProfileThemeTypes.MODAL_V2;
  const clampHeight = useCallback(
    (height: number) => (isModal ? height : Math.min(height, expandedMax)),
    [expandedMax, isModal],
  );
  const timeout = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timeout.current != null) window.clearTimeout(timeout.current);
    },
    [],
  );
  const [style, api] = useSpring(() => ({
    maxHeight: `${clampedHeight.current}px`,
    config: { clamp: true, duration: 150 },
  }));
  const setExpandedState = (expand: boolean) => {
    if (!expandable) return;
    setExpanded(expand);
    if (expand)
      api.start({
        maxHeight: `${clampHeight(fullHeight.current)}px`,
        delay: reducedMotion.enabled ? 0 : 300,
        config: { clamp: true, duration: reducedMotion.enabled ? 0 : 150 },
      });
    else api.start({ maxHeight: `${Math.min(clampedHeight.current, collapsedMax)}px`, delay: 0 });
    if (timeout.current != null) window.clearTimeout(timeout.current);
    if (reducedMotion.enabled) setCollapsed(!expand);
    else timeout.current = window.setTimeout(() => setCollapsed(!expand), expand ? 300 : 150);
  };
  // The client measures with getBoundingClientRect, which a modal's scale-in transform shrinks: read the layout
  // height instead, and measure again when the copies resize (fonts or emoji images that load late rewrap the text).
  const measure = useCallback(() => {
    if (clampedRef.current == null || unclampedRef.current == null) return;
    const clamped = getLayoutHeight(clampedRef.current);
    const full = getLayoutHeight(unclampedRef.current);
    const fullClamped = clampHeight(full);
    setExpandable(fullClamped > clamped);
    clampedHeight.current = clamped;
    fullHeight.current = full;
    api.start({ maxHeight: `${collapsed ? Math.min(clamped, collapsedMax) : fullClamped}px` });
  }, [api, collapsed, collapsedMax, clampHeight]);
  useLayoutEffect(() => {
    if (hasEntered) measure();
  }, [hasEntered, text, emoji, measure]);
  useEffect(() => {
    if (!hasEntered || clampedRef.current == null || unclampedRef.current == null) return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(clampedRef.current);
    observer.observe(unclampedRef.current);
    return () => observer.disconnect();
  }, [hasEntered, measure]);
  const emojiNode = emoji != null ? <StatusEmoji emoji={emoji} animate={animate} /> : null;
  const textNode =
    text != null && text !== '' ? (
      <Text variant="body-sm/normal" className={styles.statusText}>
        {text}
      </Text>
    ) : null;
  const toggleLabel = expanded ? i18n.COLLAPSE_CUSTOM_STATUS : i18n.EXPAND_CUSTOM_STATUS;
  return (
    <>
      <div className={clsx(styles.referenceContainer, referenceClassName)}>
        <div className={styles.outer}>
          <span className={styles.inner}>
            <div className={styles.content}>
              {emojiNode}
              {textNode}
            </div>
            <div ref={clampedRef} className={clsx(styles.content, styles.referenceMeasurement)}>
              {emojiNode}
              {textNode}
            </div>
            <div ref={unclampedRef} className={clsx(styles.content, styles.unclamped, styles.referenceMeasurement)}>
              {emojiNode}
              {textNode}
            </div>
          </span>
        </div>
      </div>
      <div
        className={clsx(styles.container, className)}
        onMouseEnter={() => {
          onShowToolbar?.(true);
          setExpandedState(true);
        }}
        onMouseLeave={() => {
          onShowToolbar?.(false);
          setExpandedState(false);
        }}
      >
        <div ref={ref} className={styles.outer} role="group" aria-label={statusLabel}>
          <span className={styles.inner}>
            <animated.div
              id={contentId}
              style={style}
              className={clsx(styles.content, {
                [styles.unclamped]: !collapsed && isModal,
                [styles.compactExpanded]: !collapsed && !isModal,
              })}
            >
              {emojiNode}
              {textNode}
            </animated.div>
          </span>
        </div>
        {renderToolbar?.(expandable)}
        {expandable && (
          <HiddenVisually showOnFocus>
            <Clickable
              className={styles.expandCollapseButton}
              aria-label={toggleLabel}
              aria-controls={contentId}
              aria-expanded={expanded}
              onClick={() => setExpandedState(!expanded)}
              focusProps={{ ringClassName: styles.expandCollapseButtonFocusRing }}
            >
              <ChevronSmallDownIcon
                size="xs"
                color="currentColor"
                className={expanded ? styles.collapseIcon : undefined}
              />
            </Clickable>
          </HiddenVisually>
        )}
      </div>
    </>
  );
};

CustomStatusBubble.displayName = 'CustomStatusBubble';

/** React and Reply buttons that float over a status while it's hovered. */
export const CustomStatusToolbar = ({
  user,
  isVisible,
  isExpandable,
}: {
  user: APIProfileUser;
  isVisible: boolean;
  isExpandable: boolean;
}) => {
  const i18n = useUserProfileI18n();
  const { onReactToStatus, onReplyToStatus } = useUserProfileActions();
  if (onReactToStatus == null && onReplyToStatus == null) return null;
  const button = (label: string, tooltip: string, icon: ReactNode, onClick: () => void) => (
    <Tooltip asContainer text={tooltip} shouldShow={isVisible} delay={0} ariaHidden>
      <Clickable
        className={clsx(toolbarStyles.button, miniToolbarStyles.button)}
        aria-label={label}
        aria-haspopup="dialog"
        onClick={onClick}
      >
        {icon}
      </Clickable>
    </Tooltip>
  );
  return (
    <div
      className={clsx(toolbarStyles.popover, toolbarStyles.statusPopover, miniToolbarStyles.wrapper, {
        [toolbarStyles.visible]: isVisible,
        [toolbarStyles.expandable]: isExpandable,
      })}
    >
      {onReactToStatus != null &&
        button(
          i18n.REACT_TO_STATUS,
          i18n.SEND_REACTION,
          <ReactionIcon size="xs" className={toolbarStyles.icon} />,
          () => onReactToStatus(user, 'STATUS'),
        )}
      {onReplyToStatus != null &&
        button(
          i18n.REPLY_TO_STATUS,
          i18n.REPLY,
          <ArrowAngleLeftUpIcon size="xs" className={toolbarStyles.icon} />,
          () => onReplyToStatus(user, 'STATUS'),
        )}
    </div>
  );
};

CustomStatusToolbar.displayName = 'CustomStatusToolbar';

export interface UserProfileCustomStatusProps {
  user: APIProfileUser;
  displayName: string;
  emoji: APIActivityEmoji | null | undefined;
  state: string | null | undefined;
  isCurrentUser: boolean;
  themeType: UserProfileThemeType;
  /** Leaves out the React and Reply toolbar (apps' profiles). */
  disableToolbar?: boolean;
  animate?: boolean;
  className?: string;
  referenceClassName?: string;
  /** Whether the profile has finished opening (the modal's enter transition); the bubble measures only then. */
  hasEntered?: boolean;
}

/** A user's custom status bubble; other people's get the React and Reply toolbar on hover. */
export const UserProfileCustomStatus = ({
  user,
  displayName,
  emoji,
  state,
  isCurrentUser,
  themeType,
  disableToolbar = false,
  animate,
  className,
  referenceClassName,
  hasEntered,
}: UserProfileCustomStatusProps) => {
  const i18n = useUserProfileI18n();
  const [showToolbar, setShowToolbar] = useState(false);
  const text = state != null && state !== '' ? state : null;
  if (emoji == null && text == null) return null;
  const statusLabel = isCurrentUser ? i18n.YOUR_CUSTOM_STATUS : i18n.CUSTOM_STATUS_LABEL(displayName);
  const withToolbar = !isCurrentUser && user.bot !== true && !disableToolbar;
  return (
    <CustomStatusBubble
      emoji={emoji ?? null}
      text={text}
      statusLabel={statusLabel}
      themeType={themeType}
      animate={animate}
      className={className}
      referenceClassName={referenceClassName}
      hasEntered={hasEntered}
      onShowToolbar={withToolbar ? setShowToolbar : undefined}
      renderToolbar={
        withToolbar
          ? (isExpandable) => <CustomStatusToolbar user={user} isVisible={showToolbar} isExpandable={isExpandable} />
          : undefined
      }
    />
  );
};

UserProfileCustomStatus.displayName = 'UserProfileCustomStatus';
