import { useMemo } from 'react';
import { getDefaultAvatarURL, useMessageResolvers, type APIResolvedUser } from '../MessageComponents/resolvers';
import {
  getDefaultActivityAssetURL,
  getDefaultApplicationAssetURL,
  getDefaultAvatarDecorationURL,
  getDefaultBadgeIconURL,
  getDefaultBannerURL,
  getDefaultGameAssetURL,
  getDefaultGuildMemberAvatarURL,
  getDefaultGuildTagBadgeURL,
  getDefaultProfileFrameLayerURL,
  getDefaultUserAvatarURL,
  type ActivityAssetURLOptions,
  type ApplicationAssetURLOptions,
  type AvatarDecorationURLOptions,
  type BannerURLOptions,
  type GameAssetURLOptions,
  type GuildMemberAvatarURLOptions,
  type GuildTagBadgeURLOptions,
  type ProfileFrameLayerURLOptions,
} from './assets';
import type {
  APIApplicationIdentity,
  APIApplicationWidgetConfig,
  APIPresence,
  APIProfileBadge,
  APIProfileFrame,
  APIProfileUser,
  APIUserProfile,
  ProfileEffectConfig,
  RelationshipType,
  APIWidgetApplication,
  APIWidgetGame,
} from './types';

/**
 * What profiles read from the client's stores (profiles, presences, relationships, notes) and the CDN.
 * They're part of `MessageResolvers`, so the same object configures messages, mentions and profiles.
 */
export interface UserProfileResolvers {
  /**
   * The profile of a user (GET /users/{id}/profile, with the server's `guild_member` when `guildId` is given).
   * Passing it to `<Message>` makes clicking an author or a mention open the built-in user popout.
   */
  getUserProfile?: (userId: string, guildId: string | null) => APIUserProfile | null | undefined;
  /** The viewer: their own profile shows Edit Profile instead of the message input and friend buttons. */
  getCurrentUser?: () => APIProfileUser | null | undefined;
  /** A user's presence: status dot, custom status and activities. */
  getUserPresence?: (userId: string) => APIPresence | null | undefined;
  /** The viewer's relationship with a user (friend, pending, blocked). */
  getRelationshipType?: (userId: string) => RelationshipType | null | undefined;
  /** The viewer's note on a user. */
  getUserNote?: (userId: string) => string | null | undefined;
  /** A profile effect's layers by SKU (GET /collectibles-products/{sku id}, item 0). */
  getProfileEffect?: (skuId: string) => ProfileEffectConfig | null | undefined;
  /**
   * A profile frame's layers by SKU (GET /collectibles-products/{sku id}, `items[0]`), for the frame the profile's
   * `collectibles` name (type 3).
   */
  getProfileFrame?: (skuId: string) => APIProfileFrame | null | undefined;
  /** A frame layer's image; defaults to the collectibles shop on the CDN. */
  getProfileFrameLayerURL?: (options: ProfileFrameLayerURLOptions) => string | null | undefined;
  /**
   * A game of a widget (GET /games?game_ids=): name, cover and icon. `undefined` while it loads (the client's
   * placeholders), `null` when there is none ("Unknown game").
   */
  getWidgetGame?: (gameId: string) => APIWidgetGame | null | undefined;
  /** A game's cover or icon (and an app's icon in widgets); defaults to the CDN. */
  getGameAssetURL?: (options: GameAssetURLOptions) => string | null | undefined;
  /** The app of an application widget: name and icon. */
  getWidgetApplication?: (applicationId: string) => APIWidgetApplication | null | undefined;
  /** An app's widget layouts (GET /applications/{id}/widget-configs). */
  getApplicationWidgetConfig?: (applicationId: string) => APIApplicationWidgetConfig | null | undefined;
  /**
   * The data an app keeps for a user, which its widget shows (GET /users/{id}/application-identities). `undefined`
   * while it loads.
   */
  getApplicationIdentity?: (userId: string, applicationId: string) => APIApplicationIdentity | null | undefined;
  /** An app asset's image; defaults to the CDN. */
  getApplicationAssetURL?: (options: ApplicationAssetURLOptions) => string | null | undefined;
  getBannerURL?: (options: BannerURLOptions) => string | null | undefined;
  getGuildMemberAvatarURL?: (options: GuildMemberAvatarURLOptions) => string | null | undefined;
  getAvatarDecorationURL?: (options: AvatarDecorationURLOptions) => string | null | undefined;
  getBadgeIconURL?: (badge: APIProfileBadge) => string | null | undefined;
  getGuildTagBadgeURL?: (options: GuildTagBadgeURLOptions) => string | null | undefined;
  /**
   * A connection platform's logo; defaults to the client's bundled logos (`CONNECTED_ACCOUNT_ICONS`, the light
   * variant, as the client shows). `theme` is the profile's theme.
   */
  getConnectedAccountIconURL?: (type: string, theme: 'light' | 'dark') => string | null | undefined;
  /** An activity's image (`assets.large_image`/`small_image`); defaults to `getDefaultActivityAssetURL`. */
  getActivityAssetURL?: (options: ActivityAssetURLOptions) => string | null | undefined;
  /** The icon of an activity's app, which its card shows without a large image (else an unknown game icon). */
  getApplicationIconURL?: (applicationId: string) => string | null | undefined;
  /**
   * The white logo of the platform an activity runs on (`spotify`, `twitch`, `youtube`, `xbox`, `playstation`,
   * `crunchyroll`…), which activity cards mask next to their heading; without one they leave it out.
   */
  getActivityPlatformIconURL?: (platform: string) => string | null | undefined;
}

/** The profile resolvers with their CDN defaults filled in. */
export const useProfileAssets = () => {
  const resolvers = useMessageResolvers();
  return useMemo(
    () => ({
      avatarURL: (user: APIResolvedUser, size: number) =>
        resolvers.getAvatarURL?.(user, size) ?? getDefaultAvatarURL(user, size),
      /** The avatar a profile shows: the server's (member) avatar, else the user's. */
      profileAvatarURL: ({
        user,
        guildId,
        memberAvatar,
        canAnimate,
        size,
      }: {
        user: APIResolvedUser;
        guildId?: string | null;
        memberAvatar?: string | null;
        canAnimate: boolean;
        size: number;
      }) => {
        if (guildId != null && memberAvatar != null) {
          const options = { userId: user.id, guildId, avatar: memberAvatar, canAnimate, size };
          return resolvers.getGuildMemberAvatarURL?.(options) ?? getDefaultGuildMemberAvatarURL(options);
        }
        const custom = resolvers.getAvatarURL?.(user, size);
        if (custom != null) return custom;
        if (user.avatar_url == null && user.avatar != null)
          return getDefaultUserAvatarURL({ userId: user.id, avatar: user.avatar, canAnimate, size });
        return getDefaultAvatarURL(user, size);
      },
      guildMemberAvatarURL: (options: GuildMemberAvatarURLOptions) =>
        resolvers.getGuildMemberAvatarURL?.(options) ?? getDefaultGuildMemberAvatarURL(options),
      bannerURL: (options: BannerURLOptions) => resolvers.getBannerURL?.(options) ?? getDefaultBannerURL(options),
      avatarDecorationURL: (options: AvatarDecorationURLOptions) =>
        resolvers.getAvatarDecorationURL?.(options) ?? getDefaultAvatarDecorationURL(options),
      badgeIconURL: (badge: APIProfileBadge) =>
        resolvers.getBadgeIconURL?.(badge) ?? getDefaultBadgeIconURL(badge.icon),
      guildTagBadgeURL: (options: GuildTagBadgeURLOptions) =>
        resolvers.getGuildTagBadgeURL?.(options) ?? getDefaultGuildTagBadgeURL(options),
      activityAssetURL: (options: ActivityAssetURLOptions) =>
        resolvers.getActivityAssetURL?.(options) ?? getDefaultActivityAssetURL(options),
      profileFrameLayerURL: (options: ProfileFrameLayerURLOptions) =>
        resolvers.getProfileFrameLayerURL?.(options) ?? getDefaultProfileFrameLayerURL(options),
      gameAssetURL: (options: GameAssetURLOptions) =>
        resolvers.getGameAssetURL?.(options) ?? getDefaultGameAssetURL(options),
      applicationAssetURL: (options: ApplicationAssetURLOptions) =>
        resolvers.getApplicationAssetURL?.(options) ?? getDefaultApplicationAssetURL(options),
    }),
    [resolvers],
  );
};

export type ProfileAssets = ReturnType<typeof useProfileAssets>;
