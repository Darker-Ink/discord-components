import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import clsx from 'clsx';
import { Clickable, FocusRing, Heading, HiddenVisually, Text, Tooltip, tokens } from '@discord-mana/components';
import {
  ChevronSmallLeftIcon,
  FriendsIcon,
  QuoteIcon,
  RibbonIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
} from '@discord-mana/icons';
import type { APIProfileWidgetGame, ProfileGameWidgetType } from '../types';
import { useUserProfileActions } from '../UserProfileActions';
import { useUserProfileI18n } from '../userProfileI18n';
import { PROFILE_WIDGET_MAX_GAMES, useWidgetGame } from '../widgets';
import cardStyles from './GameDetailsCard.module.css';
import cardListStyles from './GameCardList.module.css';
import artStyles from './GameCoverArt.module.css';
import containerStyles from './GameCoverContainer.module.css';
import coverStyles from './GameCover.module.css';
import emptyStyles from './GameWidgetEmpty.module.css';
import gridStyles from './GameWidgetGrid.module.css';
import placeholderStyles from './GameWidgetPlaceholder.module.css';
import showMoreStyles from './GameWidgetShowMore.module.css';
import tagStyles from './GameTag.module.css';
import tagListStyles from './GameTagList.module.css';

/** Shows a game's cover, else its icon over a blur of itself, moving on when one fails to load. */
const useImageFallback = (coverUrl: string | null | undefined, iconUrl: string | null | undefined) => {
  const [states, setStates] = useState<Record<string, 'loaded' | 'failed'>>({});
  const imageUrl = [coverUrl, iconUrl].find((url): url is string => url != null && states[url] !== 'failed') ?? null;
  const mark = useCallback((url: string | null, state: 'loaded' | 'failed') => {
    if (url != null) setStates((previous) => (previous[url] != null ? previous : { ...previous, [url]: state }));
  }, []);
  return {
    imageUrl,
    isCover: imageUrl != null && imageUrl === coverUrl,
    isLoading: imageUrl != null && states[imageUrl] !== 'loaded',
    handleLoad: () => mark(imageUrl, 'loaded'),
    handleError: () => mark(imageUrl, 'failed'),
  };
};

export interface GameCoverArtProps {
  coverUrl: string | null | undefined;
  iconUrl: string | null | undefined;
  gameName: string;
  className?: string;
  foregroundClassName?: string;
}

/** A game's art at the compact size widgets use: cover, icon, or the name on a plain tile. */
export const GameCoverArt = ({ coverUrl, iconUrl, gameName, className, foregroundClassName }: GameCoverArtProps) => {
  const { imageUrl, isCover, handleLoad, handleError } = useImageFallback(coverUrl, iconUrl);
  if (imageUrl == null)
    return (
      <div role="img" aria-label={gameName} className={clsx(artStyles.compactFallback, className, foregroundClassName)}>
        <Text variant="footnote/medium" lineClamp={3} aria-hidden>
          {gameName}
        </Text>
      </div>
    );
  const image = (
    <img
      key={imageUrl}
      src={imageUrl}
      alt={gameName}
      draggable={false}
      onLoad={handleLoad}
      onError={handleError}
      className={artStyles.image}
    />
  );
  return isCover ? (
    <span className={clsx(artStyles.cover, className, foregroundClassName)}>{image}</span>
  ) : (
    <div className={clsx(artStyles.iconFallback, className)}>
      <span className={artStyles.backdrop} aria-hidden>
        <img src={imageUrl} alt="" draggable={false} className={artStyles.backdropImage} />
      </span>
      <span className={clsx(artStyles.icon, foregroundClassName)}>{image}</span>
    </div>
  );
};

GameCoverArt.displayName = 'GameCoverArt';

export interface GameCoverProps {
  gameId: string;
  imageSrc: string | null | undefined;
  iconSrc: string | null | undefined;
  gameName: string;
  className?: string;
  /** Draws the cover without its tooltip and link (previews). */
  disableInteraction?: boolean;
  hideTooltip?: boolean;
  coverRef?: Ref<HTMLElement>;
}

/**
 * A game's cover in a widget, with its name in a tooltip. It opens the game's profile when `onOpenGameProfile` is
 * among the profile actions.
 */
export const GameCover = ({
  gameId,
  imageSrc,
  iconSrc,
  gameName,
  className,
  disableInteraction = false,
  hideTooltip = false,
  coverRef,
}: GameCoverProps) => {
  const i18n = useUserProfileI18n();
  const { onOpenGameProfile } = useUserProfileActions();
  const containerClassName = clsx(
    coverStyles.coverContainer,
    coverStyles.gameCover,
    coverStyles.profileWidgetCover,
    className,
  );
  const art = (
    <GameCoverArt
      coverUrl={imageSrc}
      iconUrl={iconSrc}
      gameName={gameName}
      className={coverStyles.widgetArtwork}
      foregroundClassName={coverStyles.gameCoverImage}
    />
  );
  const plain = (
    <FocusRing>
      <div ref={coverRef as Ref<HTMLDivElement>} className={containerClassName} tabIndex={-1}>
        {art}
      </div>
    </FocusRing>
  );
  if (disableInteraction) return plain;
  const cover =
    onOpenGameProfile == null ? (
      plain
    ) : (
      <Clickable
        innerRef={coverRef}
        onClick={() => onOpenGameProfile(gameId)}
        aria-label={i18n.VIEW_GAME_PROFILE_LABEL(gameName)}
        className={clsx(coverStyles.clickable, containerClassName)}
      >
        {art}
      </Clickable>
    );
  return hideTooltip ? (
    cover
  ) : (
    <Tooltip text={gameName} ariaHidden>
      {cover}
    </Tooltip>
  );
};

GameCover.displayName = 'GameCover';

const TAG_ICONS = {
  ribbon: RibbonIcon,
  thumbsUp: ThumbsUpIcon,
  thumbsDown: ThumbsDownIcon,
  friends: FriendsIcon,
} as const;

const TAG_ICON_ROLES: Record<string, keyof typeof TAG_ICONS> = {
  better_than_you: 'ribbon',
  casual: 'ribbon',
  intermediate: 'ribbon',
  expert: 'ribbon',
  obsessed: 'thumbsUp',
  love_it: 'thumbsUp',
  kind_of_love_it: 'thumbsUp',
  kind_of_hate_it: 'thumbsDown',
  rage_quitting: 'thumbsDown',
  open_to_play: 'friends',
  looking_for_group: 'friends',
  looking_for_tips: 'friends',
  open_to_teach: 'friends',
  looking_to_discuss: 'friends',
};

/** The tags the client has a label and icon for; others aren't shown. */
export const isKnownGameTag = (tag: string) => tag in TAG_ICON_ROLES;

export interface GameTagProps {
  /** A tag id (`casual`, `obsessed`, `love_it`…). */
  tag: string;
  /** `filled` is the variant on clips. */
  variant?: 'default' | 'filled';
  className?: string;
  ref?: Ref<HTMLLIElement>;
}

/** A tag pill (a list item): the tag's icon and label. */
export const GameTag = ({ tag, variant = 'default', className, ref }: GameTagProps) => {
  const i18n = useUserProfileI18n();
  const role = TAG_ICON_ROLES[tag];
  const text = i18n.GAME_TAG_NAMES[tag];
  if (role == null || text == null) return null;
  const Icon = TAG_ICONS[role];
  const filled = variant === 'filled';
  return (
    <li className={className ?? (filled ? tagStyles.filledTag : tagStyles.tag)} ref={ref}>
      <Icon size="xxs" color={filled ? 'currentColor' : undefined} />
      <Text variant="footnote/medium" color={filled ? 'text-overlay-light' : 'text-subtle'}>
        {text}
      </Text>
    </li>
  );
};

GameTag.displayName = 'GameTag';

// The first two rows of tags fit in this width; the rest hide behind a "+N" button.
const TAG_ROW_WIDTH = 296;

const ExpandTagsButton = ({
  isExpanded,
  count,
  onExpand,
  onCollapse,
  disableInteraction,
  buttonRef,
}: {
  isExpanded: boolean;
  count: number;
  onExpand: () => void;
  onCollapse: () => void;
  disableInteraction: boolean;
  buttonRef: Ref<HTMLElement>;
}) => {
  const i18n = useUserProfileI18n();
  const countText = (
    <Text variant="footnote/medium" color="none">
      {`+${count}`}
    </Text>
  );
  if (disableInteraction)
    return (
      <div
        className={clsx(
          tagListStyles.expandButton,
          tagStyles.tag,
          tagStyles.button,
          tagListStyles.disabled,
          tagStyles.disabled,
        )}
        ref={buttonRef as Ref<HTMLDivElement>}
      >
        {countText}
      </div>
    );
  return (
    <Tooltip text={isExpanded ? i18n.COLLAPSE_GAME_TAGS : i18n.VIEW_ALL_GAME_TAGS} ariaHidden={isExpanded}>
      <Clickable
        innerRef={buttonRef}
        onClick={isExpanded ? onCollapse : onExpand}
        aria-label={isExpanded ? i18n.COLLAPSE_GAME_TAGS : i18n.MORE_GAME_TAGS(count)}
        className={
          isExpanded
            ? clsx(tagListStyles.collapseButton, tagStyles.tag, tagStyles.button)
            : clsx(tagListStyles.expandButton, tagStyles.tag, tagStyles.button)
        }
      >
        {isExpanded ? (
          <ChevronSmallLeftIcon
            size="custom"
            width={12}
            height={12}
            color="currentColor"
            className={tagListStyles.caret}
          />
        ) : (
          countText
        )}
      </Clickable>
    </Tooltip>
  );
};

ExpandTagsButton.displayName = 'GameTagListExpandButton';

export interface GameTagListProps {
  tags: readonly string[] | null | undefined;
  disableInteraction?: boolean;
  className?: string;
}

/** A game's tags: two rows, then a button that shows the rest. */
export const GameTagList = ({ tags, disableInteraction = false, className }: GameTagListProps) => {
  const i18n = useUserProfileI18n();
  const key = (tags ?? []).filter(isKnownGameTag).join(',');
  const known = useMemo(() => (key === '' ? [] : key.split(',')), [key]);
  const tagRefs = useRef(new Map<string, HTMLLIElement>());
  const buttonRef = useRef<HTMLElement>(null);
  const [overflow, setOverflow] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  // Measured once the tags render (and on resize): the first row, then a second row next to the "+N" button.
  const measure = useCallback(() => {
    const buttonWidth = buttonRef.current?.getBoundingClientRect().width ?? 0;
    let fitting = 0;
    let width = 0;
    for (const tag of known) {
      const element = tagRefs.current.get(tag);
      if (element == null) continue;
      if ((width += element.offsetWidth + 4) > TAG_ROW_WIDTH) break;
      fitting++;
    }
    width = 0;
    for (let index = fitting; index < known.length; index++) {
      const element = tagRefs.current.get(known[index]!);
      if (element == null) continue;
      if ((width += element.offsetWidth + 4) > TAG_ROW_WIDTH - buttonWidth - 4) break;
      fitting++;
    }
    setOverflow(known.length - fitting);
  }, [known]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the tags are measured once they've rendered.
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);
  if (known.length === 0) return null;
  const shown = isExpanded ? known : known.slice(0, known.length - overflow);
  return (
    <div className={clsx(tagListStyles.tagListContainer, className)}>
      <ul className={tagListStyles.tagList} aria-label={i18n.GAME_TAGS}>
        {shown.map((tag) => (
          <GameTag
            key={tag}
            tag={tag}
            ref={(element) => {
              if (element != null) tagRefs.current.set(tag, element);
            }}
          />
        ))}
      </ul>
      {overflow > 0 && (
        <ExpandTagsButton
          buttonRef={buttonRef}
          isExpanded={isExpanded}
          count={overflow}
          onExpand={() => setIsExpanded(true)}
          onCollapse={() => setIsExpanded(false)}
          disableInteraction={disableInteraction}
        />
      )}
    </div>
  );
};

GameTagList.displayName = 'GameTagList';

const GameComment = ({ text, userName }: { text: string | null | undefined; userName: string }) => {
  const i18n = useUserProfileI18n();
  const id = useId();
  if (text == null || text.trim() === '') return null;
  return (
    <div role="group" aria-labelledby={id}>
      <QuoteIcon size="xxs" color={tokens.colors.ICON_MUTED} className={cardStyles.commentIcon} />
      <HiddenVisually id={id}>{i18n.GAME_COMMENT_LABEL(userName)}</HiddenVisually>
      <Text variant="body-sm/normal" color="text-muted">
        {text}
      </Text>
    </div>
  );
};

GameComment.displayName = 'GameComment';

/** The client's placeholder while a game loads: a cover and two bars. */
export const GameDetailsCardPlaceholder = ({ className }: { className?: string }) => (
  <div className={clsx(placeholderStyles.container, className)} aria-hidden>
    <div className={clsx(placeholderStyles.placeholderDetailsCard, gridStyles.gameWidgetGrid)}>
      <div className={clsx(coverStyles.loadingCover, coverStyles.gameCover)} />
      <div className={placeholderStyles.placeholderText}>
        <div className={placeholderStyles.placeholderBar} />
        <div className={placeholderStyles.placeholderBar} />
      </div>
    </div>
  </div>
);

GameDetailsCardPlaceholder.displayName = 'GameDetailsCardPlaceholder';

export interface GameDetailsCardProps {
  game: APIProfileWidgetGame;
  /** The widget's owner, whose name labels the comment. */
  userName: string;
  disableInteraction?: boolean;
  className?: string;
}

/** A game with its name, the owner's comment and tags (current and favorite games). */
export const GameDetailsCard = ({ game, userName, disableInteraction = false, className }: GameDetailsCardProps) => {
  const { onOpenGameProfile } = useUserProfileActions();
  const { coverImageUrl, iconImageUrl, gameName, isLoading } = useWidgetGame(game.game_id);
  if (isLoading) return <GameDetailsCardPlaceholder />;
  return (
    <div className={clsx(cardStyles.card, gridStyles.gameWidgetGrid, className)}>
      <GameCover
        className={
          (coverImageUrl == null && iconImageUrl == null) || disableInteraction
            ? undefined
            : coverStyles.hoverActiveEffect
        }
        imageSrc={coverImageUrl}
        iconSrc={iconImageUrl}
        gameName={gameName}
        gameId={game.game_id}
        disableInteraction={disableInteraction}
        hideTooltip
      />
      <div className={cardStyles.details}>
        <Heading variant="heading-xs/medium" color="text-default">
          {disableInteraction || onOpenGameProfile == null ? (
            gameName
          ) : (
            <Clickable onClick={() => onOpenGameProfile(game.game_id)} className={cardStyles.clickableText}>
              {gameName}
            </Clickable>
          )}
        </Heading>
        <GameComment text={game.comment} userName={userName} />
        <GameTagList tags={game.tags} disableInteraction={disableInteraction} className={cardStyles.tags} />
      </div>
    </div>
  );
};

GameDetailsCard.displayName = 'GameDetailsCard';

const ShowMoreButton = ({ expanded, onClick }: { expanded: boolean; onClick: () => void }) => {
  const i18n = useUserProfileI18n();
  return (
    <Clickable onClick={onClick} className={showMoreStyles.button} aria-expanded={expanded}>
      <Text variant="body-sm/medium" color="none">
        {expanded ? i18n.SHOW_LESS : i18n.SHOW_MORE}
      </Text>
    </Clickable>
  );
};

ShowMoreButton.displayName = 'GameWidgetShowMoreButton';

const GameGridCover = ({ gameId, disableInteraction }: { gameId: string; disableInteraction: boolean }) => {
  const { coverImageUrl, iconImageUrl, gameName, isLoading } = useWidgetGame(gameId);
  if (isLoading) return <div className={clsx(coverStyles.loadingCover, coverStyles.gameCover)} />;
  return (
    <div className={containerStyles.container}>
      <GameCover
        imageSrc={coverImageUrl}
        iconSrc={iconImageUrl}
        gameName={gameName}
        gameId={gameId}
        disableInteraction={disableInteraction}
        className={
          (coverImageUrl == null && iconImageUrl == null) || disableInteraction
            ? undefined
            : coverStyles.hoverActiveEffect
        }
      />
    </div>
  );
};

GameGridCover.displayName = 'GameGridCover';

/** A widget without games: how many it takes. */
const GameWidgetEmpty = ({ type }: { type: ProfileGameWidgetType }) => {
  const i18n = useUserProfileI18n();
  const max = PROFILE_WIDGET_MAX_GAMES[type];
  return (
    <div
      className={max === 1 ? clsx(emptyStyles.singleGameContainer, gridStyles.gameWidgetGrid) : emptyStyles.container}
    >
      <Text variant="body-xs/normal" color="text-subtle">
        {max === 1 ? i18n.ADD_ONE_GAME : i18n.ADD_UP_TO_GAMES(max)}
      </Text>
    </div>
  );
};

GameWidgetEmpty.displayName = 'GameWidgetEmpty';

export interface GameWidgetContentProps {
  type: ProfileGameWidgetType;
  games: APIProfileWidgetGame[];
  userName: string;
  disableInteraction?: boolean;
}

/**
 * A games widget's body: the favorite game's card, cards for games in rotation (two, then Show more), or a grid of
 * covers (eight, then Show more).
 */
export const GameWidgetContent = ({ type, games, userName, disableInteraction = false }: GameWidgetContentProps) => {
  const [expanded, setExpanded] = useState(false);
  if (games.length === 0) return <GameWidgetEmpty type={type} />;
  if (type === 'favorite_games')
    return <GameDetailsCard game={games[0]!} userName={userName} disableInteraction={disableInteraction} />;
  const limit = type === 'current_games' ? 2 : 8;
  const shown = expanded ? games : games.slice(0, limit);
  const more: ReactNode =
    games.length > limit ? <ShowMoreButton expanded={expanded} onClick={() => setExpanded((value) => !value)} /> : null;
  if (type === 'current_games')
    return (
      <>
        <ul className={cardListStyles.cardList}>
          {shown.map((game) => (
            <li key={game.game_id}>
              <GameDetailsCard game={game} userName={userName} disableInteraction={disableInteraction} />
            </li>
          ))}
        </ul>
        {more}
      </>
    );
  return (
    <>
      <ul className={clsx(gridStyles.grid, gridStyles.gameWidgetGrid)}>
        {shown.map((game) => (
          <li key={game.game_id}>
            <GameGridCover gameId={game.game_id} disableInteraction={disableInteraction} />
          </li>
        ))}
      </ul>
      {more}
    </>
  );
};

GameWidgetContent.displayName = 'GameWidgetContent';
