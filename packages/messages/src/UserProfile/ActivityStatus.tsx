import { useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  HiddenVisually,
  RichTooltip,
  StatusTypes,
  Text,
  tokens,
  Tooltip,
  useStatusColor,
} from '@discord-mana/components';
import {
  AppsIcon,
  GameControllerIcon,
  MusicIcon,
  PhoneCallIcon,
  QuestsIcon,
  StageIcon,
  TvIcon,
  VoiceNormalIcon,
} from '@discord-mana/icons';
import { Emoji } from '../Emoji/Emoji';
import { createResolver, useMessageResolvers, type APIResolvedChannel } from '../MessageComponents/resolvers';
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
  tooltipText,
  ariaLabel,
  textSize = 'xs',
  canTruncate = true,
  hideText = false,
  hideTooltip = false,
}: {
  icon: ReactNode;
  text: string;
  /** Shown on hover instead of the text, which then shows only when it's cut off. */
  tooltipText?: string;
  ariaLabel: string;
  textSize?: ActivityStatusTextSize;
  canTruncate?: boolean;
  hideText?: boolean;
  hideTooltip?: boolean;
}) => {
  const textRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const className = clsx(
    styles.container,
    styles.textWithIconContainer,
    textSize === 'sm' ? styles.textSm : styles.textXs,
  );
  const textProps = {
    variant: `body-${textSize}/medium`,
    color: 'none',
    className: canTruncate ? styles.truncated : undefined,
  } as const;
  const showsWhenTruncated = tooltipText == null && canTruncate;
  if (icon == null && hideText) return null;
  if (hideTooltip || !(tooltipText != null || showsWhenTruncated || hideText))
    return (
      <div className={className}>
        {icon}
        {hideText ? <HiddenVisually>{ariaLabel}</HiddenVisually> : <Text {...textProps}>{text}</Text>}
      </div>
    );
  return (
    <RichTooltip body={tooltipText ?? text} asset={icon} assetSize={16} delay={150} shouldShow={shown}>
      <div
        className={className}
        aria-label={ariaLabel}
        onMouseEnter={() => {
          const element = textRef.current;
          setShown(
            showsWhenTruncated ? (element != null && element.offsetWidth < element.scrollWidth) || hideText : true,
          );
        }}
        onMouseLeave={() => setShown(false)}
      >
        {icon}
        {!hideText && (
          <Text ref={textRef} {...textProps}>
            {text}
          </Text>
        )}
      </div>
    </RichTooltip>
  );
};

IconText.displayName = 'ActivityStatusIconText';

const ActivityLine = ({
  activity,
  textSize,
  hideText,
  hideTooltip,
  hideIcon,
  canTruncate,
}: {
  activity: APIActivity;
  textSize: ActivityStatusTextSize;
  hideText: boolean;
  hideTooltip: boolean;
  hideIcon: boolean;
  canTruncate?: boolean;
}) => {
  const i18n = useUserProfileI18n();
  const { text, tooltip } = getActivityText(activity, i18n);
  const icon = getActivityIcon(activity);
  return (
    <IconText
      icon={icon != null && !hideIcon ? <ActivityIcon icon={icon} /> : undefined}
      text={text ?? ''}
      ariaLabel={tooltip ?? ''}
      textSize={textSize}
      canTruncate={canTruncate}
      hideText={hideText}
      hideTooltip={hideTooltip}
    />
  );
};

ActivityLine.displayName = 'ActivityStatusLine';

/** A screen share: the game being streamed, or "Sharing their screen". */
const StreamLine = ({
  stream,
  game,
  textSize,
  hideText,
  hideTooltip,
  hideIcon,
  canTruncate,
  showChannelName = false,
}: {
  stream: ApplicationStream;
  game: APIActivity | null | undefined;
  textSize: ActivityStatusTextSize;
  hideText: boolean;
  hideTooltip: boolean;
  hideIcon: boolean;
  canTruncate?: boolean;
  showChannelName?: boolean;
}) => {
  const i18n = useUserProfileI18n();
  const resolvers = useMessageResolvers();
  const channelName = createResolver(resolvers, null).channel(stream.channelId)?.name ?? null;
  const name = game?.name === '' ? null : game?.name;
  const text = name ?? i18n.ACTIVITY_STATUS_SHARING_SCREEN;
  const label = channelName != null ? `${text} (${channelName})` : text;
  return (
    <IconText
      icon={hideIcon ? undefined : <ActivityIcon icon={TvIcon} />}
      text={showChannelName ? label : text}
      tooltipText={
        hideTooltip ? undefined : hideText ? label : showChannelName ? undefined : (channelName ?? undefined)
      }
      ariaLabel={label}
      textSize={textSize}
      canTruncate={canTruncate}
      hideText={hideText}
      hideTooltip={hideTooltip}
    />
  );
};

StreamLine.displayName = 'ActivityStatusStreamLine';

const getVoiceChannelIcon = (channel: APIResolvedChannel): IconComponent => {
  if (channel.type === 1 || channel.type === 3) return PhoneCallIcon;
  if (channel.type === 13) return StageIcon;
  return VoiceNormalIcon;
};

/** In a voice channel, a stage or a call. */
const VoiceLine = ({
  channel,
  textSize,
  hideText,
  hideTooltip,
  isStreaming,
  canTruncate,
  showChannelName = false,
}: {
  channel: APIResolvedChannel;
  textSize: ActivityStatusTextSize;
  hideText: boolean;
  hideTooltip: boolean;
  isStreaming: boolean;
  canTruncate?: boolean;
  showChannelName?: boolean;
}) => {
  const i18n = useUserProfileI18n();
  const isPrivate = channel.type === 1 || channel.type === 3;
  const channelName = isPrivate ? null : (channel.name ?? null);
  const text = isStreaming
    ? i18n.ACTIVITY_STATUS_SHARING_SCREEN
    : isPrivate
      ? i18n.ACTIVITY_STATUS_IN_CALL
      : channel.type === 13
        ? i18n.ACTIVITY_STATUS_IN_STAGE
        : i18n.ACTIVITY_STATUS_IN_VOICE;
  const label = channelName != null ? `${text} (${channelName})` : text;
  return (
    <IconText
      icon={isStreaming ? <ActivityIcon icon={TvIcon} /> : <ActivityIcon icon={getVoiceChannelIcon(channel)} />}
      text={showChannelName ? label : text}
      tooltipText={
        hideTooltip
          ? undefined
          : hideText
            ? label
            : isPrivate || showChannelName
              ? undefined
              : (channelName ?? undefined)
      }
      ariaLabel={label}
      textSize={textSize}
      canTruncate={canTruncate}
      hideText={hideText}
      hideTooltip={hideTooltip}
    />
  );
};

VoiceLine.displayName = 'ActivityStatusVoiceLine';

const Dot = ({ textSize }: { textSize: ActivityStatusTextSize }) => (
  <Text variant={`body-${textSize}/normal`} className={styles.dot} aria-hidden>
    {'•'}
  </Text>
);

Dot.displayName = 'ActivityStatusDot';

const CustomStatusEmoji = ({
  emoji,
  hideTooltip,
  animate,
}: {
  emoji: APIActivityEmoji;
  hideTooltip: boolean;
  animate?: boolean;
}) => {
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
      shouldAnimate={animate}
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

const CustomStatus = ({
  activity,
  textSize,
  animateEmoji,
  hideEmoji,
  hideTooltip,
}: {
  activity: APIActivity;
  textSize: ActivityStatusTextSize;
  animateEmoji?: boolean;
  hideEmoji: boolean;
  hideTooltip: boolean;
}) => {
  const text = activity.state?.trim() ?? null;
  const hasText = text != null && text !== '';
  const emoji =
    activity.emoji != null && !hideEmoji ? (
      <CustomStatusEmoji emoji={activity.emoji} hideTooltip={hideTooltip || hasText} animate={animateEmoji} />
    ) : null;
  const content = (
    <>
      {emoji}
      {hasText && <span className={styles.truncated}>{emoji != null ? ` ${text}` : text}</span>}
    </>
  );
  return (
    <Text
      variant={`body-${textSize}/medium`}
      color="none"
      className={clsx(styles.truncated, hideTooltip && styles.customStatusFill)}
    >
      {emoji != null && !hasText && !hideTooltip ? (
        emoji
      ) : hideTooltip ? (
        <span className={styles.customStatusContent}>{content}</span>
      ) : (
        <OverflowTooltipText delay={150} className={styles.customStatusContent}>
          {content}
        </OverflowTooltipText>
      )}
    </Text>
  );
};

CustomStatus.displayName = 'ActivityStatusCustomStatus';

export type ActivityStatusTextSize = 'xs' | 'sm';

/** A screen share (Go Live) of the user, as the client's stream store has it. */
export interface ApplicationStream {
  channelId: string;
  guildId?: string | null;
  ownerId?: string;
  /** `false` hides the stream from the status line. */
  discoverable?: boolean;
}

export interface ActivityStatusProps {
  activities: APIActivity[] | null | undefined;
  /** The user; apps (`bot`) show their activity's text without an icon. */
  user?: { id: string; bot?: boolean } | null;
  /** Apps show their activity's text without an icon. */
  isBot?: boolean;
  /** The user's screen share, which shows first. */
  applicationStream?: ApplicationStream | null;
  /** The voice channel, stage or call the user is in ("In voice"). */
  voiceChannel?: APIResolvedChannel | null;
  textSize?: ActivityStatusTextSize;
  /** Plays an animated custom status emoji (the member list does while the row is hovered). */
  animateEmoji?: boolean;
  hideEmoji?: boolean;
  hideTooltip?: boolean;
  /** Adds the quests icon. */
  hasQuest?: boolean;
}

const QuestIcon = () => (
  <QuestsIcon
    className={styles.questsIcon}
    size="custom"
    height={14}
    width={14}
    color={tokens.unsafe_rawColors.BRAND_345.css}
  />
);

QuestIcon.displayName = 'ActivityStatusQuestIcon';

/**
 * The one-line status under a name in member lists (the client's `ActivityStatus`): a screen share, the first
 * activity or the voice channel with "+N" for the rest, then the custom status.
 */
export const ActivityStatus = ({
  activities,
  user,
  isBot: isBotProp = false,
  applicationStream,
  voiceChannel,
  textSize = 'xs',
  animateEmoji,
  hideEmoji = false,
  hideTooltip = false,
  hasQuest = false,
}: ActivityStatusProps) => {
  const stream = applicationStream?.discoverable !== false ? (applicationStream ?? null) : null;
  const streamGame = useMemo(
    () =>
      stream != null
        ? (activities?.find((activity) => activity.type === ActivityTypes.PLAYING && !isEmbeddedActivity(activity)) ??
          null)
        : null,
    [stream, activities],
  );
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
      if (streamGame != null && activity.name === streamGame.name) continue;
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
  }, [activities, streamGame]);
  const streamActivity = streamGame != null ? activities?.find((activity) => activity.name === streamGame.name) : null;
  const isBot = isBotProp || user?.bot === true;
  const hasStream = stream != null;
  const showVoice = !hasStream && voiceChannel != null;
  const count = shown.length + (hasStream || showVoice ? 1 : 0);
  const iconOnly = customStatus?.state != null && textSize === 'xs';
  const first = shown[0];
  const line = (forceHideTooltip: boolean) => {
    const hide = forceHideTooltip || hideTooltip;
    if (stream != null)
      return (
        <StreamLine
          stream={stream}
          game={streamActivity}
          textSize={textSize}
          hideText={iconOnly}
          hideIcon={isBot}
          hideTooltip={hide}
        />
      );
    if (first != null)
      return (
        <ActivityLine activity={first} textSize={textSize} hideText={iconOnly} hideTooltip={hide} hideIcon={isBot} />
      );
    if (showVoice)
      return (
        <VoiceLine
          channel={voiceChannel}
          textSize={textSize}
          hideText={iconOnly}
          hideTooltip={hide}
          isStreaming={false}
        />
      );
    return null;
  };
  const counter = (
    <Text
      variant={`body-${textSize}/medium`}
      className={styles.activityCounter}
      color={customStatus?.state != null ? 'status-positive' : 'none'}
    >
      +{count - 1}
    </Text>
  );
  let activityPart: ReactNode = null;
  if (count > 1 && !isBot) {
    if (hideTooltip)
      activityPart = (
        <div className={clsx(styles.activityContainer, iconOnly && styles.iconOnly)}>
          {line(false)}
          {counter}
        </div>
      );
    else {
      const listProps = { textSize: 'sm', hideTooltip: true, hideText: false, canTruncate: false } as const;
      const lines = (
        <>
          {stream != null && (
            <StreamLine
              stream={stream}
              game={activities?.find((activity) => activity.type === ActivityTypes.PLAYING)}
              hideIcon={false}
              showChannelName
              {...listProps}
            />
          )}
          {shown.map((activity, index) => (
            <ActivityLine key={`activity-${index}`} activity={activity} hideIcon={false} {...listProps} />
          ))}
          {showVoice && <VoiceLine channel={voiceChannel} isStreaming={false} showChannelName {...listProps} />}
        </>
      );
      activityPart = (
        <Tooltip delay={150} __unsupportedReactNodeAsText={lines}>
          <div className={clsx(styles.activityContainer, iconOnly && styles.iconOnly)}>
            {line(true)}
            {counter}
          </div>
        </Tooltip>
      );
    }
  } else if (count > 0) activityPart = line(false);
  return (
    <div className={clsx(styles.container, textSize === 'sm' ? styles.textSm : styles.textXs)}>
      {activityPart}
      {customStatus != null && count > 0 && <Dot textSize={textSize} />}
      {customStatus != null && (
        <CustomStatus
          activity={customStatus}
          textSize={textSize}
          animateEmoji={animateEmoji}
          hideEmoji={hideEmoji}
          hideTooltip={hideTooltip}
        />
      )}
      {hasQuest && <QuestIcon />}
    </div>
  );
};

ActivityStatus.displayName = 'ActivityStatus';
