import { isImageFile, isVideoFile } from '../attachments/attachmentMedia';
import { AttachmentFlags, hasFlag } from '../attachments/types';
import { getSnowflakeTimestamp } from '../Message/MessageContent';
import { ReactionType, type MessageReaction } from '../Message/Reactions';
import type { APIMessage, APIReactionEmoji, APIThreadChannel } from '../Message/types';
import type { ForumPostI18n } from './forumPostI18n';
import {
  ForumSortOrder,
  THREAD_PINNED_FLAG,
  type APIForumChannel,
  type APIForumTag,
  type ForumPostMedia,
} from './types';

/** The media channel type; its posts are media posts. */
export const GUILD_MEDIA_CHANNEL_TYPE = 16;

const EMBED_FLAG_IS_ANIMATED = 1 << 5;
const COMPONENT_MEDIA_FLAG_IS_ANIMATED = 1 << 0;

/** The tags the post has applied, in the post's order, without ones the forum no longer offers. */
export const getAppliedTags = (thread: APIThreadChannel, parent: APIForumChannel | null | undefined) => {
  const available = new Map((parent?.available_tags ?? []).map((tag) => [tag.id, tag]));
  return (thread.applied_tags ?? []).map((id) => available.get(id)).filter((tag): tag is APIForumTag => tag != null);
};

export const isPinnedPost = (thread: APIThreadChannel) => ((thread.flags ?? 0) & THREAD_PINNED_FLAG) !== 0;

export const isArchivedLockedPost = (thread: APIThreadChannel) =>
  thread.thread_metadata?.archived === true && thread.thread_metadata.locked === true;

export const isMediaPost = (thread: APIThreadChannel, parent: APIForumChannel | null | undefined) =>
  thread.type === 11 && parent?.type === GUILD_MEDIA_CHANNEL_TYPE;

const attachmentMedia = (message: APIMessage): ForumPostMedia[] =>
  (message.attachments ?? []).flatMap((attachment) => {
    const { width, height, filename, proxy_url: proxyURL, url } = attachment;
    const isVideo = isVideoFile(filename);
    const isImage = isImageFile(filename) && width != null && width > 0 && height != null && height > 0;
    if (!isImage && !(isVideo && proxyURL != null)) return [];
    if (width == null || height == null) return [];
    let src = proxyURL ?? url;
    // Videos preview as the media proxy's first frame.
    if (isVideo) {
      try {
        const frame = new URL(proxyURL);
        frame.searchParams.append('format', 'webp');
        src = frame.toString();
      } catch {
        return [];
      }
    }
    return [
      {
        type: 'attachment' as const,
        src,
        width,
        height,
        spoiler: hasFlag(attachment.flags, AttachmentFlags.IsSpoiler),
        alt: attachment.description,
        isVideo,
        isThumbnail: hasFlag(attachment.flags, AttachmentFlags.IsThumbnail),
        srcIsAnimated: hasFlag(attachment.flags, AttachmentFlags.IsAnimated),
      },
    ];
  });

const VIDEO_URL_RE = /\.(?:mp4|webm|mov)(?:$|\?)/i;

const embedMedia = (message: APIMessage, hasSpoilerEmbeds: boolean): ForumPostMedia[] =>
  (message.embeds ?? []).flatMap((embed) => {
    const image = embed.image ?? embed.thumbnail;
    if (image?.url == null) return [];
    const proxyURL = image.proxy_url;
    return [
      {
        type: 'embed' as const,
        src: proxyURL != null && proxyURL !== '' ? proxyURL : image.url,
        width: image.width ?? 0,
        height: image.height ?? 0,
        spoiler: hasSpoilerEmbeds,
        isVideo: proxyURL != null && VIDEO_URL_RE.test(proxyURL),
        srcIsAnimated: (((image as { flags?: number }).flags ?? 0) & EMBED_FLAG_IS_ANIMATED) !== 0,
      },
    ];
  });

interface ComponentMedia {
  url: string;
  proxy_url?: string;
  width?: number | null;
  height?: number | null;
  content_type?: string;
  flags?: number;
}

interface MediaComponent {
  type: number;
  media?: ComponentMedia;
  spoiler?: boolean;
  items?: { media: ComponentMedia; spoiler?: boolean }[];
  components?: MediaComponent[];
  accessory?: MediaComponent;
}

const componentItem = (media: ComponentMedia, spoiler: boolean): ForumPostMedia | null => {
  const kind = media.content_type?.split('/')[0];
  if (kind !== 'image' && kind !== 'video') return null;
  return {
    type: 'component',
    src: media.proxy_url ?? media.url,
    width: media.width ?? 0,
    height: media.height ?? 0,
    spoiler,
    isVideo: kind === 'video',
    srcIsAnimated: ((media.flags ?? 0) & COMPONENT_MEDIA_FLAG_IS_ANIMATED) !== 0,
  };
};

const componentMedia = (components: readonly MediaComponent[] | undefined): ForumPostMedia[] =>
  (components ?? []).flatMap((component): ForumPostMedia[] => {
    // 11: thumbnail, 12: media gallery.
    if (component.type === 11 && component.media != null)
      return [componentItem(component.media, component.spoiler ?? false)].filter((item) => item != null);
    if (component.type === 12)
      return (component.items ?? [])
        .map((item) => componentItem(item.media, item.spoiler ?? false))
        .filter((item) => item != null);
    return [
      ...componentMedia(component.components),
      ...(component.accessory != null ? componentMedia([component.accessory]) : []),
    ];
  });

/** Whether the post's text hides spoilers, which spoils its embeds' images too. */
export const hasSpoilerContent = (message: APIMessage | null | undefined) => message?.content?.includes('||') ?? false;

/** Every image and video of the first message: attachments, then embeds, then Components v2 media. */
export const getForumPostMedia = (message: APIMessage | null | undefined): ForumPostMedia[] => {
  if (message == null) return [];
  return [
    ...attachmentMedia(message),
    ...embedMedia(message, hasSpoilerContent(message)),
    ...componentMedia(message.components as MediaComponent[] | undefined),
  ];
};

/** The media the list card previews: the first one of the first message. */
export const getForumPostFirstMedia = (message: APIMessage | null | undefined) => getForumPostMedia(message)[0] ?? null;

/** The media a gallery card shows; media posts show only their thumbnail when they have one. */
export const getForumPostGridMedia = (message: APIMessage | null | undefined, isMediaChannel: boolean) => {
  const media = getForumPostMedia(message);
  if (!isMediaChannel) return media;
  const thumbnail = media.find((item) => item.isThumbnail);
  return thumbnail != null ? [thumbnail] : media;
};

/** When the post was last active: its last message, else its creation. */
export const getForumPostLastActivity = (thread: APIThreadChannel) => {
  if (thread.last_message_id != null) return getSnowflakeTimestamp(thread.last_message_id);
  const created = thread.thread_metadata?.create_timestamp;
  if (created != null) return Date.parse(created);
  return getSnowflakeTimestamp(thread.id);
};

/**
 * "5m ago", or "Posted 5m ago" for `posted` (the gallery's creation time). The client's posted wording has no
 * months, so posts older than 30 days say ">30d ago" either way; older than a year shows the date.
 */
export const formatForumPostTime = (
  timestamp: number,
  now: number | undefined,
  i18n: ForumPostI18n,
  posted = false,
) => {
  const seconds = Math.round(((now ?? Date.now()) - timestamp) / 1000);
  const minutes = posted ? i18n.POSTED_MINUTES_AGO : i18n.TIME_AGO_MINUTES;
  if (seconds < 60) return minutes(1);
  if (seconds < 3600) return minutes(Math.floor(seconds / 60));
  if (seconds < 86400) return (posted ? i18n.POSTED_HOURS_AGO : i18n.TIME_AGO_HOURS)(Math.floor(seconds / 3600));
  if (seconds < 2592000) return (posted ? i18n.POSTED_DAYS_AGO : i18n.TIME_AGO_DAYS)(Math.floor(seconds / 86400));
  if (seconds < 31104000) return i18n.TIME_AGO_MONTHS;
  return i18n.DATE(new Date(timestamp));
};

/** The time a post card shows: its creation when the forum sorts by it, else its last activity. */
export const getForumPostActivityTime = (thread: APIThreadChannel, sortOrder: ForumSortOrder) =>
  sortOrder === ForumSortOrder.CREATION_DATE ? getSnowflakeTimestamp(thread.id) : getForumPostLastActivity(thread);

/** The forum's default reaction, when it has one. */
export const getDefaultReactionEmoji = (parent: APIForumChannel | null | undefined): APIReactionEmoji | null => {
  const emoji = parent?.default_reaction_emoji;
  if (emoji == null) return null;
  if (emoji.emoji_id != null) return { id: emoji.emoji_id, name: emoji.emoji_name ?? null, animated: false };
  if (emoji.emoji_name != null) return { id: null, name: emoji.emoji_name, animated: false };
  return null;
};

/** The post's most used reaction (by total count, then super reactions), as the pill shows it. */
export const getTopReaction = (message: APIMessage | null | undefined): MessageReaction | null => {
  const reactions = (message?.reactions ?? []).map((reaction) => {
    const count = Math.max(0, reaction.count_details?.normal ?? reaction.count);
    const burstCount = Math.max(0, reaction.count_details?.burst ?? 0);
    return {
      emoji: reaction.emoji,
      count,
      burstCount,
      me: reaction.me,
      meBurst: reaction.me_burst ?? false,
      type: burstCount > 0 ? ReactionType.BURST : ReactionType.NORMAL,
    };
  });
  if (reactions.length === 0) return null;
  return [...reactions].sort(
    (a, b) => b.count + b.burstCount - (a.count + a.burstCount) || b.burstCount - a.burstCount,
  )[0]!;
};

/** "(3 New)": the post's unread messages, capped at "25+"; "1+" while the count isn't known. */
export const getUnreadCountText = (unreadCount: number | null | undefined, messageCount: number) => {
  if (unreadCount == null) return null;
  if (!(unreadCount > 0)) return '1+';
  const count = Math.min(unreadCount, messageCount);
  return count >= 25 ? '25+' : count;
};
