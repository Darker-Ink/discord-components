import { useMemo } from 'react';
import { getDefaultAvatarURL, useMessageResolvers, type APIResolvedUser } from '../MessageComponents/resolvers';
import {
  getDefaultActivityAssetURL,
  getDefaultAvatarDecorationURL,
  getDefaultBadgeIconURL,
  getDefaultBannerURL,
  getDefaultGuildMemberAvatarURL,
  getDefaultGuildTagBadgeURL,
  getDefaultUserAvatarURL,
  type ActivityAssetURLOptions,
  type AvatarDecorationURLOptions,
  type BannerURLOptions,
  type GuildMemberAvatarURLOptions,
  type GuildTagBadgeURLOptions,
} from './assets';
import type {
  APIPresence,
  APIProfileBadge,
  APIProfileUser,
  APIUserProfile,
  ProfileEffectConfig,
  RelationshipType,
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
  getBannerURL?: (options: BannerURLOptions) => string | null | undefined;
  getGuildMemberAvatarURL?: (options: GuildMemberAvatarURLOptions) => string | null | undefined;
  getAvatarDecorationURL?: (options: AvatarDecorationURLOptions) => string | null | undefined;
  getBadgeIconURL?: (badge: APIProfileBadge) => string | null | undefined;
  getGuildTagBadgeURL?: (options: GuildTagBadgeURLOptions) => string | null | undefined;
  /**
   * A connection platform's logo (the client bundles them); the connections list leaves the logo out without
   * one. `theme` is the profile's theme: light and dark logos differ for some platforms.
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
    }),
    [resolvers],
  );
};

export type ProfileAssets = ReturnType<typeof useProfileAssets>;
