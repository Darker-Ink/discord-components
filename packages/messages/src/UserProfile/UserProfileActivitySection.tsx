import { useId } from 'react';
import clsx from 'clsx';
import { Clickable, H, HeadingLevel, HiddenVisually } from '@discord-mana/components';
import { getLiveActivities } from './activities';
import type { APIPresence, APIProfileUser } from './types';
import { UserProfileActivityCard } from './UserProfileActivityCard';
import { UserProfileThemeContainer } from './UserProfileThemeContainer';
import { useUserProfileI18n } from './userProfileI18n';
import styles from './ProfileActivities.module.css';

export interface UserProfileActivitiesProps {
  user: APIProfileUser;
  /** The activities shown are the presence's, unless it's offline or invisible. */
  presence: APIPresence | null | undefined;
  isCurrentUser?: boolean;
  /** Opens the full profile at the Activity tab: the cards, their menu and the stacked cards behind them. */
  onViewAllActivity?: () => void;
}

/** The popout's current activity: its first card, with the others stacked behind it. */
export const UserProfileActivities = ({
  user,
  presence,
  isCurrentUser = false,
  onViewAllActivity,
}: UserProfileActivitiesProps) => {
  const i18n = useUserProfileI18n();
  const headingId = useId();
  const status = presence?.status ?? 'offline';
  const activities = status === 'offline' || status === 'invisible' ? [] : getLiveActivities(presence);
  const [first] = activities;
  if (first == null) return null;
  return (
    <section aria-labelledby={headingId} className={styles.container}>
      <HiddenVisually>
        <H id={headingId}>{i18n.CURRENT_ACTIVITY}</H>
      </HiddenVisually>
      <HeadingLevel>
        <ul
          className={clsx(styles.cardsList, activities.length > 1 && styles.hasMultipleCards)}
          aria-labelledby={headingId}
          tabIndex={-1}
        >
          <li className={styles.firstCardContainer}>
            <UserProfileActivityCard
              user={user}
              activity={first}
              isCurrentUser={isCurrentUser}
              className={styles.card}
              onViewAllActivity={onViewAllActivity}
            />
          </li>
          {activities.length > 1 && (
            <Clickable
              tag="li"
              className={styles.backgroundCardContainer}
              onClick={onViewAllActivity}
              aria-label={i18n.VIEW_MORE_ACTIVITY}
            >
              <UserProfileThemeContainer.Overlay className={styles.backgroundCard}>
                {null}
              </UserProfileThemeContainer.Overlay>
            </Clickable>
          )}
        </ul>
      </HeadingLevel>
    </section>
  );
};

UserProfileActivities.displayName = 'UserProfileActivities';
