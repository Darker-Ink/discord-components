import { useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import clsx from 'clsx';
import { HiddenVisually, StatusTypes, Text, Tooltip, useStatusColor } from '@discord-mana/components';
import { AppsIcon, GameControllerIcon, MusicIcon, TvIcon } from '@discord-mana/icons';
import { Emoji } from '../Emoji/Emoji';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { isEmbeddedActivity, isSpotifyActivity } from './activities';
import { OverflowTooltipText } from './OverflowTooltipText';
import { ActivityTypes, type APIActivity, type APIActivityEmoji } from './types';
import { useUserProfileI18n, type UserProfileI18n } from './userProfileI18n';
import styles from './ActivityStatus.module.css';

type IconComponent = ComponentType<{ size?: 'custom'; color?: string; className?: string }>;

const StatusDisplayTypes = { NAME: 0, STATE: 1, DETAILS: 2 } as const;

const nonEmpty = (value: string | null | undefined) => (value === '' ? null : (value ?? null));

/** The line's text and its tooltip: "Block Builder" / "Playing Block Builder". */
const getActivityText = (activity: APIActivity, i18n: UserProfileI18n) => {
  const name = nonEmpty(activity.name);
  const details = nonEmpty(activity.details);
  const state = nonEmpty(activity.state);
  let text = activity.type === ActivityTypes.STREAMING ? (details ?? name) : name;
  if (activity.status_display_type === StatusDisplayTypes.NAME && name != null) text = name;
  else if (activity.status_display_type === StatusDisplayTypes.STATE && state != null) text = state;
  else if (activity.status_display_type === StatusDisplayTypes.DETAILS && details != null) text = details;
  if (isEmbeddedActivity(activity)) return { text: name, tooltip: name };
  if (activity.type === ActivityTypes.PLAYING && text != null)
    return { text, tooltip: i18n.ACTIVITY_STATUS_PLAYING(text) };
  if (isSpotifyActivity(activity) && state != null) {
    const artists = state.split('; ').join(', ');
    return { text: artists, tooltip: i18n.ACTIVITY_STATUS_LISTENING(artists) };
  }
  if (activity.type === ActivityTypes.LISTENING && text != null)
    return { text, tooltip: i18n.ACTIVITY_STATUS_LISTENING(text) };
  if (activity.type === ActivityTypes.WATCHING && text != null)
    return { text, tooltip: i18n.ACTIVITY_STATUS_WATCHING(text) };
  if (activity.type === ActivityTypes.COMPETING && text != null)
    return { text, tooltip: i18n.ACTIVITY_STATUS_COMPETING(text) };
  if (activity.type === ActivityTypes.STREAMING && text != null)
    return { text, tooltip: i18n.ACTIVITY_STATUS_STREAMING(text) };
  return { text: null, tooltip: null };
};

const getActivityIcon = (activity: APIActivity): IconComponent | null => {
  if (isEmbeddedActivity(activity)) return AppsIcon;
  switch (activity.type) {
    case ActivityTypes.PLAYING:
    case ActivityTypes.COMPETING:
      return GameControllerIcon;
    case ActivityTypes.LISTENING:
      return MusicIcon;
    case ActivityTypes.WATCHING:
    case ActivityTypes.STREAMING:
      return TvIcon;
    default:
      return null;
  }
};

const ActivityIcon = ({ icon: Icon, className }: { icon: IconComponent; className?: string }) => {
  const color = useStatusColor(StatusTypes.ONLINE);
  return <Icon size="custom" color={color} className={clsx(styles.icon, className)} />;
};

ActivityIcon.displayName = 'ActivityStatusIcon';

/** An icon and a line of text that shows the full text in a tooltip when it's cut off. */
const IconText = ({
  icon,
  text,
  ariaLabel,
  hideText = false,
  hideTooltip = false,
}: {
  icon: ReactNode;
  text: string;
  ariaLabel: string;
  hideText?: boolean;
  hideTooltip?: boolean;
}) => {
  const textRef = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(false);
  const content = (
    <Text ref={textRef} variant="body-xs/medium" color="none" className={styles.truncated}>
      {text}
    </Text>
  );
  if (icon == null && hideText) return null;
  if (hideTooltip)
    return (
      <div className={clsx(styles.container, styles.textWithIconContainer, styles.textXs)}>
        {icon}
        {hideText ? <HiddenVisually>{ariaLabel}</HiddenVisually> : content}
      </div>
    );
  return (
    <Tooltip text={text} delay={150} shouldShow={overflowing}>
      <div
        className={clsx(styles.container, styles.textWithIconContainer, styles.textXs)}
        aria-label={ariaLabel}
        onMouseEnter={() => {
          const element = textRef.current;
          setOverflowing((element != null && element.offsetWidth < element.scrollWidth) || hideText);
        }}
        onMouseLeave={() => setOverflowing(false)}
      >
        {icon}
        {!hideText && content}
      </div>
    </Tooltip>
  );
};

IconText.displayName = 'ActivityStatusIconText';

const ActivityLine = ({
  activity,
  hideText,
  hideTooltip,
  hideIcon,
}: {
  activity: APIActivity;
  hideText: boolean;
  hideTooltip: boolean;
  hideIcon: boolean;
}) => {
  const i18n = useUserProfileI18n();
  const { text, tooltip } = getActivityText(activity, i18n);
  const icon = getActivityIcon(activity);
  return (
    <IconText
      icon={icon != null && !hideIcon ? <ActivityIcon icon={icon} /> : undefined}
      text={text ?? ''}
      ariaLabel={tooltip ?? ''}
      hideText={hideText}
      hideTooltip={hideTooltip}
    />
  );
};

ActivityLine.displayName = 'ActivityStatusLine';

const Dot = () => (
  <Text variant="body-xs/normal" className={styles.dot} aria-hidden>
    {'•'}
  </Text>
);

Dot.displayName = 'ActivityStatusDot';

const CustomStatusEmoji = ({ emoji, hideTooltip }: { emoji: APIActivityEmoji; hideTooltip: boolean }) => {
  const resolvers = useMessageResolvers();
  const name = emoji.id != null ? emoji.name : (resolvers.getEmojiName?.({ name: emoji.name }) ?? emoji.name);
  const alt = `:${name}:`;
  const image = (
    <Emoji
      className={styles.emoji}
      emojiId={emoji.id}
      emojiName={emoji.name}
      animated={emoji.animated}
      alt={alt}
      autoplay
    />
  );
  return hideTooltip ? (
    image
  ) : (
    <Tooltip text={alt} delay={150} ariaHidden>
      {image}
    </Tooltip>
  );
};

CustomStatusEmoji.displayName = 'ActivityStatusCustomStatusEmoji';

const CustomStatus = ({ activity }: { activity: APIActivity }) => {
  const text = activity.state?.trim() ?? null;
  const hasText = text != null && text !== '';
  const emoji = activity.emoji != null ? <CustomStatusEmoji emoji={activity.emoji} hideTooltip={hasText} /> : null;
  return (
    <Text variant="body-xs/medium" color="none" className={styles.truncated}>
      {emoji != null && !hasText ? (
        emoji
      ) : (
        <OverflowTooltipText delay={150} className={styles.customStatusContent}>
          {emoji}
          {hasText && <span className={styles.truncated}>{emoji != null ? ` ${text}` : text}</span>}
        </OverflowTooltipText>
      )}
    </Text>
  );
};

CustomStatus.displayName = 'ActivityStatusCustomStatus';

export interface ActivityStatusProps {
  activities: APIActivity[] | null | undefined;
  /** Apps show their activity's text without an icon. */
  isBot?: boolean;
}

/**
 * The one-line status under a name in member lists (the client's `ActivityStatus`, extra-small): the first activity
 * with "+N" for the rest, then the custom status.
 */
export const ActivityStatus = ({ activities, isBot = false }: ActivityStatusProps) => {
  const i18n = useUserProfileI18n();
  const customStatus = useMemo(() => {
    const activity = activities?.find(({ type }) => type === ActivityTypes.CUSTOM_STATUS);
    if (activity == null) return null;
    const state = activity.state?.trim() ?? null;
    return (state == null || state === '') && activity.emoji == null ? null : activity;
  }, [activities]);
  const shown = useMemo(() => {
    const result: APIActivity[] = [];
    for (const activity of activities ?? []) {
      if (activity.type === ActivityTypes.CUSTOM_STATUS || activity.type === ActivityTypes.HANG_STATUS) continue;
      const duplicate = result.some(
        (other) =>
          (activity.application_id != null &&
            other.application_id != null &&
            activity.application_id === other.application_id) ||
          (activity.name != null && other.name != null && activity.name === other.name),
      );
      if (!duplicate) result.push(activity);
    }
    return result;
  }, [activities]);
  const count = shown.length;
  const iconOnly = customStatus?.state != null;
  const first = shown[0];
  const line = (hideTooltip: boolean) =>
    first != null ? (
      <ActivityLine activity={first} hideText={iconOnly} hideTooltip={hideTooltip} hideIcon={isBot} />
    ) : null;
  let activityPart: ReactNode = null;
  if (count > 1 && !isBot)
    activityPart = (
      <Tooltip
        delay={150}
        text={shown
          .map((activity) => getActivityText(activity, i18n).tooltip)
          .filter((text) => text != null)
          .join('\n')}
      >
        <div className={clsx(styles.activityContainer, iconOnly && styles.iconOnly)}>
          {line(true)}
          <Text
            variant="body-xs/medium"
            className={styles.activityCounter}
            color={customStatus?.state != null ? 'status-positive' : 'none'}
          >
            +{count - 1}
          </Text>
        </div>
      </Tooltip>
    );
  else if (count > 0) activityPart = line(false);
  return (
    <div className={clsx(styles.container, styles.textXs)}>
      {activityPart}
      {customStatus != null && count > 0 && <Dot />}
      {customStatus != null && <CustomStatus activity={customStatus} />}
    </div>
  );
};

ActivityStatus.displayName = 'ActivityStatus';
