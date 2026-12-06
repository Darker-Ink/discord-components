import { Fragment, useEffect, useId, useRef, useState, type MouseEvent, type ReactNode, type Ref } from 'react';
import clsx from 'clsx';
import {
  Anchor,
  Button,
  Clickable,
  ClickableContainer,
  Heading,
  HiddenVisually,
  IconButton,
  Mask,
  MaskIDs,
  Menu,
  MenuGroup,
  MenuItem,
  Popout,
  Text,
  Tooltip,
} from '@discord-mana/components';
import {
  AppsIcon,
  GameControllerIcon,
  GroupIcon,
  HourglassIcon,
  MoreHorizontalIcon,
  MusicIcon,
  TopicsIcon,
  TvIcon,
  UnknownGameIcon,
  UserPlayIcon,
  type IconProps,
} from '@discord-mana/icons';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import {
  formatDurationA11y,
  formatElapsed,
  formatPlaybackTime,
  getActivityEpisode,
  getActivityHeading,
  getActivityPartyText,
  getActivityStreamURL,
  hasActivityFlag,
  hasActivityProgress,
  isEmbeddedActivity,
  isSpotifyActivity,
  useNow,
} from './activities';
import { getUserDisplayName } from './profile';
import { useProfileAssets } from './resolvers';
import { UserProfileThemeTypes, useUserProfileThemeContext } from './theme';
import { ActivityFlags, ActivityTypes, type APIActivity, type APIActivityButton, type APIProfileUser } from './types';
import { useUserProfileActions, type SpotifyButton } from './UserProfileActions';
import { UserProfileThemeContainer } from './UserProfileThemeContainer';
import { useUserProfileI18n } from './userProfileI18n';
import badgeStyles from './ActivityBadges.module.css';
import styles from './ActivityCard.module.css';
import imageStyles from './ActivityImage.module.css';
import linkStyles from './ActivityLink.module.css';
import timeBarStyles from './ActivityTimeBar.module.css';
import timestampStyles from './ActivityTimestamp.module.css';
import contentImageStyles from './ContentImage.module.css';
import overflowStyles from './OverflowTooltipText.module.css';

const useIsModal = () => useUserProfileThemeContext().themeType === UserProfileThemeTypes.MODAL_V2;

/** One line of text that shows its full text in a tooltip when it's cut off. */
const OverflowTooltipText = ({ children }: { children: ReactNode }) => (
  <>
    <Tooltip text={typeof children === 'string' ? children : null} position="top" delay={500} overflowOnly ariaHidden>
      <div className={overflowStyles.overflow}>{children}</div>
    </Tooltip>
    {/* The client's overflow tooltip leaves this empty anchor next to the text. */}
    <span style={{ display: 'none' }} />
  </>
);

OverflowTooltipText.displayName = 'OverflowTooltipText';

/** Opens `href` in a new tab; the text it wraps stays as is without one. */
const ActivityLink = ({ href, children }: { href: string | null | undefined; children: ReactNode }) =>
  href == null ? (
    children
  ) : (
    <Anchor
      className={linkStyles.link}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event: MouseEvent) => event.stopPropagation()}
    >
      {children}
    </Anchor>
  );

ActivityLink.displayName = 'ActivityLink';

interface ActivityTextProps {
  text: ReactNode;
  heading?: boolean;
  variant: 'heading-xs/semibold' | 'body-xs/normal';
  id?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

/** A line of an activity card: cut off with a tooltip in popouts, wrapped in the modal. */
const ActivityText = ({ text, heading = false, variant, id, onClick }: ActivityTextProps) => {
  const isModal = useIsModal();
  const trimmed = typeof text === 'string' ? text.trim() : text;
  if (trimmed == null || trimmed === '') return null;
  const Component = heading ? Heading : Text;
  const content = (
    <Component variant={variant} color="text-default" id={id}>
      {isModal ? trimmed : <OverflowTooltipText>{trimmed}</OverflowTooltipText>}
    </Component>
  );
  if (onClick == null) return content;
  return (
    <Clickable
      className={styles.clickableText}
      onClick={(event) => {
        event.stopPropagation();
        onClick(event);
      }}
    >
      {content}
    </Clickable>
  );
};

ActivityText.displayName = 'ActivityText';

interface ContentImageProps {
  src: string | null | undefined;
  alt?: string | null;
  size: number;
  className?: string;
}

/** An activity image (width-constrained), or an unknown game icon when there's none or it fails to load. */
const ContentImage = ({ src, alt, size, className }: ContentImageProps) => {
  const i18n = useUserProfileI18n();
  const { theme } = useUserProfileThemeContext();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc != null && failedSrc === src;
  if (src == null || failed)
    return (
      <UnknownGameIcon
        size="custom"
        width="100%"
        height="100%"
        color={theme === 'light' ? 'var(--black)' : 'var(--white)'}
        style={{ maxWidth: `${size}px` }}
        className={clsx(contentImageStyles.contentImage, className)}
      />
    );
  return (
    <Tooltip text={alt ?? null} shouldShow={false}>
      <img
        style={{ maxWidth: `${size}px`, minHeight: `${size}px` }}
        className={clsx(contentImageStyles.contentImage, className)}
        src={src}
        alt={alt ?? i18n.APP_ICON}
        onError={() => setFailedSrc(src)}
      />
    </Tooltip>
  );
};

ContentImage.displayName = 'ContentImage';

export interface ActivityImage {
  src: string | null | undefined;
  /** The image's tooltip (`large_text`/`small_text`). */
  text?: string | null;
  alt?: string | null;
  /** Opens when clicked (`large_url`/`small_url`). */
  url?: string | null;
}

const IMAGE_SIZES = {
  60: { smallSize: 24, mask: MaskIDs.CONTENT_IMAGE_60 },
  100: { smallSize: 32, mask: MaskIDs.CONTENT_IMAGE_100 },
} as const;

const ActivityImageView = ({
  image,
  smallImage,
  size,
  className,
  onClick,
}: {
  image: ActivityImage | undefined;
  smallImage?: ActivityImage;
  size: 60 | 100;
  className?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}) => {
  const i18n = useUserProfileI18n();
  const { smallSize, mask } = IMAGE_SIZES[size];
  const imageClassName = clsx(imageStyles.contentImage, imageStyles.aspectRatio);
  if (image == null) return <ContentImage src={null} size={size} className={clsx(imageClassName, className)} />;
  const img = (
    <ContentImage
      src={image.src}
      alt={image.alt ?? image.text ?? i18n.APP_ICON}
      size={size}
      className={imageClassName}
    />
  );
  const framed = (
    <ActivityLink href={image.url}>
      <Tooltip text={image.text ?? null}>
        {smallImage != null ? (
          <Mask className={imageStyles.imageContainer} mask={mask} width={size} height={size}>
            {img}
          </Mask>
        ) : (
          <div className={imageStyles.imageContainer}>{img}</div>
        )}
      </Tooltip>
    </ActivityLink>
  );
  return (
    <div className={clsx(imageStyles.imagePosition, className)}>
      {onClick == null ? (
        framed
      ) : (
        <Clickable onClick={onClick} className={imageStyles.clickable}>
          {framed}
        </Clickable>
      )}
      {smallImage != null && (
        <div className={imageStyles.smallImagePosition}>
          <ActivityLink href={smallImage.url}>
            <Tooltip text={smallImage.text ?? null}>
              <div className={imageStyles.smallImageContainer}>
                <ContentImage
                  src={smallImage.src}
                  alt={smallImage.alt ?? smallImage.text}
                  size={smallSize}
                  className={imageStyles.contentImage}
                />
              </div>
            </Tooltip>
          </ActivityLink>
        </div>
      )}
    </div>
  );
};

ActivityImageView.displayName = 'ActivityImage';

/** The large and small image of an activity, with the app's icon when it has no large image. */
const useActivityImages = (activity: APIActivity) => {
  const assets = useProfileAssets();
  const resolvers = useMessageResolvers();
  const i18n = useUserProfileI18n();
  const { assets: activityAssets, application_id: applicationId } = activity;
  const resolve = (
    asset: string | null | undefined,
    text: string | null | undefined,
    url: string | null | undefined,
  ) =>
    asset != null && asset !== ''
      ? { src: assets.activityAssetURL({ applicationId, asset, size: [160, 160] }), text: text?.trim(), url }
      : undefined;
  const large = resolve(activityAssets?.large_image, activityAssets?.large_text, activityAssets?.large_url);
  const small = resolve(activityAssets?.small_image, activityAssets?.small_text, activityAssets?.small_url);
  if (large != null) return { largeImage: large, smallImage: small };
  const iconSrc = applicationId != null ? resolvers.getApplicationIconURL?.(applicationId) : null;
  if (iconSrc != null)
    return { largeImage: { src: iconSrc, alt: i18n.APP_ICON_FOR(activity.name) }, smallImage: small };
  return { largeImage: small, smallImage: undefined };
};

const ActivityHeader = ({
  activity,
  textId,
  contextMenu,
}: {
  activity: APIActivity;
  textId: string;
  contextMenu: ReactNode;
}) => {
  const i18n = useUserProfileI18n();
  const resolvers = useMessageResolvers();
  const { text, platform, platformLabel } = getActivityHeading(activity, i18n);
  const platformIcon = platform != null ? resolvers.getActivityPlatformIconURL?.(platform) : null;
  if (text == null || text === '')
    return <div className={clsx(styles.headerContextMenu, styles.absolute)}>{contextMenu}</div>;
  return (
    <div className={styles.header}>
      <Text className={styles.headerText} variant="body-xs/medium" color="text-strong" id={textId}>
        <OverflowTooltipText>{text}</OverflowTooltipText>
        {platformIcon != null && (
          <div
            role="image"
            aria-label={platformLabel}
            aria-hidden={platformLabel == null}
            className={styles.platformIcon}
            style={{ maskImage: `url(${platformIcon})`, WebkitMaskImage: `url(${platformIcon})` }}
          />
        )}
      </Text>
      <div className={styles.headerContextMenu}>{contextMenu}</div>
    </div>
  );
};

ActivityHeader.displayName = 'ActivityHeader';

const ActivityBadge = ({
  icon: Icon,
  iconColor = 'var(--text-subtle)',
  textColor = 'text-subtle',
  children,
  className,
}: {
  icon: (props: IconProps<'color'>) => ReactNode;
  iconColor?: string;
  textColor?: 'text-subtle' | 'text-feedback-positive';
  children: ReactNode;
  className?: string;
}) => (
  <div className={badgeStyles.badgeContainer}>
    <Icon size="xxs" color={iconColor} />
    {typeof children === 'string' ? (
      <Text variant="body-xs/normal" color={textColor} className={clsx(badgeStyles.badgeLabel, className)}>
        {children}
      </Text>
    ) : (
      children
    )}
  </div>
);

ActivityBadge.displayName = 'ActivityBadge';

/** How long an activity has been going (or, counting down, how long is left). */
const ElapsedBadge = ({ activity }: { activity: APIActivity }) => {
  const i18n = useUserProfileI18n();
  const now = useNow(1000);
  const start = activity.timestamps?.start ?? activity.created_at;
  if (start == null || hasActivityProgress(activity)) return null;
  const end = activity.timestamps?.end;
  const isCountDown = (activity.timestamps as { isCountDown?: boolean } | null | undefined)?.isCountDown ?? false;
  const countingDown = isCountDown && end != null && end > now;
  const seconds = (countingDown ? end - now : (end == null || isCountDown ? now : Math.min(end, now)) - start) / 1000;
  const Icon = countingDown
    ? HourglassIcon
    : isEmbeddedActivity(activity)
      ? AppsIcon
      : activity.type === ActivityTypes.LISTENING
        ? MusicIcon
        : activity.type === ActivityTypes.WATCHING
          ? TvIcon
          : GameControllerIcon;
  return (
    <ActivityBadge icon={Icon} iconColor="var(--text-feedback-positive)">
      <Text className={timestampStyles.fontCode} variant="body-xs/normal" tabularNumbers color="text-feedback-positive">
        <HiddenVisually tag="span" role="timer">
          {formatDurationA11y(seconds, i18n)}
        </HiddenVisually>
        <span aria-hidden="true">{formatElapsed(seconds)}</span>
      </Text>
    </ActivityBadge>
  );
};

ElapsedBadge.displayName = 'ActivityElapsedBadge';

/** The party, elapsed time and episode under an activity's text. */
const ActivityBadges = ({ activity, className }: { activity: APIActivity; className?: string }) => {
  const i18n = useUserProfileI18n();
  const { type } = activity;
  if (
    type !== ActivityTypes.PLAYING &&
    type !== ActivityTypes.LISTENING &&
    type !== ActivityTypes.WATCHING &&
    type !== ActivityTypes.COMPETING
  )
    return null;
  const party = type === ActivityTypes.PLAYING && !isEmbeddedActivity(activity) && activity.party != null;
  const partyText = party ? getActivityPartyText(activity, i18n) : null;
  const episode = type === ActivityTypes.WATCHING ? getActivityEpisode(activity.assets?.large_text, i18n) : null;
  return (
    <div className={clsx(badgeStyles.badgesContainer, className)}>
      {partyText != null && <ActivityBadge icon={GroupIcon}>{partyText}</ActivityBadge>}
      <ElapsedBadge activity={activity} />
      {episode != null && <ActivityBadge icon={TopicsIcon}>{episode}</ActivityBadge>}
    </div>
  );
};

ActivityBadges.displayName = 'ActivityBadges';

/** Listening and watching progress: elapsed time, a bar and the duration. */
const ActivityTimeBar = ({ start, end }: { start: number; end: number }) => {
  const i18n = useUserProfileI18n();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const duration = (end - start) / 1000;
  const elapsed = Math.max(Math.min((now - start) / 1000, duration), 0);
  const percentage = Math.max(Math.min(elapsed / duration, 1), 0);
  const announced = Math.floor(elapsed / 10) * 10;
  return (
    <div className={timeBarStyles.container}>
      <Text variant="body-xs/normal" color="text-default" className={timeBarStyles.text} aria-hidden>
        {formatPlaybackTime(elapsed)}
      </Text>
      <div
        role="progressbar"
        className={timeBarStyles.bar}
        aria-label={i18n.PLAYBACK_PROGRESS}
        aria-valuenow={duration > 0 ? Math.round((announced / duration) * 100) : 0}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={i18n.PLAYBACK_PROGRESS_VALUE(
          formatDurationA11y(announced, i18n),
          formatDurationA11y(duration, i18n),
        )}
      >
        <div className={timeBarStyles.progress} style={{ width: `${100 * percentage}%` }} />
      </div>
      <Text variant="body-xs/normal" color="text-default" className={timeBarStyles.text} aria-hidden>
        {formatPlaybackTime(duration)}
      </Text>
    </div>
  );
};

ActivityTimeBar.displayName = 'ActivityTimeBar';

interface CardProps {
  user: APIProfileUser;
  activity: APIActivity;
  isCurrentUser: boolean;
  className?: string;
  /** Opens the full profile at the Activity tab (popout cards and their View All Activity item). */
  onViewAllActivity?: () => void;
}

const ActivityContextMenu = ({ user, activity, onViewAllActivity }: CardProps) => {
  const i18n = useUserProfileI18n();
  const actions = useUserProfileActions();
  const { themeType } = useUserProfileThemeContext();
  const ref = useRef<HTMLElement>(null);
  const items = [
    themeType === UserProfileThemeTypes.POPOUT && onViewAllActivity != null && (
      <MenuItem key="view-all" id="user-profile" label={i18n.VIEW_ALL_ACTIVITY} action={onViewAllActivity} />
    ),
    activity.type === ActivityTypes.PLAYING && actions.onReportActivityIssue != null && (
      <MenuItem
        key="report-issue"
        id="game-detection-report-issue"
        label={i18n.REPORT_ISSUE}
        action={() => actions.onReportActivityIssue?.(activity, user)}
      />
    ),
  ].filter(Boolean);
  if (items.length === 0 || user.bot === true) return null;
  return (
    <Popout
      targetElementRef={ref}
      align="top"
      position="right"
      renderPopout={({ closePopout }) => (
        <div onClick={(event) => event.stopPropagation()}>
          <Menu
            navId="content-inventory-context"
            aria-label={i18n.ACTIVITY_ACTION_MENU}
            onClose={closePopout}
            onSelect={undefined}
          >
            <MenuGroup>{items}</MenuGroup>
          </Menu>
        </div>
      )}
    >
      {(props) => (
        <Tooltip targetElementRef={ref} text={i18n.MORE} ariaHidden>
          <Clickable
            innerRef={ref as Ref<HTMLElement>}
            aria-expanded={props['aria-expanded']}
            aria-controls={props['aria-controls']}
            aria-label={i18n.MORE}
            onClick={(event) => {
              event.stopPropagation();
              props.onClick?.(event as never);
            }}
            onContextMenu={(event) => {
              event.preventDefault();
              props.onClick?.(event as never);
            }}
            className={styles.contextMenu}
          >
            <MoreHorizontalIcon color="var(--interactive-text-default)" size="xs" />
          </Clickable>
        </Tooltip>
      )}
    </Popout>
  );
};

ActivityContextMenu.displayName = 'ActivityContextMenu';

/** The card's frame: in popouts the whole card opens the Activity tab. */
const CardFrame = ({
  className,
  labelledBy,
  onViewAllActivity,
  children,
}: {
  className?: string;
  labelledBy: string;
  onViewAllActivity?: () => void;
  children: ReactNode;
}) => {
  const i18n = useUserProfileI18n();
  const isModal = useIsModal();
  const overlay = (
    <UserProfileThemeContainer.Overlay className={clsx(styles.card, styles.card, className)}>
      {children}
    </UserProfileThemeContainer.Overlay>
  );
  if (isModal || onViewAllActivity == null) return <article aria-labelledby={labelledBy}>{overlay}</article>;
  return (
    <article aria-labelledby={labelledBy}>
      <ClickableContainer
        className={styles.clickableContainer}
        aria-label={i18n.VIEW_ALL_ACTIVITY}
        onClick={onViewAllActivity}
      >
        {overlay}
      </ClickableContainer>
    </article>
  );
};

CardFrame.displayName = 'ActivityCardFrame';

const buttonLabel = (button: APIActivityButton) => (typeof button === 'string' ? button : button.label);

const openURL = (url: string) => window.open(url, '_blank', 'noopener,noreferrer');

/** Rich presence buttons, or Watch for a Twitch or YouTube stream. */
const ActivityButtons = ({ user, activity, isCurrentUser }: CardProps) => {
  const i18n = useUserProfileI18n();
  const actions = useUserProfileActions();
  const isModal = useIsModal();
  if (isCurrentUser) return null;
  const buttons = activity.buttons ?? [];
  let content: ReactNode = null;
  if (buttons.length > 0) {
    content = (
      <div className={styles.customButtons}>
        {buttons.map((button, index) => (
          <Button
            key={index}
            variant="secondary"
            size="sm"
            text={buttonLabel(button)}
            fullWidth={!isModal || undefined}
            onClick={(event) => {
              event.stopPropagation();
              if (actions.onActivityButtonClick != null) actions.onActivityButtonClick(activity, index, user);
              else if (typeof button !== 'string' && button.url != null) openURL(button.url);
            }}
          />
        ))}
      </div>
    );
  } else {
    const streamURL = getActivityStreamURL(activity);
    if (streamURL != null)
      content = (
        <Button
          variant="secondary"
          size="sm"
          text={i18n.WATCH}
          fullWidth={!isModal || undefined}
          onClick={(event) => {
            event.stopPropagation();
            if (actions.onWatchStream != null) actions.onWatchStream(activity, user);
            else openURL(streamURL);
          }}
        />
      );
  }
  return content == null ? null : <div className={styles.actions}>{content}</div>;
};

ActivityButtons.displayName = 'ActivityButtons';

const ActivityCard = ({ user, activity, isCurrentUser, className, onViewAllActivity }: CardProps) => {
  const isModal = useIsModal();
  const headerId = useId();
  const titleId = useId();
  const i18n = useUserProfileI18n();
  const { largeImage, smallImage } = useActivityImages(activity);
  const hasHeader = getActivityHeading(activity, i18n).text != null;
  const { type } = activity;
  const isPlaying = type === ActivityTypes.PLAYING;
  const title = (
    <ActivityText
      heading
      variant="heading-xs/semibold"
      id={titleId}
      text={isPlaying || activity.details == null ? activity.name : activity.details}
    />
  );
  const second =
    type === ActivityTypes.HANG_STATUS ? null : isPlaying ? (
      <ActivityLink href={activity.details_url}>
        <ActivityText variant="body-xs/normal" text={activity.details} />
      </ActivityLink>
    ) : (
      <ActivityLink href={activity.state_url}>
        <ActivityText variant="body-xs/normal" text={activity.state} />
      </ActivityLink>
    );
  let third: ReactNode = null;
  if (isPlaying) {
    const size = activity.party?.size;
    if (isEmbeddedActivity(activity) && size != null && size.length >= 2)
      third = (
        <div className={styles.gameState}>
          <ActivityLink href={activity.state_url}>
            <ActivityText variant="body-xs/normal" text={activity.state} />
          </ActivityLink>
          <ActivityText
            variant="body-xs/normal"
            text={getActivityPartyText({ party: activity.party } as APIActivity, i18n)}
          />
        </div>
      );
    else if (activity.party == null)
      third = (
        <ActivityLink href={activity.state_url}>
          <ActivityText variant="body-xs/normal" text={activity.state} />
        </ActivityLink>
      );
  } else if (type !== ActivityTypes.WATCHING && activity.assets?.large_text != null) {
    third = (
      <ActivityLink href={activity.assets.large_url}>
        <ActivityText variant="body-xs/normal" text={activity.assets.large_text} />
      </ActivityLink>
    );
  }
  const cardProps = { user, activity, isCurrentUser, onViewAllActivity };
  const buttons = <ActivityButtons {...cardProps} />;
  return (
    <CardFrame
      className={className}
      labelledBy={hasHeader ? `${headerId} ${titleId}` : titleId}
      onViewAllActivity={onViewAllActivity}
    >
      <ActivityHeader activity={activity} textId={headerId} contextMenu={<ActivityContextMenu {...cardProps} />} />
      <div className={styles.body}>
        <div className={styles.content}>
          {user.bot !== true && (
            <ActivityImageView
              image={largeImage}
              smallImage={smallImage}
              size={isModal ? 100 : 60}
              className={styles.image}
            />
          )}
          <div className={styles.details}>
            <div>
              {title}
              {second}
              {third}
            </div>
            {user.bot !== true && <ActivityBadges activity={activity} className={styles.badges} />}
            {hasActivityProgress(activity) && (
              <ActivityTimeBar start={activity.timestamps!.start!} end={activity.timestamps!.end!} />
            )}
            {isModal && buttons}
          </div>
        </div>
      </div>
      {!isModal && buttons}
    </CardFrame>
  );
};

ActivityCard.displayName = 'ActivityCard';

const SpotifyLogo = ({ width = 16, height = 16 }: { width?: number; height?: number }) => (
  <svg aria-hidden="true" width={width} height={height} viewBox="0 0 16 16">
    <g fill="none" fillRule="evenodd">
      <path
        fill="currentColor"
        d="M12.7609503,7.08043507 C10.1796226,5.54647845 5.92178025,5.40543597 3.45759439,6.15380317 C3.06179846,6.27398591 2.64333918,6.05046133 2.5234242,5.65450895 C2.40350922,5.25826952 2.62670026,4.83983073 3.02268744,4.71945662 C5.85139953,3.86028398 10.5538071,4.02620506 13.52548,5.79134121 C13.8813999,6.00280925 13.9981592,6.46277616 13.7872083,6.81834866 C13.5760661,7.17449528 13.1160095,7.2919031 12.7609503,7.08043507 Z M12.7456938,9.37785148 C12.5639139,9.67256952 12.1782795,9.76502256 11.883727,9.58404861 C9.72377106,8.25738585 6.4301382,7.87299604 3.87475822,8.64810544 C3.54335063,8.74813503 3.19341953,8.56150265 3.09273996,8.2309159 C2.99292418,7.89984962 3.17979084,7.55075308 3.51062257,7.45005215 C6.42975429,6.56484307 10.0587298,6.99354129 12.5395359,8.51700243 C12.8340884,8.69826409 12.9268019,9.08380478 12.7456938,9.37785148 Z M11.7108365,11.5428368 C11.566471,11.780912 11.2582675,11.8554793 11.0223905,11.7103962 C9.13604653,10.5509855 6.76173752,10.28918 3.96555508,10.9314428 C3.69610478,10.9935661 3.42751778,10.823788 3.36603055,10.5528184 C3.30435146,10.2819451 3.47260203,10.0118436 3.74262788,9.95000969 C6.80260111,9.2465882 9.42736749,9.54929481 11.5446963,10.8504123 C11.7807651,10.995399 11.8551061,11.3055334 11.7108365,11.5428368 Z M0,7.99990447 C0,12.4185663 3.58181579,16 8,16 C12.4183753,16 16,12.4185663 16,7.99990447 C16,3.58172026 12.4183753,0 8,0 C3.58181579,0 0,3.58172026 0,7.99990447 Z"
      />
    </g>
  </svg>
);

SpotifyLogo.displayName = 'SpotifyLogo';

/** A Spotify button's action, with the state the app gives it (label, tooltip, disabled) and a spinner. */
const useSpotifyButton = (button: SpotifyButton, user: APIProfileUser, activity: APIActivity) => {
  const actions = useUserProfileActions();
  const [loading, setLoading] = useState(false);
  const action = button === 'play' ? actions.onPlayOnSpotify : actions.onListenAlong;
  const state = actions.getSpotifyButtonState?.(button, activity, user);
  return {
    available: action != null,
    label: state?.label,
    tooltip: state?.tooltip,
    disabled: !loading && state?.disabled === true,
    loading,
    onClick: async (event: MouseEvent) => {
      event.stopPropagation();
      setLoading(true);
      try {
        await action?.(activity, user);
      } finally {
        setLoading(false);
      }
    },
  };
};

const SpotifyButtons = ({ user, activity }: { user: APIProfileUser; activity: APIActivity }) => {
  const i18n = useUserProfileI18n();
  const isModal = useIsModal();
  const play = useSpotifyButton('play', user, activity);
  const sync = useSpotifyButton('listenAlong', user, activity);
  if (!hasActivityFlag(activity, ActivityFlags.PLAY) && !hasActivityFlag(activity, ActivityFlags.SYNC)) return null;
  const syncTooltip = sync.tooltip ?? i18n.LISTEN_ALONG_WITH(getUserDisplayName(user));
  if (isModal)
    return (
      <>
        {sync.available && (
          <Tooltip text={syncTooltip}>
            <Button
              variant="secondary"
              size="sm"
              text={sync.label ?? i18n.LISTEN_ALONG}
              onClick={sync.onClick}
              disabled={sync.disabled}
              loading={sync.loading}
            />
          </Tooltip>
        )}
        {play.available && (
          <Tooltip text={play.tooltip ?? null}>
            <Button
              variant="secondary"
              size="sm"
              text={play.label ?? i18n.PLAY_ON_SPOTIFY}
              onClick={play.onClick}
              disabled={play.disabled}
              loading={play.loading}
            />
          </Tooltip>
        )}
      </>
    );
  return (
    <>
      {play.available && (
        <div className={styles.primaryButton}>
          <Tooltip text={play.tooltip ?? null}>
            <Button
              variant="secondary"
              size="sm"
              icon={() => <SpotifyLogo />}
              text={play.label ?? i18n.PLAY_ON_SPOTIFY}
              onClick={play.onClick}
              disabled={play.disabled}
              loading={play.loading}
              fullWidth
            />
          </Tooltip>
        </div>
      )}
      {sync.available && (
        <Tooltip text={syncTooltip} asContainer ariaHidden={sync.label == null}>
          <IconButton
            variant="secondary"
            size="sm"
            icon={UserPlayIcon}
            aria-label={sync.label ?? syncTooltip}
            onClick={sync.onClick}
            disabled={sync.disabled}
            loading={sync.loading}
          />
        </Tooltip>
      )}
    </>
  );
};

SpotifyButtons.displayName = 'SpotifyButtons';

const SpotifyCard = ({ user, activity, isCurrentUser, className, onViewAllActivity }: CardProps) => {
  const isModal = useIsModal();
  const actions = useUserProfileActions();
  const headerId = useId();
  const titleId = useId();
  const i18n = useUserProfileI18n();
  const { largeImage } = useActivityImages(activity);
  const hasHeader = getActivityHeading(activity, i18n).text != null;
  const open = actions.onOpenSpotify;
  const artists = activity.state?.split('; ') ?? [];
  const cardProps = { user, activity, isCurrentUser, onViewAllActivity };
  const buttons = isCurrentUser ? null : (
    <div className={styles.actions}>
      <SpotifyButtons user={user} activity={activity} />
    </div>
  );
  return (
    <CardFrame
      className={className}
      labelledBy={hasHeader ? `${headerId} ${titleId}` : titleId}
      onViewAllActivity={onViewAllActivity}
    >
      <ActivityHeader activity={activity} textId={headerId} contextMenu={<ActivityContextMenu {...cardProps} />} />
      <div className={styles.body}>
        <div className={styles.content}>
          <ActivityImageView
            image={largeImage}
            size={isModal ? 100 : 60}
            className={open != null ? styles.clickableImage : styles.image}
            onClick={
              open != null
                ? (event) => {
                    event.stopPropagation();
                    open({ type: 'album', activity, user });
                  }
                : undefined
            }
          />
          <div className={styles.details}>
            <div>
              <ActivityText
                heading
                variant="heading-xs/semibold"
                id={titleId}
                text={activity.details}
                onClick={open != null ? () => open({ type: 'track', activity, user }) : undefined}
              />
              {artists.length > 0 && (
                <ActivityText
                  variant="body-xs/normal"
                  text={
                    activity.sync_id == null || open == null
                      ? artists.join(', ')
                      : artists.map((artist, index) => (
                          <Fragment key={index}>
                            <Clickable
                              className={clsx(styles.clickableText, styles.inline)}
                              onClick={(event) => {
                                event.stopPropagation();
                                open({ type: 'artist', activity, user, artistIndex: index });
                              }}
                            >
                              {artist}
                            </Clickable>
                            {index < artists.length - 1 ? ', ' : ''}
                          </Fragment>
                        ))
                  }
                />
              )}
            </div>
            <ActivityBadges activity={activity} className={styles.badges} />
            {activity.timestamps?.start != null && activity.timestamps.end != null && (
              <ActivityTimeBar start={activity.timestamps.start} end={activity.timestamps.end} />
            )}
            {isModal && buttons}
          </div>
        </div>
      </div>
      {!isModal && buttons}
    </CardFrame>
  );
};

SpotifyCard.displayName = 'SpotifyCard';

export interface UserProfileActivityCardProps {
  user: APIProfileUser;
  /** A presence activity (not the custom status, which the profile shows in its bubble). */
  activity: APIActivity;
  /** The viewer's own profile leaves out the buttons. */
  isCurrentUser?: boolean;
  className?: string;
  /** Opens the full profile at the Activity tab: the popout's cards and their View All Activity item. */
  onViewAllActivity?: () => void;
}

/**
 * A live activity on a profile: what the user plays, listens to, watches, streams or competes in, with its rich
 * presence (details, state, party, images, elapsed time or progress) and buttons. Spotify gets its own card.
 */
export const UserProfileActivityCard = ({ isCurrentUser = false, ...props }: UserProfileActivityCardProps) => {
  const { activity } = props;
  if (activity.type === ActivityTypes.CUSTOM_STATUS || activity.type === ActivityTypes.HANG_STATUS) return null;
  return isSpotifyActivity(activity) ? (
    <SpotifyCard {...props} isCurrentUser={isCurrentUser} />
  ) : (
    <ActivityCard {...props} isCurrentUser={isCurrentUser} />
  );
};

UserProfileActivityCard.displayName = 'UserProfileActivityCard';
