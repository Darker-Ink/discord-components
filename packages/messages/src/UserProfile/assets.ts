import { CDN_URL, getImageSize } from '../MessageComponents/resolvers';
import type { APIApplicationAsset, APIAvatarDecorationData, APIGameMedia } from './types';

// Default CDN URLs of profile assets, built like the client's. Every builder can be replaced through the
// resolvers (`getBannerURL`, `getAvatarDecorationURL`…), e.g. to proxy or self-host the images.

const isAnimatedHash = (hash: string | null | undefined) => hash != null && hash.startsWith('a_');

export interface BannerURLOptions {
  userId: string;
  banner: string;
  /** The server of a server profile banner. */
  guildId?: string | null;
  canAnimate: boolean;
  /** CSS pixel width the banner is drawn at. */
  size: number;
}

export const getDefaultBannerURL = ({ userId, banner, guildId, canAnimate, size }: BannerURLOptions) => {
  const animated = canAnimate && isAnimatedHash(banner);
  const format = animated ? 'webp' : 'png';
  const path = guildId != null ? `guilds/${guildId}/users/${userId}/banners/${banner}` : `banners/${userId}/${banner}`;
  return `${CDN_URL}/${path}.${format}?size=${getImageSize(size)}${animated ? '&animated=true' : ''}`;
};

export interface UserAvatarURLOptions {
  userId: string;
  avatar: string;
  canAnimate: boolean;
  size: number;
}

/** A user's avatar; animated avatars only animate when `canAnimate` (hovered, or the window has focus). */
export const getDefaultUserAvatarURL = ({ userId, avatar, canAnimate, size }: UserAvatarURLOptions) => {
  const animated = canAnimate && isAnimatedHash(avatar);
  return `${CDN_URL}/avatars/${userId}/${avatar}.webp?size=${getImageSize(size)}${animated ? '&animated=true' : ''}`;
};

export interface GuildMemberAvatarURLOptions {
  userId: string;
  guildId: string;
  avatar: string;
  canAnimate: boolean;
  size: number;
}

export const getDefaultGuildMemberAvatarURL = ({
  userId,
  guildId,
  avatar,
  canAnimate,
  size,
}: GuildMemberAvatarURLOptions) => {
  const animated = canAnimate && isAnimatedHash(avatar);
  return `${CDN_URL}/guilds/${guildId}/users/${userId}/avatars/${avatar}.webp?size=${getImageSize(size)}${animated ? '&animated=true' : ''}`;
};

export interface AvatarDecorationURLOptions {
  decoration: APIAvatarDecorationData;
  canAnimate: boolean;
  /** CSS pixel size of the decoration (1.2 times the avatar). */
  size: number;
}

/** The collectibles shop serves each decoration's static and animated (APNG) image by SKU. */
export const getDefaultAvatarDecorationURL = ({ decoration, canAnimate }: AvatarDecorationURLOptions) =>
  `${CDN_URL}/media/v1/collectibles-shop/${decoration.sku_id}/${canAnimate ? 'animated' : 'static'}`;

export const getDefaultBadgeIconURL = (icon: string) => `${CDN_URL}/badge-icons/${icon}.png`;

// Badge sizes the tag chip draws, and the CDN size it asks for.
const GUILD_TAG_BADGE_SIZES: Record<number, number> = { 12: 16, 14: 16, 16: 16, 24: 24, 32: 32, 36: 40 };

export interface GuildTagBadgeURLOptions {
  guildId: string;
  badge: string;
  /** CSS pixel size: 12, 14, 16, 24, 32 or 36. */
  size: number;
}

export const getDefaultGuildTagBadgeURL = ({ guildId, badge, size }: GuildTagBadgeURLOptions) =>
  `${CDN_URL}/clan-badges/${guildId}/${badge}.png?size=${GUILD_TAG_BADGE_SIZES[size] ?? 16}`;

export interface ActivityAssetURLOptions {
  /** The app whose asset ids `asset` can be. */
  applicationId: string | null | undefined;
  /** `assets.large_image` or `assets.small_image` of an activity. */
  asset: string;
  /** Pixel width and height the client asks for (Twitch previews need both). */
  size: [number, number];
}

const MEDIA_PROXY_URL = 'https://media.discordapp.net';

/**
 * An activity image like the client resolves it: `spotify:`, `twitch:` and `youtube:` ids, `mp:` media proxy
 * paths, else an asset id of the app.
 */
export const getDefaultActivityAssetURL = ({ applicationId, asset, size }: ActivityAssetURLOptions) => {
  const separator = asset.indexOf(':');
  if (separator >= 0) {
    const prefix = asset.slice(0, separator);
    const id = asset.slice(separator + 1);
    switch (prefix) {
      case 'spotify':
        return `https://i.scdn.co/image/${encodeURIComponent(id)}`;
      case 'twitch':
        return `https://static-cdn.jtvnw.net/previews-ttv/live_user_${encodeURIComponent(id)}-${size[0]}x${size[1]}.jpg`;
      case 'youtube':
        return `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault_live.jpg`;
      case 'mp': {
        let url: URL;
        try {
          url = new URL(id, MEDIA_PROXY_URL);
        } catch {
          return null;
        }
        const path = id.toLowerCase();
        const gif = path.endsWith('.gif');
        if (gif) url.searchParams.set('format', 'webp');
        if (gif || path.endsWith('.webp') || path.endsWith('.avif')) url.searchParams.set('animated', 'true');
        return url.toString();
      }
      default:
        return null;
    }
  }
  if (applicationId == null) return null;
  return `${CDN_URL}/app-assets/${applicationId}/${asset}.png?size=${getImageSize(Math.max(...size))}`;
};

export interface ProfileFrameLayerURLOptions {
  skuId: string;
  layerId: string;
}

/** A profile frame layer's image; the collectibles shop serves each layer by SKU and layer id. */
export const getDefaultProfileFrameLayerURL = ({ skuId, layerId }: ProfileFrameLayerURLOptions) =>
  `${CDN_URL}/media/v1/collectibles-shop/${skuId}/${layerId}/static`;

export interface GameAssetURLOptions {
  /** The game, or the app of an app icon. */
  gameId: string;
  media: APIGameMedia;
  /** CSS pixel size the client asks for. */
  size: number;
  /** Covers keep their aspect ratio and load as WebP; icons are square PNGs. */
  kind: 'cover' | 'icon';
}

/** A game's cover or icon, or an app's icon: `app-icons/{id}/{hash}`, or a given URL. */
export const getDefaultGameAssetURL = ({ gameId, media, size, kind }: GameAssetURLOptions) => {
  if (media.type === 'url') {
    let url: URL;
    try {
      url = new URL(media.value);
    } catch {
      return media.value;
    }
    if (url.hostname !== 'cdn.discordapp.com') return media.value;
    url.searchParams.set('size', String(getImageSize(size)));
    return url.toString();
  }
  const cover = kind === 'cover';
  return `${CDN_URL}/app-icons/${gameId}/${media.value}.${cover ? 'webp' : 'png'}?size=${getImageSize(size)}&keep_aspect_ratio=${cover}`;
};

export interface ApplicationAssetURLOptions {
  applicationId: string;
  asset: APIApplicationAsset;
}

/** An image an app uploaded for its widgets, at its own width. */
export const getDefaultApplicationAssetURL = ({ applicationId, asset }: ApplicationAssetURLOptions) => {
  const width = asset.metadata.width;
  const size =
    [
      16, 20, 22, 24, 28, 32, 40, 44, 48, 56, 60, 64, 80, 96, 100, 128, 160, 240, 256, 300, 320, 480, 512, 600, 640,
      1024, 1280, 1536, 2048, 3072, 4096,
    ].find((value) => value >= width) ?? 4096;
  return `${CDN_URL}/app-assets/${applicationId}/${asset.asset_id}.webp?size=${size}${asset.metadata.is_animated === true ? '&animated=true' : ''}`;
};
