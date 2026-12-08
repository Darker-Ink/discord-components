import { useId, useMemo, type ReactNode } from 'react';
import clsx from 'clsx';
import { Clickable, H, HeadingLevel, HiddenVisually, ScrollerThin, Text } from '@discord-mana/components';
import type { APIProfileUser, APIProfileWidget } from '../types';
import { UserProfileThemeContainer } from '../UserProfileThemeContainer';
import { useUserProfileI18n } from '../userProfileI18n';
import {
  getProfileWidgetTitle,
  isApplicationWidget,
  isGamesWidget,
  useApplicationWidgetLookup,
  useWidgetGameLookup,
} from '../widgets';
import { ApplicationWidget, ApplicationWidgetMiniProfile } from './ApplicationWidget';
import { GameWidgetContent } from './GameWidgets';
import { UserProfileWidget } from './UserProfileWidget';
import boardStyles from './BoardTab.module.css';
import breadcrumbStyles from './GameCollectionBreadcrumb.module.css';
import stackStyles from './StackedWidgetPreviews.module.css';
import tabStyles from '../UserProfileModalTabs.module.css';

export interface ProfileWidgetProps {
  widget: APIProfileWidget;
  /** The widget's owner. */
  user: APIProfileUser;
  /** The name a favorite game's comment is labeled with. */
  userName: string;
  isCurrentUser?: boolean;
  disableInteraction?: boolean;
}

/** A widget of the Board tab: games (cards or covers) or an app's widget. Other types render nothing. */
export const ProfileWidget = ({ widget, user, userName, isCurrentUser, disableInteraction }: ProfileWidgetProps) => {
  const i18n = useUserProfileI18n();
  if (isApplicationWidget(widget))
    return (
      <ApplicationWidget
        widget={widget}
        user={user}
        isCurrentUser={isCurrentUser}
        disableInteraction={disableInteraction}
      />
    );
  if (isGamesWidget(widget))
    return (
      <UserProfileWidget
        widget={widget}
        user={user}
        isCurrentUser={isCurrentUser}
        disableInteraction={disableInteraction}
        headerTitle={getProfileWidgetTitle(widget, i18n)}
      >
        <GameWidgetContent
          type={widget.data.type}
          games={widget.data.games}
          userName={userName}
          disableInteraction={disableInteraction}
        />
      </UserProfileWidget>
    );
  return null;
};

ProfileWidget.displayName = 'ProfileWidget';

export interface UserProfileWidgetsTabProps {
  widgets: APIProfileWidget[];
  user: APIProfileUser;
  userName: string;
  isCurrentUser?: boolean;
  className?: string;
}

/** The modal's Board tab: the user's widgets in order. */
export const UserProfileWidgetsTab = ({
  widgets,
  user,
  userName,
  isCurrentUser,
  className,
}: UserProfileWidgetsTabProps) => (
  <ScrollerThin
    fade
    scrollbarGutter="stable"
    data-scroller
    className={clsx(tabStyles.tabPanelScroller, boardStyles.scroller, className)}
  >
    {widgets.map((widget) => (
      <ProfileWidget
        key={isApplicationWidget(widget) ? `${widget.data.type}-${widget.data.application_id}` : widget.data.type}
        widget={widget}
        user={user}
        userName={userName}
        isCurrentUser={isCurrentUser}
      />
    ))}
  </ScrollerThin>
);

UserProfileWidgetsTab.displayName = 'UserProfileWidgetsTab';

const BreadcrumbIcon = ({
  iconUrl,
  name,
  displayCount,
  gameCount,
}: {
  iconUrl: string;
  name: string;
  displayCount: boolean;
  gameCount: number;
}) => (
  <div className={breadcrumbStyles.icon}>
    <img className={clsx({ [breadcrumbStyles.displayCount!]: displayCount })} src={iconUrl} alt={name} />
    {displayCount && (
      <div className={breadcrumbStyles.displayCountText}>
        <Text variant="body-xs/medium" className={breadcrumbStyles.displayCountTextColor}>
          +{gameCount}
        </Text>
      </div>
    )}
  </div>
);

BreadcrumbIcon.displayName = 'GameCollectionBreadcrumbIcon';

const MAX_BREADCRUMB_ICONS = 4;

const BreadcrumbIcons = ({ gameIds }: { gameIds: string[] }) => {
  const lookup = useWidgetGameLookup();
  // The icons of the first games that have loaded, up to four.
  const icons = gameIds
    .map((gameId) => lookup(gameId, 48))
    .filter(({ game, iconImageUrl }) => game != null && iconImageUrl != null)
    .slice(0, MAX_BREADCRUMB_ICONS);
  return (
    <div className={breadcrumbStyles.icons}>
      {icons.map((icon, index) => (
        <BreadcrumbIcon
          key={index}
          iconUrl={icon.iconImageUrl!}
          name={icon.gameName}
          displayCount={index === icons.length - 1 && gameIds.length > MAX_BREADCRUMB_ICONS}
          gameCount={gameIds.length - icons.length}
        />
      ))}
    </div>
  );
};

BreadcrumbIcons.displayName = 'GameCollectionBreadcrumbIcons';

/** The popout's card for every games widget: "Game Collection" and the first games' icons. */
const GameCollectionBreadcrumb = ({
  widgets,
  className,
  onClick,
}: {
  widgets: APIProfileWidget[];
  className?: string;
  onClick?: () => void;
}) => {
  const i18n = useUserProfileI18n();
  const gameIds = useMemo(
    () => [
      ...new Set(widgets.filter(isGamesWidget).flatMap((widget) => widget.data.games.map((game) => game.game_id))),
    ],
    [widgets],
  );
  return (
    <Clickable aria-label={i18n.GAME_COLLECTION} onClick={onClick} className={breadcrumbStyles.breadcrumb}>
      <UserProfileThemeContainer.Overlay className={clsx(breadcrumbStyles.innerContainer, className)}>
        <Text variant="body-xs/medium" color="text-strong">
          {i18n.GAME_COLLECTION}
        </Text>
        <BreadcrumbIcons gameIds={gameIds} />
      </UserProfileThemeContainer.Overlay>
    </Clickable>
  );
};

GameCollectionBreadcrumb.displayName = 'GameCollectionBreadcrumb';

export interface UserProfileStackedWidgetPreviewsProps {
  widgets: APIProfileWidget[];
  user: APIProfileUser;
  /** Opens the full profile on its Board tab. */
  onOpenWidgets?: () => void;
}

/**
 * The popout's widget previews: the first one (an app's stats, or the game collection) on a stack that hints at
 * the rest, which opens the Board tab.
 */
export const UserProfileStackedWidgetPreviews = ({
  widgets,
  user,
  onOpenWidgets,
}: UserProfileStackedWidgetPreviewsProps) => {
  const i18n = useUserProfileI18n();
  const headingId = useId();
  const lookup = useApplicationWidgetLookup();
  const cardClassName = stackStyles.card;
  const cards: ReactNode[] = [];
  let hasGames = false;
  for (const widget of widgets) {
    if (isApplicationWidget(widget)) {
      // An app shows once its layouts (with a preview layout) and the user's data are known.
      const { application, config, identity, assets } = lookup(user.id, widget.data.application_id);
      if (application == null || config?.surfaces?.mini_profile == null || identity == null) continue;
      cards.push(
        <ApplicationWidgetMiniProfile
          key={`application-widget-${widget.data.application_id}`}
          application={application}
          config={config}
          identity={identity}
          assets={assets}
          className={cardClassName}
          onClick={onOpenWidgets}
        />,
      );
    } else if (isGamesWidget(widget) && !hasGames) {
      cards.push(
        <GameCollectionBreadcrumb
          key="collection-breadcrumb"
          widgets={widgets}
          className={cardClassName}
          onClick={onOpenWidgets}
        />,
      );
      hasGames = true;
    }
  }
  if (widgets.length === 0 || cards.length === 0) return null;
  const [first] = cards;
  return (
    <section aria-labelledby={headingId} className={stackStyles.container}>
      <HiddenVisually>
        <H id={headingId}>{i18n.WIDGETS}</H>
      </HiddenVisually>
      <HeadingLevel>
        <ul
          className={clsx(stackStyles.cardsList, cards.length > 1 && stackStyles.hasMultipleCards)}
          aria-labelledby={headingId}
          tabIndex={-1}
        >
          <li className={stackStyles.firstCardContainer}>{first}</li>
          {cards.length > 1 && (
            <Clickable
              tag="li"
              className={stackStyles.backgroundCardContainer}
              onClick={onOpenWidgets}
              aria-label={i18n.VIEW_MORE_WIDGETS}
            >
              <UserProfileThemeContainer.Overlay className={stackStyles.backgroundCard}>
                {null}
              </UserProfileThemeContainer.Overlay>
            </Clickable>
          )}
        </ul>
      </HeadingLevel>
    </section>
  );
};

UserProfileStackedWidgetPreviews.displayName = 'UserProfileStackedWidgetPreviews';
