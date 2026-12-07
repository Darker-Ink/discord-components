import { useCallback, useContext, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import clsx from 'clsx';
import {
  AccessibilityPreferencesContext,
  Mask,
  MaskIDs,
  Text,
  Tooltip,
  tokens,
  type TextColor,
} from '@discord-mana/components';
import { FireIcon } from '@discord-mana/icons';
import { Emoji } from '../Emoji/Emoji';
import { convertNameToSurrogate } from '../Emoji/unicodeEmoji';
import { useGuildProfileActions } from './GuildProfileActions';
import { GuildGameActivityLevels } from './types';
import type { GuildProfileRecord, GuildProfileTrait, GuildProfileTraitEmoji } from './guildProfileUtils';
import { OverflowList, OverflowListTooltip } from './OverflowList';
import { useGuildProfileAssets } from './resolvers';
import type { APIGuildProfileGame } from './types';
import gameStyles from './GuildProfileGames.module.css';
import styles from './GuildProfile.module.css';
import traitStyles from './GuildProfileTraits.module.css';

type GameActivity = GuildProfileRecord['gameActivity'];

const MAX_GAMES = 5;

const useIsHovering = (ref: RefObject<HTMLElement | null>) => {
  const [hovering, setHovering] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (element == null) return;
    const enter = () => setHovering(true);
    const leave = () => setHovering(false);
    element.addEventListener('mouseenter', enter);
    element.addEventListener('mouseleave', leave);
    return () => {
      element.removeEventListener('mouseenter', enter);
      element.removeEventListener('mouseleave', leave);
    };
  }, [ref]);
  return hovering;
};

const GameIcon = ({
  game,
  activityLevel,
  hideTooltip,
}: {
  game: APIGuildProfileGame;
  activityLevel: GameActivity[string] | undefined;
  hideTooltip?: boolean;
}) => {
  const { onOpenGame } = useGuildProfileActions();
  const assets = useGuildProfileAssets();
  const src = assets.gameIconURL({ game, size: 24 });
  if (src == null) return null;
  const isHighActivity = activityLevel?.level === GuildGameActivityLevels.HIGH;
  const content = (
    <>
      <img className={gameStyles.gameIconImage} src={src} alt={game.name} />
      {isHighActivity && (
        <Mask
          mask={MaskIDs.GAMEPLAY_HIGH_ACTIVITY_ICON}
          width={14}
          height={14}
          className={gameStyles.gameActivityLevel}
        >
          <div className={gameStyles.gameActivityLevelInner}>
            <FireIcon color={tokens.unsafe_rawColors.ORANGE_330.css} width={10} height={10} size="custom" />
          </div>
        </Mask>
      )}
    </>
  );
  return (
    <Tooltip
      __unsupportedReactNodeAsText={
        <Text variant="body-sm/medium" color="interactive-text-active">
          {game.name}
        </Text>
      }
      position="bottom"
      aria-label={game.name}
      shouldShow={hideTooltip !== true}
    >
      {onOpenGame != null ? (
        <button
          type="button"
          className={clsx(gameStyles.gameIcon, gameStyles.gameIconButton)}
          onClick={(event) => {
            event.stopPropagation();
            event.preventDefault();
            onOpenGame(game);
          }}
        >
          {content}
        </button>
      ) : (
        <div className={gameStyles.gameIcon}>{content}</div>
      )}
    </Tooltip>
  );
};

GameIcon.displayName = 'GuildProfileGameIcon';

const ExtraGames = ({ games, activity }: { games: APIGuildProfileGame[]; activity: GameActivity }) => (
  <div className={gameStyles.extraGamesContainer}>
    {games.map((game) => (
      <div key={game.id} className={gameStyles.extraGameRow}>
        <GameIcon game={game} activityLevel={activity[game.id]} />
        <Text variant="body-xs/medium" color="interactive-text-active">
          {game.name}
        </Text>
      </div>
    ))}
  </div>
);

ExtraGames.displayName = 'GuildProfileExtraGames';

const FavoriteGame = ({
  game,
  activityLevel,
}: {
  game: APIGuildProfileGame;
  activityLevel: GameActivity[string] | undefined;
}) => (
  <div className={gameStyles.favoriteGameContainer}>
    <GameIcon game={game} activityLevel={activityLevel} hideTooltip />
    <Text variant="body-sm/medium" color="text-default">
      {game.name}
    </Text>
  </div>
);

FavoriteGame.displayName = 'GuildProfileFavoriteGame';

/** The games a server plays most, by activity: up to five icons and the rest behind a "+N" icon. */
export const GuildProfileGames = ({
  gamesToDisplay,
  lastGameToDisplay,
  remainingGames,
  activity,
}: {
  gamesToDisplay: APIGuildProfileGame[];
  lastGameToDisplay: APIGuildProfileGame | null;
  remainingGames: APIGuildProfileGame[];
  activity: GameActivity;
}) => {
  const assets = useGuildProfileAssets();
  const lastIcon = lastGameToDisplay != null ? assets.gameIconURL({ game: lastGameToDisplay, size: 24 }) : null;
  if (gamesToDisplay.length === 0) return null;
  if (gamesToDisplay.length === 1)
    return (
      <div className={gameStyles.container}>
        <FavoriteGame game={gamesToDisplay[0]!} activityLevel={activity[gamesToDisplay[0]!.id]} />
      </div>
    );
  return (
    <div className={gameStyles.container}>
      {gamesToDisplay.map((game) => (
        <GameIcon key={game.id} game={game} activityLevel={activity[game.id]} />
      ))}
      {lastGameToDisplay == null || lastIcon == null ? null : remainingGames.length === 0 ? (
        <GameIcon game={lastGameToDisplay} activityLevel={activity[lastGameToDisplay.id]} />
      ) : (
        <Tooltip
          aria-label=""
          position="bottom"
          __unsupportedReactNodeAsText={<ExtraGames games={remainingGames} activity={activity} />}
        >
          <div className={clsx(gameStyles.gameIcon, gameStyles.extraGameItem)}>
            <img
              className={clsx(gameStyles.gameIconImage, gameStyles.extraGameIconImage)}
              src={lastIcon}
              alt={lastGameToDisplay.name}
            />
            <div className={gameStyles.extraGameOverlay} />
            <div className={gameStyles.extraGameText}>
              <Text variant="body-xs/normal" color="text-overlay-light">
                {`+${remainingGames.length}`}
              </Text>
            </div>
          </div>
        </Tooltip>
      )}
    </div>
  );
};

GuildProfileGames.displayName = 'GuildProfileGames';

const TraitEmoji = ({
  emoji,
  shouldAnimate,
}: {
  emoji: GuildProfileTraitEmoji | undefined;
  shouldAnimate: boolean;
}) => {
  if (emoji == null) return null;
  const isCustom = emoji.id != null;
  const name = isCustom ? emoji.name : emoji.name != null ? convertNameToSurrogate(emoji.name, emoji.name) : null;
  if (!isCustom && (name == null || name === '')) return null;
  return (
    <Emoji
      className={traitStyles.traitEmoji}
      emojiId={emoji.id}
      emojiName={name}
      animated={emoji.animated}
      shouldAnimate={shouldAnimate}
    />
  );
};

TraitEmoji.displayName = 'GuildProfileTraitEmoji';

type TraitItem = GuildProfileTrait & { key: string };

const Trait = ({ trait, ellipsize, traitColor }: { trait: TraitItem; ellipsize: boolean; traitColor: TextColor }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const hovering = useIsHovering(ref);
  const { reducedMotion } = useContext(AccessibilityPreferencesContext);
  if (trait.label == null || trait.label.length <= 0) return null;
  return (
    <div ref={ref} className={clsx(traitStyles.trait, { [traitStyles.ellipsize]: ellipsize })}>
      <TraitEmoji emoji={trait.emoji} shouldAnimate={!reducedMotion.enabled && hovering} />
      <Text
        tag="span"
        className={ellipsize ? traitStyles.ellipsize : undefined}
        variant="body-sm/normal"
        color={traitColor}
      >
        {trait.label}
      </Text>
    </div>
  );
};

Trait.displayName = 'GuildProfileTrait';

/** The server's traits (label and emoji pills), in up to two lines. */
export const GuildProfileTraits = ({
  items,
  traitColor = 'text-default',
}: {
  items: TraitItem[];
  traitColor?: TextColor;
}) => {
  const renderItem = useCallback(
    (item: TraitItem | string, { ellipsize }: { ellipsize: boolean }) =>
      typeof item === 'string' ? (
        <div key="overflow" className={clsx(traitStyles.trait, { [traitStyles.ellipsize]: ellipsize })}>
          <Text tag="span" variant="body-sm/normal" color={traitColor}>
            {item}
          </Text>
        </div>
      ) : (
        <Trait key={item.key} trait={item} ellipsize={ellipsize} traitColor={traitColor} />
      ),
    [traitColor],
  );
  const renderEllipsized = useCallback(
    (item: TraitItem | string) => renderItem(item, { ellipsize: true }),
    [renderItem],
  );
  const renderFull = useCallback((item: TraitItem | string) => renderItem(item, { ellipsize: false }), [renderItem]);
  const renderOverflow = useCallback(
    (hidden: TraitItem[]) => <OverflowListTooltip items={hidden} renderItem={renderFull} />,
    [renderFull],
  );
  if (items.length === 0) return null;
  return (
    <OverflowList
      className={traitStyles.container}
      items={items}
      renderItem={renderEllipsized}
      renderOverflow={renderOverflow}
      maxLines={2}
      itemGapPx={4}
    />
  );
};

GuildProfileTraits.displayName = 'GuildProfileTraits';

const useGuildProfileGames = (profile: GuildProfileRecord) => {
  const { gameActivity, games, gameApplicationIds } = profile;
  return useMemo(() => {
    const byId = new Map((games ?? []).map((game) => [game.id, game]));
    const sorted = gameApplicationIds
      .map((id) => byId.get(id))
      .filter((game): game is APIGuildProfileGame => game != null)
      .sort((a, b) => {
        const scoreA = gameActivity[a.id]?.score ?? 0;
        const scoreB = gameActivity[b.id]?.score ?? 0;
        return scoreA !== scoreB ? scoreB - scoreA : 0;
      });
    return {
      gamesToDisplay: sorted.slice(0, MAX_GAMES),
      lastGameToDisplay: sorted[MAX_GAMES] ?? null,
      remainingGames: sorted.slice(MAX_GAMES),
    };
  }, [gameActivity, games, gameApplicationIds]);
};

/** The profile's description, games and traits. */
export const GuildProfileBody = ({ profile, className }: { profile: GuildProfileRecord; className?: string }) => {
  const { gamesToDisplay, lastGameToDisplay, remainingGames } = useGuildProfileGames(profile);
  const traits = useMemo(
    () =>
      profile.traits
        .map((trait, index) => ({ key: `trait-${index}`, ...trait }))
        .filter((trait) => trait.label.length > 0),
    [profile],
  );
  const hasDescription = profile.description.length > 0;
  if (!hasDescription && gamesToDisplay.length === 0 && traits.length === 0)
    return <div className={styles.emptyBody} />;
  return (
    <div className={clsx(styles.body, className)}>
      {hasDescription ? (
        <Text variant="body-sm/normal" color="text-subtle">
          {profile.description}
        </Text>
      ) : null}
      <GuildProfileGames
        gamesToDisplay={gamesToDisplay}
        lastGameToDisplay={lastGameToDisplay}
        remainingGames={remainingGames}
        activity={profile.gameActivity}
      />
      <GuildProfileTraits items={traits} />
    </div>
  );
};

GuildProfileBody.displayName = 'GuildProfileBody';
