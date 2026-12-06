import type { ReactElement } from 'react';
import clsx from 'clsx';
import {
  Anchor,
  Heading,
  HiddenVisually,
  RichTooltipProvider,
  Stack,
  Text,
  TooltipLayer,
  useTooltip,
  useTooltipTransition,
} from '@discord-mana/components';
import { useMessageActions } from '../MessageComponents/MessageActions';
import type { DisplayProfile } from './profile';
import { useProfileAssets } from './resolvers';
import { UserProfileThemeTypes, type UserProfileThemeType } from './theme';
import type { APIProfileBadge } from './types';
import { useUserProfileI18n } from './userProfileI18n';
import tooltipStyles from './BadgeTooltip.module.css';
import styles from './ProfileBadges.module.css';

const MAX_BADGES = 6;

// Bots' badges wrap into rows of this many (all in one row in the modal).
const BOT_BADGES_PER_ROW: Partial<Record<UserProfileThemeType, number>> = {
  POPOUT: 12,
  SIDEBAR: 12,
  VIDEO_TILE_BACKGROUND: 12,
  EMBED: 12,
};

export interface BadgeMiniTooltipProps {
  children: ReactElement;
  title: string;
  body?: string;
  badgeImage: string;
  badgeName: string;
  shouldShow?: boolean;
}

/** The rich tooltip over a profile badge: its image, name and details. */
export const BadgeMiniTooltip = ({
  children,
  title,
  body,
  badgeImage,
  badgeName,
  shouldShow,
}: BadgeMiniTooltipProps) => {
  const { tooltipId, isVisible, targetElementRef, trigger } = useTooltip({ children, delay: 300, shouldShow });
  const transition = useTooltipTransition({ shouldShow: isVisible });
  const content = (
    <div className={tooltipStyles.content} data-mana-component="mini-premium-tooltip">
      <div className={tooltipStyles.graphic} aria-hidden>
        <div className={clsx(tooltipStyles.badgeImageContainer, tooltipStyles.compact)}>
          <img src={badgeImage} alt={badgeName} className={tooltipStyles.badgeImage} />
        </div>
      </div>
      <Stack gap={4} align="center" className={tooltipStyles.titleGroup}>
        <Heading variant="display-sm" color="text-strong" className={tooltipStyles.title}>
          {title}
        </Heading>
        {body != null && (
          <Text variant="body-sm/medium" color="text-subtle" className={tooltipStyles.body}>
            {body}
          </Text>
        )}
      </Stack>
    </div>
  );
  return (
    <>
      {trigger}
      <HiddenVisually id={tooltipId}>{body != null ? `${badgeName}. ${body}` : badgeName}</HiddenVisually>
      {transition((style, show) =>
        show ? (
          <RichTooltipProvider isRichTooltip>
            <TooltipLayer
              isVisible={isVisible}
              isRendered
              targetElementRef={targetElementRef}
              content={content}
              position="top"
              align="center"
              animationStyle={style}
              positionKey={title}
            />
          </RichTooltipProvider>
        ) : null,
      )}
    </>
  );
};

BadgeMiniTooltip.displayName = 'BadgeMiniTooltip';

const BadgeList = ({
  badges,
  overflowCount,
  isBot,
  onClose,
}: {
  badges: APIProfileBadge[];
  overflowCount: number;
  isBot: boolean;
  onClose?: () => void;
}) => {
  const i18n = useUserProfileI18n();
  const assets = useProfileAssets();
  const { openLink } = useMessageActions();
  return (
    <div className={clsx(styles.container, !isBot && styles.managed)} aria-label={i18n.USER_BADGES} role="group">
      {badges.map((badge, index) => {
        const src = assets.badgeIconURL(badge);
        return (
          <BadgeMiniTooltip
            key={`${badge.id}-${index}`}
            title={badge.description}
            badgeImage={src}
            badgeName={badge.description}
          >
            <Anchor
              href={badge.link}
              aria-label={badge.description}
              onClick={
                badge.link != null && openLink != null
                  ? (event) => {
                      event.preventDefault();
                      onClose?.();
                      openLink(badge.link!);
                    }
                  : undefined
              }
            >
              <img alt=" " aria-hidden src={src} className={styles.badge} />
            </Anchor>
          </BadgeMiniTooltip>
        );
      })}
      {overflowCount > 0 && (
        <span className={styles.overflowButton}>
          <HiddenVisually>{i18n.BADGE_OVERFLOW_LABEL(overflowCount)}</HiddenVisually>
          <Text tag="span" variant="body-sm/normal" color="text-default" className={styles.hiddenCount} aria-hidden>
            {i18n.BADGE_OVERFLOW(overflowCount)}
          </Text>
        </span>
      )}
    </div>
  );
};

BadgeList.displayName = 'BadgeList';

export interface UserProfileBadgesProps {
  displayProfile: DisplayProfile | null | undefined;
  themeType: UserProfileThemeType;
  isBot?: boolean;
  onClose?: () => void;
}

/** A profile's badges: six at most for users (the rest counted), every badge in rows for apps. */
export const UserProfileBadges = ({ displayProfile, themeType, isBot = false, onClose }: UserProfileBadgesProps) => {
  const badges = displayProfile?.badges ?? [];
  if (badges.length === 0) return null;
  const overflowCount = isBot ? 0 : Math.max(badges.length - MAX_BADGES, 0);
  const rows: APIProfileBadge[][] = [];
  if (!isBot) rows.push(badges.slice(0, MAX_BADGES));
  else if (themeType === UserProfileThemeTypes.MODAL_V2) rows.push(badges);
  else {
    const size = BOT_BADGES_PER_ROW[themeType] ?? 12;
    for (let index = 0; index < badges.length; index += size) rows.push(badges.slice(index, index + size));
  }
  return (
    <>
      {rows.map((row, index) => (
        <BadgeList key={index} badges={row} overflowCount={overflowCount} isBot={isBot} onClose={onClose} />
      ))}
    </>
  );
};

UserProfileBadges.displayName = 'UserProfileBadges';
