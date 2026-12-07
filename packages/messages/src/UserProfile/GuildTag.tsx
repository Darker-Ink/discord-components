import {
  memo,
  useRef,
  useState,
  type KeyboardEventHandler,
  type MouseEventHandler,
  type ReactNode,
  type Ref,
} from 'react';
import clsx from 'clsx';
import {
  Clickable,
  HiddenVisually,
  PopoutThemeContext,
  Text,
  type TextColor,
  type TextVariant,
} from '@discord-mana/components';
import type { GuildTagBadgePreset } from '@discord-mana/icons/artwork';
import { GuildProfilePopoutContainer } from '../GuildProfile/GuildProfilePopout';
import type { APIGuildProfileError, GuildProfileViewerState } from '../GuildProfile/resolvers';
import type { APIGuildProfile } from '../GuildProfile/types';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { getGuildTagBadgePresetURL } from './guildTagBadges';
import { getPrimaryGuild } from './profile';
import { useProfileAssets } from './resolvers';
import type { APIUserPrimaryGuild } from './types';
import { useUserProfileActions } from './UserProfileActions';
import { useUserProfileI18n } from './userProfileI18n';
import styles from './GuildTag.module.css';

export type GuildTagBadgeSize = 12 | 14 | 16 | 24 | 32 | 36;

/** A preset badge (`GuildTagBadgePresets`) and the server's colors for it. */
export interface GuildTagBadgeValue {
  preset: GuildTagBadgePreset;
  primaryColor?: string | null;
  secondaryColor?: string | null;
}

const isBadgeValue = (badge: unknown): badge is GuildTagBadgeValue =>
  typeof badge === 'object' && badge != null && 'preset' in badge;

/** A server tag's badge; an empty placeholder when it has none or it fails to load. */
export const GuildTagBadge = memo(
  ({ src, className, size = 16 }: { src: string | null | undefined; className?: string; size?: GuildTagBadgeSize }) => {
    const [failed, setFailed] = useState(false);
    if (src == null || failed) return <span className={clsx(styles.badgePlaceholder, className)} />;
    return (
      <img
        src={src}
        alt=""
        className={clsx(styles.badge, className)}
        width={size}
        height={size}
        onError={() => setFailed(true)}
      />
    );
  },
);

GuildTagBadge.displayName = 'GuildTagBadge';

export interface GuildTagChipProps {
  guildId: string;
  guildTag: string;
  /** The badge hash, a preset badge, or a node drawn in its place. */
  guildBadge?: string | GuildTagBadgeValue | ReactNode | null;
  className?: string;
  textClassName?: string;
  badgeClassName?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  onMouseDown?: MouseEventHandler<HTMLElement>;
  onMouseEnter?: MouseEventHandler<HTMLElement>;
  onKeyDown?: KeyboardEventHandler<HTMLElement>;
  'aria-controls'?: string;
  'aria-expanded'?: boolean;
  textVariant?: TextVariant;
  textColor?: TextColor;
  badgeSize?: GuildTagBadgeSize;
  inline?: boolean;
  innerRef?: Ref<HTMLElement>;
}

/** The server tag chip: the server's badge and its tag. */
export const GuildTagChip = memo(
  ({
    guildId,
    guildTag,
    guildBadge,
    className,
    textClassName,
    badgeClassName,
    onClick,
    onMouseDown,
    onMouseEnter,
    onKeyDown,
    'aria-controls': ariaControls,
    'aria-expanded': ariaExpanded,
    textVariant = 'body-xs/semibold',
    textColor = 'text-default',
    badgeSize = 14,
    inline = true,
    innerRef,
  }: GuildTagChipProps) => {
    const i18n = useUserProfileI18n();
    const assets = useProfileAssets();
    const isImage = typeof guildBadge === 'string' || isBadgeValue(guildBadge);
    const badgeSrc =
      typeof guildBadge === 'string'
        ? assets.guildTagBadgeURL({ guildId, badge: guildBadge, size: badgeSize })
        : isBadgeValue(guildBadge)
          ? getGuildTagBadgePresetURL({
              badge: guildBadge.preset,
              primaryColor: guildBadge.primaryColor,
              secondaryColor: guildBadge.secondaryColor,
              size: badgeSize,
            })
          : null;
    const content = (
      <Text
        tag="span"
        variant={textVariant}
        lineClamp={1}
        color={textColor}
        className={clsx(styles.text, textClassName)}
      >
        {isImage ? (
          <GuildTagBadge key={badgeSrc ?? guildId} src={badgeSrc} size={badgeSize} className={badgeClassName} />
        ) : (
          (guildBadge as ReactNode)
        )}
        <HiddenVisually tag="span">{i18n.SERVER_TAG_LABEL(guildTag)}</HiddenVisually>
        <span className={styles.tagText} aria-hidden="true">
          {guildTag}
        </span>
      </Text>
    );
    const containerClassName = clsx(styles.chipletContainerInner, inline && styles.chipletContainerInline, className);
    if (onClick == null) return <span className={containerClassName}>{content}</span>;
    return (
      <Clickable
        tag="span"
        innerRef={innerRef}
        onClick={onClick}
        onMouseDown={onMouseDown}
        onMouseEnter={onMouseEnter}
        onKeyDown={onKeyDown}
        aria-controls={ariaControls}
        aria-expanded={ariaExpanded}
        className={clsx(containerClassName, styles.clickable)}
      >
        {content}
      </Clickable>
    );
  },
);

GuildTagChip.displayName = 'GuildTagChip';

/**
 * The chip in message headers: screen readers and copied text get the tag in brackets, and the chip uses the
 * message header's sizes.
 */
export const MessageGuildTagChip = memo(
  ({ guildTag, className, textClassName, badgeClassName, ...props }: GuildTagChipProps) => {
    const i18n = useUserProfileI18n();
    return (
      <>
        <span className={styles.copyOnlyText} aria-hidden="true">
          {' '}
          {i18n.SERVER_TAG_COPY_TEXT(guildTag)}
          {', '}
        </span>
        <GuildTagChip
          guildTag={guildTag}
          className={clsx(className, styles.messageChipletContainerInner)}
          textClassName={clsx(textClassName, styles.messageText)}
          badgeClassName={clsx(badgeClassName, styles.messageBadge)}
          {...props}
        />
      </>
    );
  },
);

MessageGuildTagChip.displayName = 'MessageGuildTagChip';

export interface UserGuildTagProps {
  /** The user's `primary_guild`. */
  primaryGuild: APIUserPrimaryGuild | null | undefined;
  className?: string;
  containerClassName?: string;
  textVariant?: TextVariant;
  textColor?: TextColor;
  badgeSize?: GuildTagBadgeSize;
  /** Draws the chip without opening the server's profile. */
  disableGuildProfile?: boolean;
  inline?: boolean;
  /** The chip variant (the message header uses `MessageGuildTagChip`). */
  Component?: typeof GuildTagChip;
  /** The server's profile for the built-in popout; overrides the `getGuildProfile` resolver. */
  guildProfile?: APIGuildProfile | APIGuildProfileError | null;
  /** The viewer's standing with the server; overrides the `getGuildViewerState` resolver. */
  guildViewerState?: GuildProfileViewerState | null;
  /** Called when the popout opens. */
  onShowProfile?: () => void;
  /** Called when the popout's button closes it. */
  onClose?: () => void;
}

/**
 * The server tag a user wears (their `primary_guild`), when they show one. Clicking it opens the server's
 * `GuildProfilePopout` when there's profile data (`guildProfile` or the `getGuildProfile` resolver), or calls
 * `onOpenGuildProfile` when the app gives it (it wins over the popout).
 */
export const UserGuildTag = memo(
  ({
    primaryGuild,
    className,
    containerClassName,
    textVariant,
    textColor,
    badgeSize,
    disableGuildProfile = false,
    inline = true,
    Component = GuildTagChip,
    guildProfile,
    guildViewerState,
    onShowProfile,
    onClose,
  }: UserGuildTagProps) => {
    const { onOpenGuildProfile } = useUserProfileActions();
    const resolvers = useMessageResolvers();
    const targetRef = useRef<HTMLSpanElement | null>(null);
    const returnRef = useRef<HTMLElement | null>(null);
    const tag = getPrimaryGuild({ primary_guild: primaryGuild });
    if (tag == null) return null;
    const chipProps = {
      guildId: tag.guildId,
      guildTag: tag.tag,
      guildBadge: tag.badge,
      textVariant,
      textColor,
      badgeSize,
      inline,
    };
    if (disableGuildProfile)
      return <Component {...chipProps} className={clsx(styles.noTooltip, className, containerClassName)} />;
    const hasProfile = guildProfile !== undefined || resolvers.getGuildProfile != null;
    if (onOpenGuildProfile != null || !hasProfile)
      return (
        <span className={containerClassName} onClick={(event) => event.stopPropagation()}>
          <Component
            {...chipProps}
            className={className}
            aria-expanded={false}
            onClick={() => onOpenGuildProfile?.(tag.guildId)}
          />
        </span>
      );
    return (
      <PopoutThemeContext.Provider value={null}>
        <GuildProfilePopoutContainer
          guildId={tag.guildId}
          profile={guildProfile}
          viewerState={guildViewerState}
          onRequestOpen={onShowProfile}
          onClose={onClose}
          returnRef={returnRef}
          targetElementRef={targetRef}
          clickTrap={false}
        >
          {(triggerProps) => (
            <span className={containerClassName} ref={targetRef} onClick={(event) => event.stopPropagation()}>
              <Component {...chipProps} className={className} innerRef={returnRef} {...triggerProps} />
            </span>
          )}
        </GuildProfilePopoutContainer>
      </PopoutThemeContext.Provider>
    );
  },
);

UserGuildTag.displayName = 'UserGuildTag';
