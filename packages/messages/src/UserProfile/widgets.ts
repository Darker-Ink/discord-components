import { createContext, useContext } from 'react';
import { useMessageResolvers } from '../MessageComponents/resolvers';
import { useProfileAssets } from './resolvers';
import {
  ProfileWidgetTypes,
  type APIApplicationAsset,
  type APIApplicationIdentity,
  type APIApplicationWidgetConfig,
  type APIGameMedia,
  type APIProfileWidget,
  type APIProfileWidgetGame,
  type APIWidgetApplication,
  type APIWidgetGame,
  type ProfileGameWidgetType,
} from './types';
import { useUserProfileI18n, type UserProfileI18n } from './userProfileI18n';

/** The data an application widget shows: the app, its widget layouts, the user's data in the app and its images. */
export interface ProfileApplicationWidgetData {
  application?: APIWidgetApplication | null;
  config?: APIApplicationWidgetConfig | null;
  /** `undefined` while it loads. */
  identity?: APIApplicationIdentity | null;
  /** The images the layouts name; defaults to the config's `resolved_assets`. */
  assets?: APIApplicationAsset[] | null;
}

export interface ProfileWidgetDataProps {
  /** The games of the widgets by id; overrides `getWidgetGame`. */
  widgetGames?: Record<string, APIWidgetGame | null> | null;
  /** Application widgets' data by app id; overrides `getWidgetApplication`, `getApplicationWidgetConfig`… */
  widgetApplications?: Record<string, ProfileApplicationWidgetData> | null;
}

export interface ProfileWidgetDataContextValue {
  games?: Record<string, APIWidgetGame | null> | null;
  applications?: Record<string, ProfileApplicationWidgetData> | null;
}

/** Widget data given as props, which widgets read before the resolvers. */
export const ProfileWidgetDataContext = createContext<ProfileWidgetDataContextValue>({});

ProfileWidgetDataContext.displayName = 'ProfileWidgetDataContext';

/** Games each widget type holds at most. */
export const PROFILE_WIDGET_MAX_GAMES: Record<ProfileGameWidgetType, number> = {
  favorite_games: 1,
  current_games: 5,
  want_to_play_games: 20,
  played_games: 20,
};

const GAME_WIDGET_TYPES: readonly string[] = [
  ProfileWidgetTypes.CURRENT_GAMES,
  ProfileWidgetTypes.FAVORITE_GAMES,
  ProfileWidgetTypes.WANT_TO_PLAY_GAMES,
  ProfileWidgetTypes.PLAYED_GAMES,
];

export type ProfileGamesWidget = APIProfileWidget & {
  data: { type: ProfileGameWidgetType; games: APIProfileWidgetGame[] };
};
export type ProfileApplicationWidget = APIProfileWidget & { data: { type: 'application'; application_id: string } };

export const isGamesWidget = (widget: APIProfileWidget): widget is ProfileGamesWidget =>
  GAME_WIDGET_TYPES.includes(widget.data.type);

export const isApplicationWidget = (widget: APIProfileWidget): widget is ProfileApplicationWidget =>
  widget.data.type === ProfileWidgetTypes.APPLICATION;

/**
 * The widgets the client shows, as its profile store keeps them: games, apps and clips, each game once per widget.
 */
export const normalizeProfileWidgets = (widgets: APIProfileWidget[] | null | undefined): APIProfileWidget[] =>
  (widgets ?? []).flatMap((widget): APIProfileWidget[] => {
    if (isGamesWidget(widget)) {
      const seen = new Set<string>();
      const games = widget.data.games.filter((game) => !seen.has(game.game_id) && seen.add(game.game_id) != null);
      return [{ ...widget, data: { ...widget.data, games } }];
    }
    if (isApplicationWidget(widget) || widget.data.type === ProfileWidgetTypes.CLIPS_GALLERY) return [widget];
    return [];
  });

/** A widget's heading: its type's name, or the app's name. */
export const getProfileWidgetTitle = (
  widget: APIProfileWidget,
  i18n: UserProfileI18n,
  applicationName?: string | null,
) => {
  switch (widget.data.type) {
    case ProfileWidgetTypes.FAVORITE_GAMES:
      return i18n.FAVORITE_GAME;
    case ProfileWidgetTypes.CURRENT_GAMES:
      return i18n.GAMES_IN_ROTATION;
    case ProfileWidgetTypes.WANT_TO_PLAY_GAMES:
      return i18n.WANT_TO_PLAY;
    case ProfileWidgetTypes.PLAYED_GAMES:
      return i18n.GAMES_I_LIKE;
    case ProfileWidgetTypes.CLIPS_GALLERY:
      return i18n.CLIPS_GALLERY;
    case ProfileWidgetTypes.APPLICATION:
      return applicationName ?? '';
    default:
      return '';
  }
};

const hasMedia = (media: APIGameMedia | null | undefined): media is APIGameMedia =>
  media != null && media.value != null && media.value.length > 0;

/**
 * Looks up widget games' cover, icon and name: the `widgetGames` prop, else `getWidgetGame`. A game the resolver
 * returns `undefined` for is loading.
 */
export const useWidgetGameLookup = () => {
  const { games } = useContext(ProfileWidgetDataContext);
  const resolvers = useMessageResolvers();
  const assets = useProfileAssets();
  const i18n = useUserProfileI18n();
  return (gameId: string | null | undefined, size?: number) => {
    const game =
      gameId == null
        ? null
        : games != null && gameId in games
          ? games[gameId]
          : resolvers.getWidgetGame != null
            ? resolvers.getWidgetGame(gameId)
            : null;
    const cover = game?.media?.cover;
    const icon = game?.media?.icon;
    return {
      game: game ?? null,
      coverImageUrl:
        game != null && hasMedia(cover)
          ? (assets.gameAssetURL({ gameId: game.id, media: cover, size: size ?? 128, kind: 'cover' }) ?? null)
          : null,
      iconImageUrl:
        game != null && hasMedia(icon)
          ? (assets.gameAssetURL({ gameId: game.id, media: icon, size: size ?? 256, kind: 'icon' }) ?? null)
          : null,
      gameName: game?.name ?? i18n.UNKNOWN_GAME,
      hasGameData: game != null,
      isLoading: game === undefined,
    };
  };
};

/** A widget game's cover, icon and name (see `useWidgetGameLookup`). */
export const useWidgetGame = (gameId: string | null | undefined, size?: number) => useWidgetGameLookup()(gameId, size);

/** Looks up application widgets' data: the `widgetApplications` prop, else the resolvers. */
export const useApplicationWidgetLookup = () => {
  const { applications } = useContext(ProfileWidgetDataContext);
  const resolvers = useMessageResolvers();
  return (userId: string, applicationId: string): ProfileApplicationWidgetData => {
    const given = applications?.[applicationId];
    const config =
      given?.config !== undefined ? given.config : (resolvers.getApplicationWidgetConfig?.(applicationId) ?? null);
    return {
      application:
        given?.application !== undefined
          ? given.application
          : (resolvers.getWidgetApplication?.(applicationId) ?? null),
      config,
      identity:
        given != null && 'identity' in given
          ? given.identity
          : resolvers.getApplicationIdentity != null
            ? resolvers.getApplicationIdentity(userId, applicationId)
            : null,
      assets: given?.assets ?? config?.resolved_assets ?? null,
    };
  };
};

/** An application widget's data (see `useApplicationWidgetLookup`). */
export const useApplicationWidgetData = (userId: string, applicationId: string) =>
  useApplicationWidgetLookup()(userId, applicationId);
